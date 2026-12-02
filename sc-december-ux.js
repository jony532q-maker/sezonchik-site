(() => {
  'use strict';
  const deadline = Date.parse('2027-01-01T00:00:00+10:00');
  const timers = [...document.querySelectorAll('[data-ny-countdown]')];
  let interval;
  function update() {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    timers.forEach(el => {
      el.hidden = false;
      if (!seconds) {el.hidden = true; return;}
      const parts = {days: Math.floor(seconds/86400), hours: Math.floor(seconds/3600)%24, minutes: Math.floor(seconds/60)%60, seconds: seconds%60};
      Object.entries(parts).forEach(([key,value]) => {el.querySelector('[data-ny-'+key+']').textContent=String(value).padStart(2,'0');});
    });
    if (!seconds && interval) clearInterval(interval);
  }
  if (timers.length) {update(); if (Date.now() < deadline) interval=setInterval(update,1000);}
  document.querySelectorAll('[data-budget-target]').forEach(group => {
    const field = document.getElementById(group.dataset.budgetTarget);
    if (!field) return;
    const buttons = [...group.querySelectorAll('[data-budget]')];
    const sync = () => buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(field.value!=='' && Number(field.value)===Number(btn.dataset.budget))));
    buttons.forEach(btn=>btn.addEventListener('click',()=>{field.value=btn.dataset.budget;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));sync();}));
    field.addEventListener('input',sync);field.addEventListener('change',sync);
    document.getElementById('tree-reset')?.addEventListener('click',()=>queueMicrotask(sync));
    sync(); window.addEventListener('pageshow',sync);window.addEventListener('DOMContentLoaded',sync);
  });
})();
