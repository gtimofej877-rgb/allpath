(() => {
  'use strict';
  const KEY = 'allpath-accessibility-v1';
  const defaults = { blind:false, lowVision:false, deaf:false, deafblind:false, speech:true, haptics:true, voiceControl:false };
  let settings = (() => {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (_) { return Object.assign({}, defaults); }
  })();
  let recognition = null;
  let listening = false;
  let previousFocus = null;

  const style = document.createElement('style');
  style.textContent = [
    '.allpath-access-launcher{position:fixed;z-index:1400;right:14px;bottom:calc(82px + env(safe-area-inset-bottom));min-height:48px;padding:11px 15px;border-radius:16px;background:#caff35;color:#142000;border:2px solid #fff;font-weight:900;box-shadow:0 5px 22px #0008}',
    '.allpath-voice-widget{position:relative;z-index:1;width:100%;min-width:0;padding:2px 1px;background:transparent;color:inherit;border:0;border-radius:10px;box-shadow:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}',
    '.allpath-voice-head{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:9px;font-weight:900;text-align:center}',
    '.allpath-voice-state{font-size:8px;color:#caff35;margin:0;white-space:nowrap}',
    '.allpath-voice-toggle{appearance:none;width:36px;height:20px;min-width:36px;border-radius:20px;background:#657064;position:relative;cursor:pointer;outline-offset:3px;margin:0}',
    '.allpath-voice-toggle:checked{background:#9acb26}',
    '.allpath-voice-toggle:before{content:"";position:absolute;width:14px;height:14px;left:3px;top:3px;background:#fff;border-radius:50%;transition:transform .15s}',
    '.allpath-voice-toggle:checked:before{transform:translateX(16px)}',
    '.allpath-voice-start{width:100%;min-height:25px;margin:0;border:0;border-radius:8px;background:#caff35;color:#142000;font-weight:900;font-size:9px;padding:3px 1px}',
    '.allpath-voice-start:disabled{opacity:.45}',
    '.voice-assistant-host{margin-top:12px;padding:12px;border:1px solid #3b473b;border-radius:16px;background:#1a211b}',
    '.voice-assistant-host .allpath-voice-widget{width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"head toggle" "state state" "start start";gap:10px;align-items:center;padding:0}',
    '.voice-assistant-host .allpath-voice-head{grid-area:head;flex-direction:row;justify-content:flex-start;gap:8px;font-size:12px;text-align:left}',
    '.voice-assistant-host .allpath-voice-head>span{font-size:12px;letter-spacing:0}',
    '.voice-assistant-host .allpath-voice-toggle{grid-area:toggle;width:44px;height:24px;min-width:44px}',
    '.voice-assistant-host .allpath-voice-toggle:before{width:18px;height:18px;top:3px;left:3px}',
    '.voice-assistant-host .allpath-voice-toggle:checked:before{transform:translateX(20px)}',
    '.voice-assistant-host .allpath-voice-state{grid-area:state;font-size:11px;text-align:left;white-space:normal}',
    '.voice-assistant-host .allpath-voice-start{grid-area:start;min-height:42px;font-size:12px;padding:8px 12px;border-radius:11px}',
    'body.light-theme .voice-assistant-host{background:#f0f5ed;border-color:#aab9a4}',
    'body.allpath-modal-open{overflow:hidden}',
    '.allpath-access-dialog{position:fixed;z-index:1500;inset:0;background:#050805ed;color:#f7faf4;display:none;align-items:flex-end;justify-content:center;padding:12px;overscroll-behavior:contain}',
    '.allpath-access-dialog.open{display:flex}',
    '.allpath-access-card{width:min(100%,480px);max-height:88dvh;overflow:auto;background:#151a17;border:1px solid #64734b;border-radius:22px;padding:18px;box-shadow:0 18px 60px #000b}',
    '.allpath-access-card h2{font-size:21px;margin:0 0 7px}',
    '.allpath-access-card p{color:#c1cbbf;font-size:13px;line-height:1.5}',
    '.allpath-access-option{display:flex;align-items:flex-start;gap:12px;padding:13px 10px;border:1px solid #3b473b;border-radius:14px;margin:9px 0;background:#1c241e}',
    '.allpath-access-option input{width:24px;min-width:24px;height:24px;min-height:24px;margin:0;accent-color:#caff35}',
    '.allpath-access-option strong{display:block;font-size:14px}',
    '.allpath-access-option small{display:block;color:#b8c2b7;font-size:12px;line-height:1.45;margin-top:4px}',
    '.allpath-access-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:14px}',
    '.allpath-access-actions button{min-height:46px}',
    '.allpath-access-close{background:#303a32;color:#fff;border:1px solid #657064}',
    '.allpath-access-test{background:#caff35;color:#142000}',
    '.allpath-access-live{position:fixed;z-index:1450;left:12px;right:12px;bottom:calc(145px + env(safe-area-inset-bottom));padding:12px 14px;border:2px solid #caff35;border-radius:14px;background:#101810;color:#fff;font-weight:800;font-size:14px;display:none}',
    '.allpath-access-live.show{display:block}',
    'body.allpath-access-large{font-size:1.2em}',
    'body.allpath-access-large button,body.allpath-access-large input,body.allpath-access-large select{font-size:1.12em!important}',
    'body.allpath-access-contrast{filter:contrast(1.25)}',
    'body.light-theme .allpath-access-card,body.light-theme .allpath-voice-widget{background:#fff;color:#172027;border-color:#536b28}',
    'body.light-theme .allpath-access-card p,body.light-theme .allpath-access-option small{color:#46564d}',
    'body.light-theme .allpath-access-option{background:#f0f5ed;border-color:#aab9a4}',
    'body.light-theme .allpath-access-live{background:#fff;color:#172027}',
    '@media(max-width:390px){.allpath-voice-widget{width:calc(100vw - 145px);left:8px;padding:8px}.allpath-access-launcher{right:8px;padding:9px 10px}}',
    '@media(prefers-reduced-motion:reduce){.allpath-access-dialog,.allpath-access-live,.allpath-voice-toggle:before{transition:none!important}}'
  ].join('\n');
  document.head.appendChild(style);

  const launcher = document.createElement('button');
  launcher.type='button'; launcher.className='allpath-access-launcher'; launcher.textContent='ДОСТУПНОСТЬ';
  launcher.setAttribute('aria-haspopup','dialog'); launcher.setAttribute('aria-expanded','false');

  const voiceWidget = document.createElement('section');
  voiceWidget.className='allpath-voice-widget';
  voiceWidget.setAttribute('aria-label','Голосовой помощник');
  voiceWidget.innerHTML = '<div class="allpath-voice-head"><span>ГОЛОСОВОЙ ПОМОЩНИК</span><input class="allpath-voice-toggle" id="allpath-voice-toggle" type="checkbox" role="switch" aria-label="Включить голосового помощника"></div><div class="allpath-voice-state" id="allpath-voice-state"></div><button type="button" class="allpath-voice-start" id="allpath-voice-start">🎙 Сказать команду</button>';

  const dialog = document.createElement('section');
  dialog.className='allpath-access-dialog';
  dialog.setAttribute('role','dialog'); dialog.setAttribute('aria-modal','true'); dialog.setAttribute('aria-labelledby','allpath-access-title'); dialog.setAttribute('aria-hidden','true');
  dialog.innerHTML = '<div class="allpath-access-card"><h2 id="allpath-access-title">Настройки доступности</h2><p>Выбери один или несколько режимов. ALLPATH сочетает голосовые, визуальные и тактильные подсказки.</p><div id="allpath-access-options"></div><p><strong>Важно:</strong> вибрация зависит от устройства и браузера. Для подробных инструкций слепоглухим пользователям понадобится совместимый Брайль-дисплей и системная поддержка специальных возможностей.</p><div class="allpath-access-actions"><button type="button" class="allpath-access-test" id="allpath-haptic-test">Проверить вибрацию</button><button type="button" class="allpath-access-close" id="allpath-access-close">Закрыть</button></div></div>';

  const live=document.createElement('div');
  live.className='allpath-access-live'; live.setAttribute('role','status'); live.setAttribute('aria-live','assertive'); live.setAttribute('aria-atomic','true');
  document.body.append(launcher,dialog,live);
  const voiceHost=document.getElementById('voiceAssistantHost');
  if(voiceHost) voiceHost.appendChild(voiceWidget); else document.body.appendChild(voiceWidget);

  const options=[
    ['blind','Незрячий пользователь','Голосовые инструкции и совместимость со скринридером.'],
    ['lowVision','Слабовидящий пользователь','Увеличенный текст и повышенная контрастность интерфейса.'],
    ['deaf','Глухой или слабослышащий пользователь','Текстовые предупреждения и тактильные сигналы вместо обязательных звуковых подсказок.'],
    ['deafblind','Слепоглухой пользователь','Тактильные последовательности и текст для совместимого Брайль-дисплея.'],
    ['speech','Разрешить голосовые подсказки','Можно отключить, если звук не нужен или недоступен.'],
    ['haptics','Тактильные сигналы','Вибрация при поворотах, отклонении от маршрута и прибытии.']
  ];
  const host=dialog.querySelector('#allpath-access-options');
  options.forEach(([key,title,description])=>{
    const label=document.createElement('label'); label.className='allpath-access-option';
    const input=document.createElement('input'); input.type='checkbox'; input.checked=Boolean(settings[key]); input.dataset.key=key;
    input.addEventListener('change',()=>{
      settings[key]=input.checked;
      if(key==='deafblind'&&input.checked){
        settings.haptics=true; settings.speech=false;
        const h=host.querySelector('[data-key="haptics"]'); if(h)h.checked=true;
        const sp=host.querySelector('[data-key="speech"]'); if(sp)sp.checked=false;
      }
      if(key==='deaf'&&input.checked){settings.speech=false;const sp=host.querySelector('[data-key="speech"]');if(sp)sp.checked=false;}
      save();
    });
    const copy=document.createElement('span'); const strong=document.createElement('strong'); strong.textContent=title;
    const small=document.createElement('small'); small.textContent=description;
    copy.append(strong,small); label.append(input,copy); host.appendChild(label);
  });

  function announce(message){
    live.textContent=message; live.classList.add('show');
    window.clearTimeout(announce.timer);
    announce.timer=window.setTimeout(()=>live.classList.remove('show'),4500);
  }
  function save(options){
    let persisted=true;
    try{localStorage.setItem(KEY,JSON.stringify(settings));}
    catch(_){persisted=false;announce('Браузер не разрешил сохранить настройки на этом устройстве.');}
    document.body.classList.toggle('allpath-access-large',settings.lowVision);
    document.body.classList.toggle('allpath-access-contrast',settings.lowVision);
    if(settings.blind)document.body.setAttribute('data-accessibility-mode','blind');
    else document.body.removeAttribute('data-accessibility-mode');
    syncVoiceWidget();
    if(persisted&&(!options||options.announce!==false))announce('Настройки доступности сохранены.');
  }
  // Returns Promise<{ok:boolean, via:'native'|'web'|null, reason:string}>.
  // ok:true means the OS accepted the command; the device may still suppress it
  // (silent mode, battery saver, system "touch feedback" setting off).
  function nativeHaptics(){
    try{
      const cap=window.Capacitor;
      if(cap&&typeof cap.isNativePlatform==='function'&&cap.isNativePlatform()&&cap.Plugins&&cap.Plugins.Haptics)return cap.Plugins.Haptics;
    }catch(_){}
    return null;
  }
  const sleep=ms=>new Promise(resolve=>window.setTimeout(resolve,ms));
  async function vibrate(pattern,options){
    const force=Boolean(options&&options.force);
    if(!settings.haptics&&!force)return {ok:false,via:null,reason:'off'};
    const seq=(Array.isArray(pattern)?pattern:[pattern]).map(n=>Math.max(0,Number(n)||0));
    const native=nativeHaptics();
    if(native){
      try{
        for(let i=0;i<seq.length;i++){
          if(i%2===0){
            if(seq[i]>0)await native.vibrate({duration:Math.min(seq[i],1000)});
            await sleep(seq[i]);
          }else await sleep(seq[i]);
        }
        return {ok:true,via:'native',reason:''};
      }catch(error){
        return {ok:false,via:'native',reason:'native-error:'+(error&&error.message?error.message:String(error))};
      }
    }
    if(typeof navigator.vibrate!=='function')return {ok:false,via:null,reason:'unsupported'};
    try{
      const accepted=navigator.vibrate(seq);
      return accepted?{ok:true,via:'web',reason:''}:{ok:false,via:'web',reason:'rejected'};
    }catch(error){
      return {ok:false,via:'web',reason:'web-error:'+(error&&error.message?error.message:String(error))};
    }
  }
  function explainHapticFailure(result){
    const r=result.reason||'';
    if(r==='off')return 'Тактильные сигналы выключены в настройках ALLPATH.';
    if(r==='unsupported')return 'Вибрация недоступна: этот браузер или устройство не поддерживает Web Vibration API (так в Safari на iPhone). В установленном приложении ALLPATH вибрация работает через нативный модуль.';
    if(r==='rejected')return 'Система отклонила команду вибрации. Проверьте, что телефон не в беззвучном режиме или экономии заряда, и что в настройках телефона включена вибрация.';
    return 'Не удалось подать вибрацию: '+r.replace(/^[a-z-]+:/,'');
  }
  function syncVoiceWidget(){
    const toggle=voiceWidget.querySelector('#allpath-voice-toggle');
    const state=voiceWidget.querySelector('#allpath-voice-state');
    const button=voiceWidget.querySelector('#allpath-voice-start');
    toggle.checked=Boolean(settings.voiceControl);
    state.textContent=settings.voiceControl?'Помощник включён':'Помощник выключен';
    button.disabled=!settings.voiceControl || listening;
    button.textContent=listening?'🎙 Слушаю…':'🎙 Сказать команду';
  }
  function open(){
    if(dialog.classList.contains('open'))return;
    previousFocus=document.activeElement;
    dialog.classList.add('open');
    dialog.setAttribute('aria-hidden','false');
    launcher.setAttribute('aria-expanded','true');
    document.body.classList.add('allpath-modal-open');
    dialog.querySelector('#allpath-access-close').focus();
  }
  function close(){
    if(!dialog.classList.contains('open'))return;
    dialog.classList.remove('open');
    dialog.setAttribute('aria-hidden','true');
    launcher.setAttribute('aria-expanded','false');
    document.body.classList.remove('allpath-modal-open');
    const target=previousFocus&&typeof previousFocus.focus==='function'?previousFocus:launcher;
    previousFocus=null;
    target.focus();
  }
  launcher.addEventListener('click',open);
  dialog.querySelector('#allpath-access-close').addEventListener('click',close);
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  document.addEventListener('keydown',e=>{
    if(!dialog.classList.contains('open'))return;
    if(e.key==='Escape'){close();return;}
    if(e.key!=='Tab')return;
    const focusable=Array.from(dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')).filter(el=>el.getClientRects().length>0);
    if(!focusable.length){e.preventDefault();return;}
    const first=focusable[0],last=focusable[focusable.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  });
  dialog.querySelector('#allpath-haptic-test').addEventListener('click',async()=>{
    const result=await vibrate([120,70,120]);
    announce(result.ok
      ?'Команда вибрации отправлена ('+(result.via==='native'?'нативный модуль':'браузер')+'). Если вы ничего не почувствовали, проверьте системные настройки вибрации.'
      :explainHapticFailure(result));
  });
  voiceWidget.querySelector('#allpath-voice-toggle').addEventListener('change',e=>{
    settings.voiceControl=e.target.checked;
    if(!settings.voiceControl && recognition){try{recognition.abort();}catch(_){}}
    save();
    announce(settings.voiceControl?'Голосовой помощник включён. Нажми «Сказать команду», чтобы произнести команду.':'Голосовой помощник выключен.');
  });

  function signal(kind,text){
    announce(text||'Обновление навигации: '+kind);
    const patterns={turn:[100,80,180],warning:[250,100,250,100,250],danger:[400,100,400,100,400],arrival:[100,70,100,70,260],offRoute:[350,120,350]};
    vibrate(patterns[kind]||[120,80,120]).catch(()=>{});
  }
  function runCommand(command){
    announce('Распознано: '+command);
    if(/повтори|следующий поворот|озвучь маршрут/.test(command)){
      if(typeof window.speakNextTurn==='function')window.speakNextTurn();
    }else if(/где я|моё местоположение|мое местоположение/.test(command)){
      if(typeof window.speakStatus==='function')window.speakStatus();
      else announce('Чтобы определить местоположение, нажмите кнопку «Взять моё местоположение».');
    }else if(/начни навигацию|старт навигации/.test(command)){
      if(typeof window.startNavigation==='function')window.startNavigation();
    }else if(/останови навигацию|стоп навигации/.test(command)){
      if(typeof window.stopNavigation==='function')window.stopNavigation();
    }else if(/построй маршрут/.test(command)){
      announce('Введите адрес отправления и прибытия, затем нажмите «Построить маршрут».');
    }else{
      announce('Команда не распознана. Скажите: повтори, где я, начни навигацию или останови навигацию.');
    }
  }
  function startVoiceControl(){
    if(!settings.voiceControl){announce('Сначала включите голосового помощника переключателем.');return;}
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition){announce('Голосовое распознавание не поддерживается этим браузером.');return;}
    recognition=new Recognition();
    recognition.lang='ru-RU'; recognition.interimResults=false; recognition.maxAlternatives=1;
    const button=voiceWidget.querySelector('#allpath-voice-start');
    listening=true; syncVoiceWidget();
    recognition.onresult=event=>{
      const command=String(event.results && event.results[0] && event.results[0][0] ? event.results[0][0].transcript : '').toLowerCase().trim();
      runCommand(command);
    };
    recognition.onerror=event=>announce(event.error==='not-allowed'?'Нет доступа к микрофону. Разрешите его в настройках браузера.':'Голосовое управление: '+event.error);
    recognition.onend=()=>{listening=false;recognition=null;syncVoiceWidget();};
    try{recognition.start();}
    catch(_){listening=false;recognition=null;syncVoiceWidget();announce('Не удалось запустить микрофон.');}
  }
  voiceWidget.querySelector('#allpath-voice-start').addEventListener('click',startVoiceControl);

  if(typeof window.speakNextTurn==='function'){
    const original=window.speakNextTurn;
    window.speakNextTurn=function(){
      const text=(document.getElementById('nextInstruction')?.textContent||'Следуйте по маршруту')+'. '+(document.getElementById('nextDistance')?.textContent||'');
      signal('turn',text);
      if(settings.speech&&!settings.deafblind)return original.apply(this,arguments);
    };
  }
  if(typeof window.speakStatusText==='function'){
    const original=window.speakStatusText;
    window.speakStatusText=function(text){signal('status',text);if(settings.speech&&!settings.deafblind)return original.apply(this,arguments);};
  }
  if(typeof window.rerouteFromCurrentPosition==='function'){
    const original=window.rerouteFromCurrentPosition;
    window.rerouteFromCurrentPosition=async function(){signal('offRoute','Вы отклонились от маршрута. Перестраиваем путь.');return original.apply(this,arguments);};
  }

  window.ALLPATHAccessibility={getSettings:()=>Object.assign({},settings),announce,signal,startVoiceControl,vibrate};
  save({announce:false});
})();