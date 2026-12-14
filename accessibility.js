(() => {
  'use strict';
  const KEY = 'allpath-accessibility-v1';
  const defaults = { blind:false, lowVision:false, deaf:false, deafblind:false, speech:true, haptics:true, voiceControl:true };
  let settings = (() => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { return { ...defaults }; } })();
  const style = document.createElement('style');
  style.textContent = \`
    .allpath-access-launcher{position:fixed;z-index:1400;right:14px;bottom:calc(82px + env(safe-area-inset-bottom));min-height:48px;padding:11px 15px;border-radius:16px;background:#caff35;color:#142000;border:2px solid #fff;font-weight:900;box-shadow:0 5px 22px #0008}
    .allpath-access-dialog{position:fixed;z-index:1500;inset:0;background:#050805ed;color:#f7faf4;display:none;align-items:flex-end;justify-content:center;padding:12px}
    .allpath-access-dialog.open{display:flex}
    .allpath-access-card{width:min(100%,480px);max-height:88dvh;overflow:auto;background:#151a17;border:1px solid #64734b;border-radius:22px;padding:18px;box-shadow:0 18px 60px #000b}
    .allpath-access-card h2{font-size:21px;margin:0 0 7px}
    .allpath-access-card p{color:#c1cbbf;font-size:13px;line-height:1.5}
    .allpath-access-option{display:flex;align-items:flex-start;gap:12px;padding:13px 10px;border:1px solid #3b473b;border-radius:14px;margin:9px 0;background:#1c241e}
    .allpath-access-option input{width:24px;min-width:24px;height:24px;min-height:24px;margin:0;accent-color:#caff35}
    .allpath-access-option strong{display:block;font-size:14px}
    .allpath-access-option small{display:block;color:#b8c2b7;font-size:12px;line-height:1.45;margin-top:4px}
    .allpath-access-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:14px}
    .allpath-access-actions button{min-height:46px}
    .allpath-access-close{background:#303a32;color:#fff;border:1px solid #657064}
    .allpath-access-test{background:#caff35;color:#142000}
    .allpath-access-live{position:fixed;z-index:1450;left:12px;right:12px;bottom:calc(145px + env(safe-area-inset-bottom));padding:12px 14px;border:2px solid #caff35;border-radius:14px;background:#101810;color:#fff;font-weight:800;font-size:14px;display:none}
    .allpath-access-live.show{display:block}
    body.allpath-access-large{font-size:1.2em}
    body.allpath-access-large button,body.allpath-access-large input,body.allpath-access-large select{font-size:1.12em!important}
    body.allpath-access-contrast{filter:contrast(1.25)}
    body.allpath-access-contrast .panel,body.allpath-access-contrast #route{border-width:2px}
    body.light-theme .allpath-access-card{background:#fff;color:#172027;border-color:#536b28}
    body.light-theme .allpath-access-card p,body.light-theme .allpath-access-option small{color:#46564d}
    body.light-theme .allpath-access-option{background:#f0f5ed;border-color:#aab9a4}
    body.light-theme .allpath-access-live{background:#fff;color:#172027}
    @media(prefers-reduced-motion:reduce){.allpath-access-dialog,.allpath-access-live{transition:none!important}}
  \`;
  document.head.appendChild(style);

  const launcher = document.createElement('button');
  launcher.type='button'; launcher.className='allpath-access-launcher'; launcher.textContent='ДОСТУПНОСТЬ';
  launcher.setAttribute('aria-haspopup','dialog'); launcher.setAttribute('aria-expanded','false');
  const dialog = document.createElement('section');
  dialog.className='allpath-access-dialog'; dialog.setAttribute('role','dialog'); dialog.setAttribute('aria-modal','true'); dialog.setAttribute('aria-labelledby','allpath-access-title');
  dialog.innerHTML = \`
    <div class="allpath-access-card">
      <h2 id="allpath-access-title">Настройки доступности</h2>
      <p>Выбери один или несколько режимов. ALLPATH сочетает голосовые, визуальные и тактильные подсказки.</p>
      <div id="allpath-access-options"></div>
      <p><strong>Важно:</strong> вибрация зависит от устройства и браузера. Для подробных инструкций слепоглухим пользователям понадобится совместимый Брайль-дисплей и системная поддержка специальных возможностей.</p>
      <button type="button" class="allpath-access-test" id="allpath-voice-start" style="width:100%;min-height:46px;margin:8px 0">🎙 Запустить голосовое управление</button>\n      <div class="allpath-access-actions">
        <button type="button" class="allpath-access-test" id="allpath-haptic-test">Проверить вибрацию</button>
        <button type="button" class="allpath-access-close" id="allpath-access-close">Закрыть</button>
      </div>
    </div>\`;
  const live=document.createElement('div'); live.className='allpath-access-live'; live.setAttribute('role','status'); live.setAttribute('aria-live','assertive'); live.setAttribute('aria-atomic','true');
  document.body.append(launcher,dialog,live);

  const options=[
    ['blind','Незрячий пользователь','Голосовые инструкции и совместимость со скринридером.'],
    ['lowVision','Слабовидящий пользователь','Увеличенный текст и повышенная контрастность интерфейса.'],
    ['deaf','Глухой или слабослышащий пользователь','Текстовые предупреждения и тактильные сигналы вместо обязательных звуковых подсказок.'],
    ['deafblind','Слепоглухой пользователь','Тактильные последовательности и текст для совместимого Брайль-дисплея.'],
    ['speech','Разрешить голосовые подсказки','Можно отключить, если звук не нужен или недоступен.'],
    ['haptics','Тактильные сигналы','Вибрация при поворотах, отклонении от маршрута и прибытии.'],\n    ['voiceControl','Голосовое управление','Команды на русском языке через микрофон. Браузер запросит разрешение.']
  ];
  const host=dialog.querySelector('#allpath-access-options');
  options.forEach(([key,title,description])=>{
    const label=document.createElement('label'); label.className='allpath-access-option';
    const input=document.createElement('input'); input.type='checkbox'; input.checked=Boolean(settings[key]); input.dataset.key=key;
    input.addEventListener('change',()=>{
      settings[key]=input.checked;
      if(key==='deafblind'&&input.checked){settings.haptics=true;settings.speech=false;const h=host.querySelector('[data-key="haptics"]');if(h)h.checked=true;const sp=host.querySelector('[data-key="speech"]');if(sp)sp.checked=false;}\n      if(key==='deaf'&&input.checked){settings.speech=false;const sp=host.querySelector('[data-key="speech"]');if(sp)sp.checked=false;}
      save();
    });
    const copy=document.createElement('span'); const strong=document.createElement('strong'); strong.textContent=title;
    const small=document.createElement('small'); small.textContent=description; copy.append(strong,small); label.append(input,copy); host.appendChild(label);
  });

  function save(){
    localStorage.setItem(KEY,JSON.stringify(settings));
    document.body.classList.toggle('allpath-access-large',settings.lowVision);
    document.body.classList.toggle('allpath-access-contrast',settings.lowVision);
    if(settings.blind)document.body.setAttribute('data-accessibility-mode','blind');else document.body.removeAttribute('data-accessibility-mode');
    announce('Настройки доступности сохранены.');
  }
  function announce(message){live.textContent=message;live.classList.add('show');window.setTimeout(()=>live.classList.remove('show'),4500);}
  function vibrate(pattern){if(!settings.haptics||!('vibrate'in navigator))return false;try{return navigator.vibrate(pattern);}catch(_){return false;}}
  function open(){dialog.classList.add('open');launcher.setAttribute('aria-expanded','true');dialog.querySelector('#allpath-access-close').focus();}
  function close(){dialog.classList.remove('open');launcher.setAttribute('aria-expanded','false');launcher.focus();}
  launcher.addEventListener('click',open);
  dialog.querySelector('#allpath-access-close').addEventListener('click',close);
  dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.classList.contains('open'))close();});
  dialog.querySelector('#allpath-haptic-test').addEventListener('click',()=>announce(vibrate([120,70,120])?'Тестовый тактильный сигнал отправлен.':'Вибрация не поддерживается этим устройством или браузером.'));
  function signal(kind,text){
    announce(text||'Обновление навигации: '+kind);
    const patterns={turn:[100,80,180],warning:[250,100,250,100,250],arrival:[100,70,100,70,260],offRoute:[350,120,350]};
    vibrate(patterns[kind]||[120,80,120]);
  }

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

  function startVoiceControl(){
    if(!settings.voiceControl){announce('Сначала включите голосовое управление в настройках.');return;}
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Recognition){announce('Голосовое распознавание не поддерживается этим браузером. Используйте экранные кнопки или системный скринридер.');return;}
    const recognition=new Recognition();
    recognition.lang='ru-RU'; recognition.interimResults=false; recognition.maxAlternatives=1;
    const button=dialog.querySelector('#allpath-voice-start');
    button.disabled=true; button.textContent='🎙 Слушаю команду…';
    recognition.onresult=(event)=>{
      const command=String(event.results?.[0]?.[0]?.transcript||'').toLowerCase().trim();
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
    };
    recognition.onerror=(event)=>announce(event.error==='not-allowed'?'Нет доступа к микрофону. Разрешите его в настройках браузера.':'Голосовое управление: '+event.error);
    recognition.onend=()=>{button.disabled=false;button.textContent='🎙 Запустить голосовое управление';};
    try{recognition.start();}catch(_){button.disabled=false;button.textContent='🎙 Запустить голосовое управление';announce('Не удалось запустить микрофон.');}
  }
  dialog.querySelector('#allpath-voice-start').addEventListener('click',startVoiceControl);

  if(typeof window.rerouteFromCurrentPosition==='function'){
    const originalReroute=window.rerouteFromCurrentPosition;
    window.rerouteFromCurrentPosition=async function(){signal('offRoute','Вы отклонились от маршрута. Перестраиваем путь.');return originalReroute.apply(this,arguments);};
  }

  window.ALLPATHAccessibility={getSettings:()=>({...settings}),announce,signal,startVoiceControl};
  save();
})();