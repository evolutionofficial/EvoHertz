/* Settings, About, Privacy and Terms. */
function settingsOpen(){settingsRender();show('settings')}
function settingsRender(){const b=$('#setbody');b.textContent='';
  b.append(E('div','sgrp',L('Appearance','Tampilan')),sCard(
    sRow(L('Theme','Tema'),{right:sSeg([['dark',L('Dark','Gelap')],['light',L('Light','Terang')],['auto','Auto']],PREF.theme,v=>{PREF.theme=v;prefSave();applyTheme()})}),
    sRow(L('Performance','Performa'),{sub:L('Auto adapts to your phone. Low-end keeps every picture as it is and only makes the analysis lighter.','Auto menyesuaikan HP kamu. Low-end menjaga semua tampilan tetap sama, hanya analisisnya yang diringankan.'),right:sSeg([['auto','Auto'],['std','Standard'],['low','Low-end']],window.TunePerf?window.TunePerf.mode:'auto',v=>{if(window.TunePerf)window.TunePerf.set(v)})})));
  if(window.ApkUpdate)b.append(E('div','sgrp',L('App','Aplikasi')),sCard(window.ApkUpdate.row()));
  b.append(E('div','sgrp',L('About','Tentang')),sCard(
    sRow(L('About EvoHertz','Tentang EvoHertz'),{go:()=>docOpen('settings',L('About','Tentang'),docAbout)}),
    sRow(L('Privacy Policy','Kebijakan Privasi'),{go:()=>legalOpen('privacy')}),
    sRow(L('Terms of Service','Ketentuan Penggunaan'),{go:()=>legalOpen('terms')}),
    sRow(L('Contact support','Hubungi dukungan'),{sub:SUPPORT_EMAIL,go:()=>docOpen('settings',L('Support','Dukungan'),docSupport)})))}
function docAbout(b){
  const w=E('div','lgw');w.innerHTML=$('#tplLogo').innerHTML;
  const t=E('div');t.append(E('div','big','EvoHertz'),E('div','rel',L('Version','Versi')+' '+APP_REL));w.append(t);b.append(w);
  b.append(dP(L('EvoHertz is a spectrum analyser and sound level meter for musicians, built by Evolution Digital Studio. It listens through your microphone and shows the spectrum, the level and the loudest frequency. Everything is analysed on your device; no audio is recorded or uploaded.','EvoHertz adalah analyzer spektrum dan pengukur level suara untuk musisi, dibuat oleh Evolution Digital Studio. Ia mendengarkan lewat mikrofon dan menampilkan spektrum, level, dan frekuensi terkuat. Semua dianalisis di perangkatmu; tidak ada audio yang direkam atau diunggah.')));
  const CR=(role,names)=>{b.append(E('div','cr',role));names.forEach(n=>b.append(E('div','cn',n)))};
  CR(L('Concept & Idea','Ide & Konsep'),['Jeffry Ferdian']);
  CR(L('Design, Programming & Development','Desain, Pemrograman & Pengembangan'),['Jeffry Ferdian']);
  b.append(E('div','cr',''),dP('Developed by Evolution Digital Studio.'));
  const s=dP('Innovation for Musicians. Technology for Creativity.');s.style.fontWeight='700';b.append(s);
  }
function legalOpen(kind,from){const t=kind==='privacy'?L('Privacy Policy','Kebijakan Privasi'):L('Terms of Service','Ketentuan Penggunaan');
  docOpen(from||'settings',t,b=>{b.classList.add('legal');const d=E('div');const D=window.EVO_LEGAL&&window.EVO_LEGAL[kind];
    if(D)d.innerHTML=D[PREF.lang==='id'?'id':'en'];else d.append(E('p','',L('Open ','Buka ')+location.origin+'/'+kind+'.html'));b.append(d)})}
const SUPPORT_EMAIL='evolution.studio.id@gmail.com';
function docSupport(b){
  b.append(dP(L('Questions, a problem or an idea? Send us an email. We read every message.','Ada pertanyaan, masalah, atau ide? Kirim email ke kami. Setiap pesan kami baca.')));
  const body=['','','—','EvoHertz '+APP_REL+' (build '+APP_VER+')',navigator.userAgent].join('\n');
  const a=E('a','dbtn pri',L('Email support','Kirim email ke dukungan'));a.href='mailto:'+SUPPORT_EMAIL+'?subject='+encodeURIComponent('EvoHertz support')+'&body='+encodeURIComponent(body);a.target='_blank';a.rel='noopener';b.append(a);
  b.append(dH(L('Helpful to include','Sebaiknya sertakan')),dUl([L('What you were doing and what went wrong','Apa yang sedang kamu lakukan dan apa yang salah'),L('Your phone and what you were measuring','Jenis HP dan apa yang kamu ukur'),L('A screenshot, if you can','Screenshot, kalau bisa')]))}
$('#stX').onclick=()=>show('tune');

/* Reload app: drops the service worker and its caches so the newest version is fetched, then reloads. */
(()=>{const b=document.getElementById('tnRel');if(!b)return;
  b.onclick=async()=>{b.disabled=true;b.style.opacity=.5;
    try{if('serviceWorker' in navigator){const r=await navigator.serviceWorker.getRegistrations();await Promise.all(r.map(x=>x.unregister()))}}catch(e){}
    try{if(window.caches){const k=await caches.keys();await Promise.all(k.map(x=>caches.delete(x)))}}catch(e){}
    location.reload()}})();
