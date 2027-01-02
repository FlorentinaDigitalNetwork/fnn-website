(() => {
  'use strict';
  const button = document.getElementById('reveal-email');
  const status = document.getElementById('contact-status');
  const address = document.getElementById('contact-address');
  let widget = null;
  let loadPromise;
  let attempt = 0;
  let busy = false;
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (loadPromise) return loadPromise;
    loadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      const timer = setTimeout(() => { script.remove(); reject(new Error('timeout')); }, 15000);
      script.onload = () => { clearTimeout(timer); window.turnstile ? resolve() : reject(new Error('unavailable')); };
      script.onerror = () => { clearTimeout(timer); script.remove(); reject(new Error('unavailable')); };
      document.head.appendChild(script);
    }).catch(error => { loadPromise = undefined; throw error; });
    return loadPromise;
  }
  function failed(id, message) {
    if (id !== attempt) return;
    busy = false;
    attempt++;
    button.disabled = false;
    button.textContent = 'Încearcă din nou';
    status.textContent = message;
  }
  async function reveal(token, id) {
    if (id !== attempt || !busy) return;
    status.textContent = 'Se verifică solicitarea…';
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      let response;
      try {
        response = await fetch('/contact-email', {
          method: 'POST', credentials: 'same-origin', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }), signal: controller.signal
        });
      } finally { clearTimeout(timer); }
      if (!response.ok) {
        let diagnostic = '';
        if (response.status === 503) {
          try {
            const errorData = await response.json();
            if (typeof errorData?.diagnostic === 'string' && /^FNN-C0[1-8]$/.test(errorData.diagnostic)) {
              diagnostic = ' (Referință: ' + errorData.diagnostic + ')';
            }
          } catch { /* No response details are shown. */ }
        }
        failed(id, 'Nu am putut verifica solicitarea. Încearcă din nou peste câteva secunde.' + diagnostic);
        return;
      }
      const data = await response.json();
      if (typeof data.email !== 'string' || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email)) throw new Error('invalid');
      if (id !== attempt) return;
      const link = document.createElement('a');
      link.href = 'mailto:' + data.email;
      link.textContent = data.email;
      address.replaceChildren(link);
      address.hidden = false;
      status.textContent = 'Adresa redacției este disponibilă. Apasă pe ea pentru a trimite un e-mail.';
      busy = false;
      attempt++;
      if (widget !== null) { window.turnstile.remove(widget); widget = null; }
      button.hidden = true;
      link.focus();
    } catch {
      failed(id, 'Nu am putut verifica solicitarea. Încearcă din nou peste câteva secunde.');
    }
  }
  button.addEventListener('click', async () => {
    if (busy) return;
    const id = ++attempt;
    busy = true;
    button.disabled = true;
    status.textContent = 'Se încarcă verificarea anti-spam…';
    try {
      await loadTurnstile();
      if (id !== attempt) return;
      if (widget !== null) window.turnstile.remove(widget);
      widget = window.turnstile.render('#contact-challenge', {
        sitekey: '0x4AAAAAAHMWjekb-3PmZZD7',
        action: 'fnn_contact',
        language: 'ro',
        size: 'flexible',
        callback: token => reveal(token, id),
        'expired-callback': () => failed(id, 'Verificarea a expirat. Încearcă din nou.'),
        'error-callback': () => { failed(id, 'Verificarea anti-spam nu este disponibilă momentan. Încearcă din nou.'); return true; },
        'timeout-callback': () => failed(id, 'Verificarea a expirat. Încearcă din nou.')
      });
      status.textContent = 'Așteaptă verificarea Cloudflare.';
    } catch { failed(id, 'Verificarea anti-spam nu s-a încărcat. Verifică dacă browserul permite Cloudflare și încearcă din nou.'); }
  });
})();
