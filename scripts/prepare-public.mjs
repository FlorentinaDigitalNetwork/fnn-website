import fs from 'node:fs';
import { applyComments } from './comments-build.mjs';
import { applyPublicationCredits } from './publication-credits.mjs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const required = [
  'index.html', 'arhiva.html', 'despre.html', 'contact.html', 'muzeu.html', 'api-uri.html',
  'rss.html', 'contact-reveal.js', 'feed.xml', 'robots.txt', 'sitemap.xml', 'search-index.json',
  'BingSiteAuth.xml', 'googledc3f9f1bb90e47ae.html',
  'fnn-comments.js', 'fnn-comments.css', 'fnn-comments-admin.js', 'moderare-comentarii.html',
  'Jocuri/index.html', 'Jocuri/duel-imobiliar.html', 'Jocuri/simulator-piata-muncii.html', 'Jocuri/bingo-emoji.html',
  'Muzeu/primul-excel-2015.xls', 'fnn-party.js', 'fnn-party.mp3'
];
const optional = ['FNN Logo.png', 'FNN coperta.png', '404.html'];
const publicPath = p => required.includes(p) || optional.includes(p) ||
  /^[a-f0-9]{32}\.txt$/.test(p) ||
  /^Articole\/[A-Za-z0-9_-]+\.html$/.test(p) ||
  /^Imagini\/[A-Za-z0-9_. /-]+\.(?:png|jpg|jpeg|webp|gif|avif)$/i.test(p) ||
  /^api\/[A-Za-z0-9_-]+\.json$/.test(p);
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean);
const selected = new Set(tracked.filter(publicPath));
for (const p of required) {
  if (!selected.has(p)) throw new Error('Missing public file: ' + p);
}
// FNN Publisher can regenerate its own sitemap without separately managed public pages.
let sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const extraUrls = ['https://fnn.gnica430.workers.dev/contact', 'https://fnn.gnica430.workers.dev/Jocuri/bingo-emoji'];
for (const extraUrl of extraUrls) {
  if ([...sitemap.matchAll(/<loc>(.*?)<\/loc>/gs)].some(m => m[1].trim() === extraUrl)) continue;
  if (!/<\/urlset\s*>/i.test(sitemap)) throw new Error('Invalid sitemap: missing urlset');
  sitemap = sitemap.replace(/<\/urlset\s*>/i, '<url><loc>' + extraUrl + '</loc></url>\n</urlset>');
}
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/gs)].map(m => new URL(m[1]));
if (!urls.length) throw new Error('Empty sitemap');
for (const url of urls) {
  if (url.origin !== 'https://fnn.gnica430.workers.dev') throw new Error('Unexpected sitemap origin');
  const p = decodeURIComponent(url.pathname).slice(1);
  const local = p.endsWith('/') || !p ? p + 'index.html' : p + '.html';
  if (!selected.has(local)) throw new Error('Sitemap target missing: ' + local);
}
const excel = fs.readFileSync(path.join(root, 'Muzeu/primul-excel-2015.xls'));
const { createHash } = await import('node:crypto');
if (createHash('sha256').update(excel).digest('hex') !== '9c3d9d3858ad7d242a477a356fc5d4824bfe18398188641d0eee380916c085e5') {
  throw new Error('Museum artifact integrity check failed');
}
if (fs.existsSync(out) && fs.lstatSync(out).isSymbolicLink()) throw new Error('Unsafe dist directory');
fs.rmSync(out, { recursive: true, force: true });
for (const p of selected) {
  const src = path.join(root, p), dst = path.join(out, p);
  if (!fs.lstatSync(src).isFile()) throw new Error('Not a regular asset: ' + p);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
// Publisher versions with two embedded games may regenerate the games catalog.
// Preserve the separately managed Bingo entry in the public build only.
const gamesIndexPath = path.join(out, 'Jocuri/index.html');
let gamesIndex = fs.readFileSync(gamesIndexPath, 'utf8');
if (!/href=["'](?:\/Jocuri\/|\.\/)?bingo-emoji(?:\.html)?["']/i.test(gamesIndex)) {
  const bingoCard = "<article class=\"game-card\"><div class=\"game-icon\" aria-hidden=\"true\">☀</div><h2>Bingo Emoji</h2><p>Extrage emoji-uri, completează o linie pe cartonaș și ascultă naratorul. Mod text și schimbarea simbolurilor incompatibile. Fără mize sau premii.</p><a class=\"play\" href=\"/Jocuri/bingo-emoji\">Joacă Bingo Emoji</a></article>";
  const oldGridEnd = /<\/article>\s*<\/div>\s*(?=<section class="notes">)/i;
  if (!oldGridEnd.test(gamesIndex)) throw new Error('Games catalog structure changed; cannot add Bingo safely');
  gamesIndex = gamesIndex.replace(oldGridEnd, '</article>\n' + bingoCard + '</div>\n');
}
gamesIndex = gamesIndex.replace('Două jocuri originale', 'Trei jocuri originale');
fs.writeFileSync(gamesIndexPath, gamesIndex);
// Keep Contact discoverable even when Publisher regenerates the editorial HTML.
// Only modify site navigation in the public build; article text remains untouched.
const addContactNav = html => html.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, nav => {
  if (/\bhref\s*=\s*["']\/contact(?:\.html)?["']/i.test(nav)) return nav;
  return nav.replace(/(<a\b[^>]*\bhref\s*=\s*["']\/despre(?:\.html)?["'][^>]*>[\s\S]*?<\/a>)/i,
    '$1<a href="/contact">Contact</a>');
});
for (const p of selected) {
  if (!/^(?:index|arhiva|despre|muzeu|api-uri|rss|contact)\.html$/.test(p) &&
      !/^Articole\/[A-Za-z0-9_-]+\.html$/.test(p) && p !== 'Jocuri/index.html') continue;
  const target = path.join(out, p);
  const html = fs.readFileSync(target, 'utf8');
  const updated = addContactNav(html);
  if (updated !== html) fs.writeFileSync(target, updated);
}
// The Publisher regenerates the legacy JavaScript email reveal in its footers.
// Remove it from EVERY published HTML asset, including older articles and games.
// The protected server endpoint is the only supported way to obtain the address.
const oldContact = /<span\b[^>]*\bclass=["']fnn-contact-reveal["'][^>]*>[\s\S]*?<\/script>\s*<\/span>/gi;
for (const p of selected) {
  if (!/\.html$/i.test(p)) continue;
  const target = path.join(out, p);
  const html = fs.readFileSync(target, 'utf8');
  const updated = html.replace(oldContact, '<a href="/contact">pagina Contact</a>');
  if (/<span\b[^>]*\bclass=["']fnn-contact-reveal["']/i.test(updated)) {
    throw new Error('Unrecognized legacy contact control: ' + p);
  }
  if (updated !== html) fs.writeFileSync(target, updated);
}
// Keep the deployed sitemap in sync with separately managed public pages.
fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap);
applyPublicationCredits(out, selected);
applyComments(out, selected);
// Temporary celebration is injected into public page copies, never the editorial sources.
const partyPages = p => /^(?:index|arhiva|despre|muzeu|api-uri|rss)\.html$/.test(p) ||
  /^Articole\/[A-Za-z0-9_-]+\.html$/.test(p);
for (const p of selected) {
  if (!partyPages(p)) continue;
  const target = path.join(out, p);
  const html = fs.readFileSync(target, 'utf8');
  if (!/<\/body\s*>/i.test(html)) throw new Error('Missing closing body: ' + p);
  if (!html.includes('/fnn-party.js')) {
    fs.writeFileSync(target, html.replace(/<\/body\s*>/i, '<script src="/fnn-party.js?v=20270110" defer></script>\n</body>'));
  }
}
console.log('FNN: ' + selected.size + ' public assets; ' + urls.length + ' sitemap pages validated.');
