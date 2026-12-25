-- ALLPATH shared obstacle reports
-- Apply this file in Supabase SQL Editor. Public clients may read reports and
-- call narrowly-scoped RPC functions; direct writes to tables are disabled.

create table if not exists public.obstacle_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (char_length(kind) between 2 and 80),
  description text not null default '' check (char_length(description) <= 160),
  longitude double precision not null check (longitude between -180 and 180),
  latitude double precision not null check (latitude between -90 and 90),
  reporter_id uuid not null,
  status text not null default 'unverified'
    check (status in ('unverified', 'confirmed', 'disputed', 'resolved')),
  confirmations integer not null default 0 check (confirmations >= 0),
  disputes integer not null default 0 check (disputes >= 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days')
);

create index if not exists obstacle_reports_created_idx
  on public.obstacle_reports (created_at desc);
create index if not exists obstacle_reports_expiry_idx
  on public.obstacle_reports (expires_at);
create index if not exists obstacle_reports_status_idx
  on public.obstacle_reports (status);

create table if not exists public.obstacle_report_votes (
  report_id uuid not null references public.obstacle_reports(id) on delete cascade,
  voter_id uuid not null,
  is_confirmed boolean not null,
  created_at timestamptz not null default now(),
  primary key (report_id, voter_id)
);

create table if not exists public.obstacle_resolution_votes (
  report_id uuid not null references public.obstacle_reports(id) on delete cascade,
  voter_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (report_id, voter_id)
);

alter table public.obstacle_reports enable row level security;
alter table public.obstacle_report_votes enable row level security;
alter table public.obstacle_resolution_votes enable row level security;

drop policy if exists "Public can read obstacle reports" on public.obstacle_reports;
create policy "Public can read obstacle reports"
  on public.obstacle_reports for select to anon, authenticated
  using (true);

-- No direct table writes from browser clients.
revoke all on public.obstacle_reports from anon, authenticated;
grant select on public.obstacle_reports to anon, authenticated;
revoke all on public.obstacle_report_votes from anon, authenticated;
revoke all on public.obstacle_resolution_votes from anon, authenticated;

create or replace function public.submit_obstacle_report(
  p_kind text,
  p_description text,
  p_longitude double precision,
  p_latitude double precision,
  p_reporter_id uuid
)
returns public.obstacle_reports
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.obstacle_reports;
  v_kind text := btrim(coalesce(p_kind, ''));
  v_description text := btrim(coalesce(p_description, ''));
  v_recent_count integer;
begin
  if p_reporter_id is null then
    raise exception 'Не удалось определить устройство отправителя';
  end if;
  if v_kind not in (
    'Ремонт или перекрытие',
    'Нет пандуса',
    'Лестница или высокий бордюр',
    'Повреждённое покрытие',
    'Другое препятствие'
  ) then
    raise exception 'Неизвестный тип препятствия';
  end if;
  if p_longitude is null or p_latitude is null
     or p_longitude < -180 or p_longitude > 180
     or p_latitude < -90 or p_latitude > 90 then
    raise exception 'Некорректные координаты';
  end if;
  if char_length(v_description) > 160 then
    raise exception 'Комментарий слишком длинный';
  end if;

  -- Best-effort per-installation rate limit. A real public launch should use
  -- authenticated accounts or server-verified abuse controls as well.
  perform pg_advisory_xact_lock(hashtext(p_reporter_id::text));
  select count(*) into v_recent_count
    from public.obstacle_reports
   where reporter_id = p_reporter_id
     and created_at > now() - interval '24 hours';
  if v_recent_count >= 5 then
    raise exception 'Достигнут дневной лимит отметок. Попробуйте позже.';
  end if;

  insert into public.obstacle_reports
    (kind, description, longitude, latitude, reporter_id)
  values
    (v_kind, v_description, p_longitude, p_latitude, p_reporter_id)
  returning * into v_report;

  return v_report;
end;
$$;

create or replace function public.vote_obstacle_report(
  p_report_id uuid,
  p_voter_id uuid,
  p_is_confirmed boolean
)
returns public.obstacle_reports
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.obstacle_reports;
  v_confirmations integer;
  v_disputes integer;
begin
  if p_voter_id is null or p_report_id is null then
    raise exception 'Не удалось определить отметку или устройство';
  end if;

  select * into v_report
    from public.obstacle_reports
   where id = p_report_id
   for update;
  if not found then raise exception 'Отметка не найдена'; end if;
  if v_report.status = 'resolved' or v_report.expires_at <= now() then
    raise exception 'Эта отметка больше не принимает голоса';
  end if;
  if v_report.reporter_id = p_voter_id then
    raise exception 'Нельзя подтверждать собственную отметку';
  end if;

  insert into public.obstacle_report_votes(report_id, voter_id, is_confirmed)
  values (p_report_id, p_voter_id, p_is_confirmed)
  on conflict (report_id, voter_id) do nothing;

  if not found then
    raise exception 'С этого устройства уже отправлен голос';
  end if;

  select count(*) filter (where is_confirmed),
         count(*) filter (where not is_confirmed)
    into v_confirmations, v_disputes
    from public.obstacle_report_votes
   where report_id = p_report_id;

  update public.obstacle_reports
     set confirmations = v_confirmations,
         disputes = v_disputes,
         status = case
           when v_confirmations >= 2 then 'confirmed'
           when v_disputes >= 2 then 'disputed'
           else 'unverified'
         end
   where id = p_report_id
   returning * into v_report;

  return v_report;
end;
$$;

create or replace function public.resolve_obstacle_report(
  p_report_id uuid,
  p_voter_id uuid
)
returns public.obstacle_reports
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.obstacle_reports;
  v_resolution_count integer;
begin
  if p_voter_id is null or p_report_id is null then
    raise exception 'Не удалось определить отметку или устройство';
  end if;

  select * into v_report
    from public.obstacle_reports
   where id = p_report_id
   for update;
  if not found then raise exception 'Отметка не найдена'; end if;
  if v_report.status = 'resolved' then return v_report; end if;
  if v_report.reporter_id = p_voter_id then
    raise exception 'Автор отметки не может единолично закрыть её';
  end if;

  insert into public.obstacle_resolution_votes(report_id, voter_id)
  values (p_report_id, p_voter_id)
  on conflict (report_id, voter_id) do nothing;

  if not found then
    raise exception 'С этого устройства уже отправлено сообщение об устранении';
  end if;

  select count(*) into v_resolution_count
    from public.obstacle_resolution_votes
   where report_id = p_report_id;

  if v_resolution_count >= 2 then
    update public.obstacle_reports
       set status = 'resolved'
     where id = p_report_id
     returning * into v_report;
  end if;

  return v_report;
end;
$$;

revoke all on function public.submit_obstacle_report(text, text, double precision, double precision, uuid) from public;
revoke all on function public.vote_obstacle_report(uuid, uuid, boolean) from public;
revoke all on function public.resolve_obstacle_report(uuid, uuid) from public;
grant execute on function public.submit_obstacle_report(text, text, double precision, double precision, uuid) to anon, authenticated;
grant execute on function public.vote_obstacle_report(uuid, uuid, boolean) to anon, authenticated;
grant execute on function public.resolve_obstacle_report(uuid, uuid) to anon, authenticated;

comment on table public.obstacle_reports is
  'Community-submitted obstacle reports. Reports are informational and are not proof that a route is safe or accessible.';
