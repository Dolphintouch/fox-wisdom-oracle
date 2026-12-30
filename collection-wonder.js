(() => {
  'use strict';
  const trigger = document.getElementById('mystery-pick');
  const again = document.getElementById('mystery-again');
  const result = document.getElementById('mystery-result');
  const link = document.getElementById('mystery-link');
  const realms = [...document.querySelectorAll('#readings a[data-realm]')];
  let last = null;
  function choose(){
    const available = realms.filter(realm => realm !== last);
    if (!available.length) return;
    const realm = available[Math.floor(Math.random() * available.length)];
    last = realm;
    link.href = realm.getAttribute('href');
    link.textContent = 'Enter: ' + realm.querySelector('strong').textContent;
    result.hidden = false;
    link.focus({preventScroll:true});
  }
  if (trigger && again && result && link && realms.length) {
    trigger.addEventListener('click', choose);
    again.addEventListener('click', choose);
  }
})();

(() => {
  'use strict';
  const stage = document.getElementById('deck-stage');
  if (!stage) return;
  const cards = [...stage.querySelectorAll('.carousel-card')];
  const title = document.getElementById('deck-caption');
  const count = document.getElementById('deck-count');
  const prev = document.getElementById('deck-prev');
  const next = document.getElementById('deck-next');
  if (!cards.length || !title || !count || !prev || !next) return;
  let selected = 0, gesture = null, blockClickUntil = 0;
  const wrap = i => (i + cards.length) % cards.length;
  function render() {
    const hadFocus = cards.includes(document.activeElement);
    cards.forEach((card, i) => {
      const pos = i === selected ? 'current' : i === wrap(selected - 1) ? 'prev' : i === wrap(selected + 1) ? 'next' : 'off';
      card.dataset.pos = pos;
      if (pos === 'off') { card.setAttribute('aria-hidden','true'); card.tabIndex = -1; }
      else { card.removeAttribute('aria-hidden'); card.tabIndex = 0; }
      if (pos === 'current') card.setAttribute('aria-current','true'); else card.removeAttribute('aria-current');
    });
    title.textContent = cards[selected].getAttribute('aria-label').replace(/^Open /,'');
    count.textContent = (selected + 1) + ' of ' + cards.length;
    if (hadFocus) cards[selected].focus({preventScroll:true});
  }
  function step(delta) { selected = wrap(selected + delta); render(); }
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
  });
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    blockClickUntil = 0;
    gesture = {id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  window.addEventListener('pointermove', e => {
    if (!gesture || gesture.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stage.classList.add('dragging');
      stage.style.setProperty('--drag-x', Math.max(-90,Math.min(90,dx*.48))+'px');
    }
  });
  function end(e, cancelled) {
    if (!gesture || gesture.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    gesture = null;
    stage.classList.remove('dragging');
    stage.style.removeProperty('--drag-x');
    if (!cancelled && Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy)*1.25) {
      blockClickUntil = performance.now() + 650;
      step(dx < 0 ? 1 : -1);
    } else if (!cancelled && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
      blockClickUntil = performance.now() + 400;
    }
  }
  window.addEventListener('pointerup', e => end(e,false));
  window.addEventListener('pointercancel', e => end(e,true));
  stage.addEventListener('click', e => {
    if (e.detail !== 0 && performance.now() < blockClickUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
  },true);
  render();
})();

(() => {
  'use strict';
  const audio = document.getElementById('entrance-music');
  const button = document.getElementById('entrance-music-toggle');
  const label = document.getElementById('entrance-music-label');
  if (!audio || !button || !label) return;
  function sync(){
    const on = !audio.paused && !audio.ended;
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',on?'Pause soft woodland music':'Play soft woodland music');
    label.textContent = on?'Music on':'Music off';
  }
  button.addEventListener('click', async () => {
    if (!audio.paused) { audio.pause(); return; }
    try { await audio.play(); sync(); } catch (e) {
      sync();
      label.textContent='Try music again';
    }
  });
  audio.addEventListener('play',sync);
  audio.addEventListener('pause',sync);
  audio.addEventListener('ended',sync);
})();
