-- ALLPATH shared obstacle reports (Supabase / PostgreSQL)
-- Run this file in Supabase SQL Editor. The anon key is public; never put a service-role key in the app.

create extension if not exists pgcrypto;

create table if not exists public.obstacle_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (char_length(kind) between 2 and 80),
  description text not null default '' check (char_length(description) <= 160),
  longitude double precision not null check (longitude between -180 and 180),
  latitude double precision not null check (latitude between -90 and 90),
  status text not null default 'unverified' check (status in ('unverified','confirmed','disputed','resolved')),
  confirmations integer not null default 0 check (confirmations >= 0),
  disputes integer not null default 0 check (disputes >= 0),
  reporter_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days')
);

create index if not exists obstacle_reports_location_idx
  on public.obstacle_reports (latitude, longitude);
create index if not exists obstacle_reports_created_idx
  on public.obstacle_reports (created_at desc);
create index if not exists obstacle_reports_expiry_idx
  on public.obstacle_reports (expires_at);

alter table public.obstacle_reports enable row level security;

drop policy if exists "Public can read active obstacle reports" on public.obstacle_reports;
create policy "Public can read active obstacle reports"
  on public.obstacle_reports for select to anon, authenticated
  using (expires_at > now());

-- Writes are intentionally exposed only through constrained RPC functions.
revoke insert, update, delete on public.obstacle_reports from anon, authenticated;
grant select on public.obstacle_reports to anon, authenticated;

create or replace function public.submit_obstacle_report(
  p_kind text,
  p_description text,
  p_longitude double precision,
  p_latitude double precision,
  p_reporter_id uuid
) returns public.obstacle_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  created public.obstacle_reports;
begin
  if p_kind is null or char_length(trim(p_kind)) < 2 or char_length(p_kind) > 80 then
    raise exception 'Некорректный тип препятствия';
  end if;
  if coalesce(char_length(p_description),0) > 160 then
    raise exception 'Комментарий слишком длинный';
  end if;
  if p_longitude not between -180 and 180 or p_latitude not between -90 and 90 then
    raise exception 'Некорректные координаты';
  end if;
  if p_reporter_id is null then raise exception 'Не задан идентификатор устройства'; end if;

  insert into public.obstacle_reports(kind, description, longitude, latitude, reporter_id)
  values(trim(p_kind), coalesce(trim(p_description),''), p_longitude, p_latitude, p_reporter_id)
  returning * into created;
  return created;
end;
$$;

create or replace function public.vote_obstacle_report(
  p_report_id uuid,
  p_voter_id uuid,
  p_is_confirmed boolean
) returns public.obstacle_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  updated public.obstacle_reports;
begin
  if p_voter_id is null then raise exception 'Не задан идентификатор устройства'; end if;
  update public.obstacle_reports
  set confirmations = confirmations + case when p_is_confirmed then 1 else 0 end,
      disputes = disputes + case when p_is_confirmed then 0 else 1 end,
      status = case
        when confirmations + case when p_is_confirmed then 1 else 0 end >= 2
             and confirmations + case when p_is_confirmed then 1 else 0 end > disputes + case when p_is_confirmed then 0 else 1 end then 'confirmed'
        when disputes + case when p_is_confirmed then 0 else 1 end >= 2
             and disputes + case when p_is_confirmed then 0 else 1 end > confirmations + case when p_is_confirmed then 1 else 0 end then 'disputed'
        else 'unverified' end,
      updated_at = now(),
      expires_at = now() + interval '30 days'
  where id = p_report_id and expires_at > now()
    and reporter_id <> p_voter_id
  returning * into updated;
  if not found then raise exception 'Отметка не найдена или голосовать за свою отметку нельзя'; end if;
  return updated;
end;
$$;

revoke all on function public.submit_obstacle_report(text,text,double precision,double precision,uuid) from public;
revoke all on function public.vote_obstacle_report(uuid,uuid,boolean) from public;
grant execute on function public.submit_obstacle_report(text,text,double precision,double precision,uuid) to anon, authenticated;
grant execute on function public.vote_obstacle_report(uuid,uuid,boolean) to anon, authenticated;
