/* EvoHertz: the screen. Two meters on one page: Spectrum (src/app/55-tune-rta.js) and Level (src/app/56-tune-spl.js). This file owns what they share:
   the microphone, the frame loop, the accidental spelling (C♯ or D♭) and the A4 reference used to name the loudest frequency. */
(()=>{
  const $=s=>document.querySelector(s);
  /* Accidental spelling: sharps, flats, or custom per note. Saved on this device. */
  let SP={mode:'sharp',custom:{1:'#',3:'#',6:'#',8:'#',10:'#'}};
  try{const j=JSON.parse(localStorage.getItem('evohertz.spell')||'null');if(j&&j.mode)SP={mode:j.mode,custom:Object.assign(SP.custom,j.custom||{})}}catch(e){}
  const spSave=()=>{try{localStorage.setItem('evohertz.spell',JSON.stringify(SP))}catch(e){}};
  const spDraw=()=>{
    $('#tnSp').dataset.s=SP.mode;
    document.querySelectorAll('#tnSpM button').forEach(b=>b.classList.toggle('on',b.dataset.s===SP.mode));
    $('#tnSpC').innerHTML=[1,3,6,8,10].map(pc=>{const cur=ET.noteName(pc,SP);return '<button type="button" data-pc="'+pc+'">'+cur+'<small>'+ET.SHARP[pc]+' / '+ET.FLAT[pc]+'</small></button>'}).join('');
    $('#tnSpP').textContent=[0,1,2,3,4,5,6,7,8,9,10,11].map(p=>ET.noteName(p,SP)).join('  ');
    $('#tnSpB').textContent=SP.mode==='sharp'?'C♯':SP.mode==='flat'?'D♭':'C♯/D♭';
  };
  window.__tuneSP=()=>SP;
  const spOpen=o=>{$('#tnSp').hidden=!o;$('#tnSpBg').hidden=!o;if(o)spDraw()};
  $('#tnSpB').onclick=()=>spOpen(true);$('#tnSpX').onclick=$('#tnSpBg').onclick=()=>spOpen(false);
  $('#tnSpM').onclick=e=>{const b=e.target.closest('button');if(!b)return;SP.mode=b.dataset.s;spSave();spDraw()};
  $('#tnSpC').onclick=e=>{const b=e.target.closest('button');if(!b)return;const pc=+b.dataset.pc;SP.custom[pc]=SP.custom[pc]==='b'?'#':'b';SP.mode='custom';spSave();spDraw()};
  spDraw();
  const msg=t=>{const e=$('#tnMsg');if(e.textContent!==t)e.textContent=t};
  /* Spectrum or Level: the switch at the top of each. The choice is remembered. */
  let mode='rta',raf=0,paused=false;
  const setMode=m=>{if(m!=='rta'&&m!=='spl')m='rta';mode=m;$('#tune').dataset.mode=m;
    if(window.TuneRta)window.TuneRta.mode(m==='rta');if(window.TuneSpl)window.TuneSpl.mode(m==='spl');
    try{localStorage.setItem('evohertz.mode',m)}catch(e){}};
  $('#tune').addEventListener('click',e=>{const b=e.target.closest('.mtSw button');if(b&&b.dataset.go)setMode(b.dataset.go)});
  let saved='rta';try{saved=localStorage.getItem('evohertz.mode')||'rta'}catch(e){}
  setMode(saved);
  const tick=()=>{
    raf=requestAnimationFrame(tick);
    const on=$('#tune').classList.contains('on')&&!document.hidden;
    if(!on){if(!paused&&TuneMic.on){paused=true;TuneMic.pause()}return}
    if(paused){paused=false;TuneMic.resume()}
    const b=TuneMic.read();if(!b)return;
    const now=performance.now();
    if(window.TunePerf)window.TunePerf.sample(now);
    if(mode==='spl'){if(window.TuneSpl)window.TuneSpl.frame(now,b,TuneMic.sampleRate)}
    else if(window.TuneRta)window.TuneRta.frame(now,b,TuneMic.sampleRate);
  };
  /* The microphone starts by itself. If the browser blocks it, tapping the screen tries again. iOS also needs a touch before audio may run. */
  const MIC_MSG={recovering:'Reconnecting the microphone…',blocked:'Microphone is blocked. Allow it in the browser or iOS Settings, then tap the screen.',nodevice:'No microphone found. Plug one in, or tap the screen to retry.',unsupported:'This browser has no microphone access.',silent:'The microphone sends no sound. Make sure nothing covers it.'};
  TuneMic.subscribe(s=>{if(s==='live')msg('Listening…');else if(MIC_MSG[s])msg(MIC_MSG[s])});
  const begin=async()=>{await TuneMic.start();if(!raf)tick()};
  $('#tnLib').onclick=()=>settingsOpen();
  begin();
})();
