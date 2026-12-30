(() => {
  'use strict';
  const until = Date.parse('2027-01-04T00:00:00+02:00');
  const from = Date.parse('2026-12-29T00:00:00+02:00');
  const active = () => Date.now() >= from && Date.now() < until;
  if (!active()) return;

  const key = 'fnn-bing-party-2026';
  const storage = {
    get(k) { try { return sessionStorage.getItem(key + k); } catch { return null; } },
    set(k,v) { try { sessionStorage.setItem(key + k,v); } catch {} }
  };
  const host = document.createElement('div');
  host.id = 'fnn-bing-party';
  const shadow = host.attachShadow({mode:'open'});
  shadow.innerHTML = `
<style>
:host{font:15px/1.45 system-ui,Arial,sans-serif;color:#142746;z-index:9999;position:fixed;right:14px;bottom:14px;max-width:calc(100vw - 28px);pointer-events:none}
*{box-sizing:border-box}
.panel{pointer-events:auto;background:#fff9e8;border:2px solid #d39213;border-radius:16px;box-shadow:0 12px 32px #0004;width:min(420px,calc(100vw - 28px));max-height:calc(100vh - 100px);overflow:auto;padding:17px;margin-bottom:9px}
.panel[hidden]{display:none}
h2{font-size:clamp(20px,4vw,25px);line-height:1.15;margin:6px 0 10px;color:#0b355a}
p{margin:0 0 13px} .kicker{font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:800;color:#855300}
.actions,.dock{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dock{justify-content:flex-end;pointer-events:auto}
button,a{font:inherit;font-weight:700;cursor:pointer;border:1px solid #9c6915;border-radius:999px;padding:8px 12px;background:#fff;color:#143453;text-decoration:none}
button.primary,a.primary{background:#0b4d65;color:#fff;border-color:#0b4d65}
button:focus-visible,a:focus-visible{outline:3px solid #bd7800;outline-offset:3px}
.close{float:right;padding:4px 10px} .status{font-size:12px;color:#4f4f4f;margin:10px 0 0}
@media(max-width:480px){:host{right:10px;bottom:10px;max-width:calc(100vw - 20px)}.panel{width:calc(100vw - 20px)}button,a{font-size:13px}}
</style>
<section class="panel" role="dialog" aria-labelledby="party-title" aria-describedby="party-desc" hidden>
<button class="close" type="button" aria-label="Închide anunțul">✕</button>
<div class="kicker">Ediție festivă · până pe 3 ianuarie 2027</div>
<h2 id="party-title">🎉 FNN a ajuns în Bing Search!</h2>
<p id="party-desc">Am fost indexați oficial! FNN a apărut primul la căutarea numelui publicației și a fost citat de Bing Copilot. Sărbătorim împreună!</p>
<div class="actions"><a class="primary" href="/Articole/fnn-20261229-182729-5f1d68">Vezi ediția specială</a><button type="button" class="music">🎵 Pornește muzica</button></div>
<p class="status" role="status">Muzică instrumentală originală. Redare la alegerea ta.</p>
</section>
<div class="dock" aria-label="Controale de sărbătoare FNN"><button type="button" class="reopen" aria-expanded="false">🎉 FNN în Bing</button><button type="button" class="music" aria-pressed="false">🎵 Pornește muzica</button></div>
`;
  const panel = shadow.querySelector('.panel');
  const reopen = shadow.querySelector('.reopen');
  const buttons = [...shadow.querySelectorAll('.music')];
  const status = shadow.querySelector('.status');
  const player = new Audio();
  player.preload = 'none';
  player.loop = true;
  player.volume = 0.3;
  let disposed = false;
  function show() {
    if (!active() || disposed) return;
    panel.hidden = false;
    reopen.setAttribute('aria-expanded','true');
    storage.set('-seen','yes');
  }
  function hide() {
    panel.hidden = true;
    reopen.setAttribute('aria-expanded','false');
  }
  function sync() {
    const playing = !player.paused && !player.ended;
    for (const b of buttons) {
      b.textContent = playing ? '⏸ Oprește muzica' : '🎵 Pornește muzica';
      b.setAttribute('aria-pressed',String(playing));
    }
  }
  async function start() {
    if (!active() || disposed) return;
    if (!player.getAttribute('src')) player.src = '/fnn-party.mp3';
    try {
      await player.play();
      if (!active() || disposed) { player.pause(); return; }
      storage.set('-music','yes');
      status.textContent = 'Petrecerea FNN este pornită. Poți opri muzica oricând.';
    } catch {
      storage.set('-music','no');
      status.textContent = 'Browserul nu a pornit muzica. Apasă din nou pentru redare.';
    }
    sync();
  }
  function stop() {
    player.pause();
    storage.set('-music','no');
    status.textContent = 'Muzica este oprită.';
    sync();
  }
  function toggle() { if (player.paused) start(); else stop(); }
  for (const b of buttons) b.addEventListener('click',toggle);
  shadow.querySelector('.close').addEventListener('click',() => { hide(); reopen.focus(); });
  reopen.addEventListener('click',() => { if(panel.hidden) show(); else hide(); });
  shadow.addEventListener('keydown',e => { if (e.key === 'Escape' && !panel.hidden) { hide(); reopen.focus(); } });
  player.addEventListener('play',sync);
  player.addEventListener('pause',sync);
  player.addEventListener('error',() => { stop(); status.textContent = 'Fișierul audio nu este disponibil.'; });
  document.body.appendChild(host);
  if (!storage.get('-seen')) show();
  if (storage.get('-music') === 'yes') start();
  function expire() {
    if (active() || disposed) return;
    disposed = true;
    stop();
    player.removeAttribute('src');
    player.load();
    host.remove();
    clearInterval(timer);
    document.removeEventListener('visibilitychange', expire);
  }
  const timer = setInterval(expire, 1000);
  document.addEventListener('visibilitychange', expire);
})();
