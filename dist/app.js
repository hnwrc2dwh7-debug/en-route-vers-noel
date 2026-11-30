(() => {
  'use strict';
  const puzzles = window.NOEL_PUZZLES;
  const $ = id => document.getElementById(id);
  const storageKey = 'recre-noel-v1';
  let persistent = true;
  let opened = new Set();
  let lastDay = 1;
  let snowOn = true;
  let currentDay = 1;
  let toastTimer;
  let animationTimer;
  let previousFocus;
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const saved = parsed && typeof parsed === 'object' ? parsed : {};
    opened = new Set((Array.isArray(saved.opened) ? saved.opened : []).filter(n => Number.isInteger(n) && n >= 1 && n <= 24));
    if (Number.isInteger(saved.lastDay) && saved.lastDay >= 1 && saved.lastDay <= 24) lastDay = saved.lastDay;
    snowOn = saved.snowOn !== false;
    localStorage.setItem(storageKey, JSON.stringify({ opened: [...opened], lastDay, snowOn }));
  } catch { persistent = false; }
  const dateParts = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', {timeZone:'Europe/Paris',month:'numeric',day:'numeric'}).formatToParts(new Date()).filter(p => p.type !== 'literal').map(p => [p.type,Number(p.value)]));
  const today = dateParts.month === 12 && dateParts.day <= 24 ? dateParts.day : null;
  const icons = ['gift','candy','tree','snowman','star','mitten','ornament','house','gift','tree','candy','star','snowman','ornament','mitten','gift','tree','house','star','candy','ornament','snowman','mitten','gift'];
  const grid = $('calendar-grid');
  function persist() {
    try { localStorage.setItem(storageKey,JSON.stringify({opened:[...opened],lastDay,snowOn})); }
    catch { persistent = false; }
    $('storage-note').hidden = persistent;
    $('saved-state').textContent = persistent ? '✓ Case mémorisée' : '✓ Ouverte pendant cette visite';
  }
  for (let n = 1; n <= 24; n++) {
    const card = document.createElement('button');
    card.className = 'day-card';
    card.dataset.day = n;
    card.innerHTML = `<span class="day-number">${String(n).padStart(2,'0')}</span><span class="card-spark" aria-hidden="true">${n % 2 ? '✧' : '✦'}</span><svg class="card-art" aria-hidden="true"><use href="#${icons[n-1]}"/></svg><span class="card-footer">${n === 24 ? 'Joyeux Noël !' : '2 petits jeux'}</span>`;
    if (n === today) { card.classList.add('today'); card.setAttribute('aria-current','date'); }
    card.addEventListener('click', () => openDay(n));
    grid.append(card);
  }
  function updateProgress() {
    for (const card of grid.children) {
      const n = Number(card.dataset.day);
      const visited = opened.has(n);
      card.classList.toggle('opened',visited);
      card.setAttribute('aria-label',`${n} décembre : ${puzzles[n-1].title}${visited ? ', déjà ouverte' : ''}`);
      if (visited && !card.querySelector('.opened-badge')) {
        const badge = document.createElement('span');
        badge.className = 'opened-badge'; badge.setAttribute('aria-hidden','true'); badge.textContent = '✓'; card.append(badge);
      }
    }
    $('progress-text').textContent = `${opened.size} / 24 cadeaux ouverts`;
    $('progress-fill').style.width = `${opened.size/24*100}%`;
    document.querySelector('.progress-track').setAttribute('aria-valuenow',opened.size);
    $('today-button').querySelector('span').textContent = today ? 'Ouvrir la case du jour' : opened.size ? 'Reprendre ma dernière case' : 'Ouvrir la première case';
  }
  function openDay(n) {
    if (!Number.isInteger(n) || n < 1 || n > 24) return;
    const dialog = $('day-dialog');
    if (!dialog.open) previousFocus = document.activeElement;
    const firstOpening = !opened.has(n);
    currentDay = lastDay = n;
    const p = puzzles[n-1];
    $('day-label').textContent = `${n} DÉCEMBRE · CADEAU ${n} / 24`;
    $('day-title').textContent = p.title;
    $('rebus').replaceChildren();
    p.symbols.forEach(([symbol,label,written],i) => {
      if (i) { const plus = document.createElement('span'); plus.className='rebus-plus'; plus.textContent='+'; plus.setAttribute('aria-label','puis'); $('rebus').append(plus); }
      const item = document.createElement('span'); item.className = 'rebus-item';
      const visual = document.createElement('span'); visual.textContent = symbol; visual.setAttribute('role','img'); visual.setAttribute('aria-label',label); item.append(visual);
      if (written && written !== symbol) { const word = document.createElement('span'); word.className='written'; word.textContent=written; item.append(word); }
      if (written === symbol) visual.className = 'written';
      $('rebus').append(item);
    });
    for (const [id,value] of Object.entries({'rebus-hint':p.rebusHint,'rebus-answer':p.rebus,'rebus-explanation':p.sounds,'riddle-question':p.question,'riddle-hint':p.hint,'riddle-answer':p.answer,'riddle-fact':p.fact})) $(id).textContent=value;
    dialog.querySelectorAll('details').forEach(d => d.open=false);
    $('previous-day').disabled = n === 1;
    $('next-day').textContent = n === 24 ? 'Joyeux Noël !' : 'Jour suivant';
    opened.add(n); persist(); updateProgress();
    clearTimeout(animationTimer);
    dialog.classList.remove('is-unwrapping');
    dialog.querySelector('.sparkle-burst')?.remove();
    if (!dialog.open) { dialog.showModal(); document.body.style.overflow='hidden'; }
    dialog.scrollTop=0;
    if (firstOpening && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void dialog.offsetWidth;
      dialog.classList.add('is-unwrapping');
      const burst=document.createElement('div'); burst.className='sparkle-burst'; burst.setAttribute('aria-hidden','true');
      for(let i=0;i<12;i++){ const star=document.createElement('span'); star.className='burst-star'; star.textContent=i%2?'✦':'✧'; star.style.left=`${8+i*7.5}%`; star.style.top=`${30+(i%4)*12}%`; star.style.animationDelay=`${.15+(i%3)*.08}s`; burst.append(star); }
      dialog.querySelector('.dialog-inner').append(burst);
      animationTimer=setTimeout(()=>{ dialog.classList.remove('is-unwrapping'); burst.remove(); },1400);
    }
    // Shared URLs can link directly to a day, without exposing any personal data.
    history.replaceState(null,'',`#jour-${n}`);
  }
  function closeDay(){ $('day-dialog').close(); }
  $('close-day').addEventListener('click',closeDay);
  $('day-dialog').addEventListener('close',()=>{document.body.style.overflow='';clearTimeout(animationTimer);$('day-dialog').classList.remove('is-unwrapping');history.replaceState(null,'','#calendrier');previousFocus?.focus();});
  $('previous-day').addEventListener('click',()=>openDay(currentDay-1));
  $('next-day').addEventListener('click',()=>currentDay===24?closeDay():openDay(currentDay+1));
  $('today-button').addEventListener('click',()=>openDay(today||lastDay));
  $('how-button').addEventListener('click',()=>{$('how-dialog').showModal();document.body.style.overflow='hidden';});
  const closeHow=()=>$('how-dialog').close();
  $('close-how').addEventListener('click',closeHow);
  $('lets-play').addEventListener('click',()=>{closeHow();$('calendrier').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
  $('how-dialog').addEventListener('close',()=>document.body.style.overflow='');
  for(const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();});
  function applySnow(){document.body.classList.toggle('no-snow',!snowOn);$('snow-button').setAttribute('aria-pressed',snowOn);$('snow-button').textContent=snowOn?'❄ Neige activée':'❄ Neige désactivée';}
  const snow=document.querySelector('.snowfall');
  for(let i=0;i<18;i++){const flake=document.createElement('span');flake.className='snowflake';flake.textContent=i%3?'·':'❄';flake.style.left=`${i*5.6}%`;flake.style.fontSize=`${10+i%4*3}px`;flake.style.animationDuration=`${14+i%6*3}s`;flake.style.animationDelay=`-${i*1.7}s`;snow.append(flake);}
  $('snow-button').addEventListener('click',()=>{snowOn=!snowOn;applySnow();persist();});
  function toast(message){clearTimeout(toastTimer);$('toast').replaceChildren(document.createTextNode(message));$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4300);}
  $('share-button').addEventListener('click',async()=>{
    const url=location.origin+location.pathname;
    try {
      if(navigator.share){await navigator.share({title:'En route vers Noël',text:'Un rébus et une énigme chaque jour, à résoudre ensemble !',url});return;}
      if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(url);toast('Lien copié ! Prêt à partager avec tes copains.');
    } catch(e){
      if(e.name==='AbortError')return;
      toast('Copie ce lien pour le partager :');clearTimeout(toastTimer);
      const field=document.createElement('input');field.className='copy-link';field.readOnly=true;field.value=url;field.setAttribute('aria-label','Lien du calendrier à copier');$('toast').append(field);field.focus();field.select();
      toastTimer=setTimeout(()=>$('toast').hidden=true,25000);
    }
  });
  updateProgress();applySnow();$('storage-note').hidden=persistent;
  const linkedDay=location.hash.match(/^#jour-(\d{1,2})$/);
  if(linkedDay)openDay(Number(linkedDay[1]));
})();
