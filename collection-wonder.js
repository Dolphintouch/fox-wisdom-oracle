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
