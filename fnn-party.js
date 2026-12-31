(() => {
  'use strict';
  // Petrecerea Bing FNN: 29 decembrie 2026 – 10 ianuarie 2027, inclusiv (ora României).
  const from = Date.parse('2026-12-29T00:00:00+02:00');
  const end = Date.parse('2027-01-11T00:00:00+02:00');
  const active = () => Date.now() >= from && Date.now() < end;
  if (!active() || document.getElementById('fnn-bing-party')) return;

  const key = 'fnn-bing-party-2027-collapsed';
  const stored = () => { try { return sessionStorage.getItem(key) === 'yes'; } catch { return false; } };
  const save = value => { try { sessionStorage.setItem(key, value ? 'yes' : 'no'); } catch {} };
  const host = document.createElement('div');
  host.id = 'fnn-bing-party';
  const shadow = host.attachShadow({mode:'open'});
  shadow.innerHTML = `
    <style>
      :host{display:block;position:static;box-sizing:border-box;width:100%;max-width:100%;min-width:0;margin:0 auto 20px;font:15px/1.5 system-ui,Arial,sans-serif;color:#f7fbff}
      *{box-sizing:border-box}
      [hidden]{display:none!important}
      .fest{overflow:hidden;isolation:isolate;border-radius:16px;border:1px solid #ca9f46;background:linear-gradient(120deg,#102a48 0%,#124c64 66%,#155a64 100%);box-shadow:0 6px 20px #132a4a24}
      .ribbon{height:9px;background:repeating-linear-gradient(120deg,#ffd371 0 25px,#26b3a5 25px 50px,#e97a80 50px 75px,#83b8ec 75px 100px);border-bottom:1px solid #ffffff3b}
      .head{padding:18px 22px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .eyebrow{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 5px;color:#ffe099;font-size:12px;font-weight:750;letter-spacing:.07em;text-transform:uppercase}
      .spark{color:#ffd371;font-size:18px}
      h2{color:#fff;font-size:clamp(20px,3vw,30px);line-height:1.2;letter-spacing:-.02em;margin:0;overflow-wrap:anywhere}
      .body{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:center;gap:18px;padding:0 22px 20px}
      .story{margin:0;color:#e5f1f8;font-size:15px}
      .actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end;min-width:0}
      button,a{display:inline-flex;align-items:center;justify-content:center;text-align:center;min-height:44px;font:inherit;font-weight:720;cursor:pointer;border:1px solid #aac5d3;border-radius:10px;padding:9px 13px;background:#ffffff0d;color:#fff;text-decoration:none;max-width:100%;overflow-wrap:anywhere}
      a.primary{background:#ffda8b;border-color:#ffda8b;color:#193348}
      button:hover,a:hover{filter:brightness(1.13)}
      button:focus-visible,a:focus-visible{outline:3px solid #ffe099;outline-offset:3px}
      .toggle{min-height:36px;font-size:13px;padding:7px 10px}
      .status{color:#d5e7ee;font-size:12px;margin:9px 0 0;text-align:right}
      .dots{display:flex;gap:7px;align-items:center;justify-content:center;padding:0 16px 13px}
      .dots i{display:block;width:7px;height:7px;border-radius:50%;background:#ffda8b}
      .dots i:nth-child(3n){background:#e97a80}.dots i:nth-child(3n+1){background:#5ad4c4}.dots i:nth-child(2n){border-radius:1px;transform:rotate(45deg);width:6px;height:6px}
      @media(max-width:700px){.head{padding:15px 15px 12px}.body{grid-template-columns:minmax(0,1fr);padding:0 15px 15px;gap:12px}.actions{justify-content:flex-start}.status{text-align:left}}
      @media(max-width:390px){.actions>*{flex:1 1 100%}.toggle{min-height:44px}.eyebrow{font-size:11px}}
      @media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
    </style>
    <section class="fest" aria-labelledby="party-title">
      <div class="ribbon" aria-hidden="true"></div>
      <div class="head">
        <div><p class="eyebrow"><span class="spark" aria-hidden="true">✦</span> Ediție festivă · până pe 10 ianuarie 2027</p>
        <h2 id="party-title">🎉 FNN a ajuns în Bing Search!</h2></div>
        <button class="toggle" type="button" aria-controls="party-body" aria-expanded="true">Restrânge</button>
      </div>
      <div id="party-body" class="body">
        <p class="story">Am fost indexați oficial! FNN a apărut primul la căutarea numelui publicației și a fost citat de Bing Copilot. Sărbătorim împreună!</p>
        <div>
          <div class="actions"><a class="primary" href="/Articole/fnn-20261229-182729-5f1d68">Vezi ediția specială</a><button type="button" class="music" aria-pressed="false">🎵 Pornește muzica</button></div>
          <p class="status" role="status">Muzică instrumentală originală · numai la cererea ta</p>
        </div>
      </div>
      <div class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    </section>
  `;
  const panel = shadow.querySelector('#party-body');
  const toggleButton = shadow.querySelector('.toggle');
  const music = shadow.querySelector('.music');
  const status = shadow.querySelector('.status');
  const player = new Audio();
  player.preload = 'none';
  player.loop = true;
  player.volume = 0.3;
  let disposed = false, starting = false;

  function setCollapsed(value) {
    panel.hidden = value;
    toggleButton.setAttribute('aria-expanded', String(!value));
    toggleButton.textContent = value ? 'Deschide petrecerea' : 'Restrânge';
    if (value) player.pause();
    save(value);
  }
  function sync() {
    const playing = !player.paused && !player.ended;
    music.textContent = playing ? '⏸ Oprește muzica' : '🎵 Pornește muzica';
    music.setAttribute('aria-pressed',String(playing));
  }
  async function toggleMusic() {
    if (!active() || disposed || starting) return;
    if (!player.paused) { player.pause(); status.textContent = 'Muzica este oprită.'; return; }
    starting = true;
    try {
      if (!player.getAttribute('src')) player.src = '/fnn-party.mp3';
      await player.play();
      if (!active() || disposed || panel.hidden) player.pause();
      else status.textContent = 'Petrecerea FNN este pornită. Poți opri muzica oricând.';
    } catch { if (!disposed) status.textContent = 'Browserul nu a pornit muzica. Încearcă din nou.'; }
    finally { starting = false; sync(); }
  }
  toggleButton.addEventListener('click', () => setCollapsed(!panel.hidden));
  music.addEventListener('click', toggleMusic);
  player.addEventListener('play',sync);
  player.addEventListener('pause',sync);
  player.addEventListener('error',() => {
    if (!disposed) { player.pause(); status.textContent = 'Fișierul audio nu este disponibil.'; }
  });
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  if (main) main.prepend(host);
  else if (header) header.after(host);
  else document.body.prepend(host);
  setCollapsed(stored());

  function expire() {
    if (active() || disposed) return;
    disposed = true;
    player.pause();
    player.removeAttribute('src');
    player.load();
    host.remove();
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', expire);
    window.removeEventListener('pageshow', expire);
  }
  const timer = setTimeout(expire, Math.max(0, end - Date.now()));
  document.addEventListener('visibilitychange', expire);
  window.addEventListener('pageshow', expire);
})();
