import fs from 'node:fs';
import { applyPublicationCredits } from './publication-credits.mjs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const required = [
  'index.html', 'arhiva.html', 'despre.html', 'muzeu.html', 'api-uri.html',
  'rss.html', 'feed.xml', 'robots.txt', 'sitemap.xml', 'search-index.json',
  'BingSiteAuth.xml', 'googledc3f9f1bb90e47ae.html',
  'Jocuri/index.html', 'Jocuri/duel-imobiliar.html', 'Jocuri/simulator-piata-muncii.html',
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
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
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
applyPublicationCredits(out, selected);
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
