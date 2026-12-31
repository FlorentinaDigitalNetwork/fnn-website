import fs from 'node:fs';
import path from 'node:path';

// Publication operator, not author. Historical attribution from the public FNN
// deployment history on 2026-12-29. Unknown IDs are intentionally not guessed.
const legacy = Object.freeze({
  "fnn-20261229-182729-5f1d68": "ChatGPT",
  "fnn-20261229-180721-ecd27a": "ChatGPT",
  "fnn-20261229-162832-7f3a4e": "Florentina",
  "fnn-20261229-162550-3edcfe": "Florentina",
  "fnn-20261229-053116-c8dbd4": "Florentina",
  "fnn-20261228-162632-0341a8": "Florentina",
  "fnn-20261228-071626-b3394f": "Florentina",
  "fnn-20261228-032459-8a8350": "Florentina",
  "fnn-20261227-123721-ef94e9": "Florentina",
  "fnn-20261226-175547-8b9aa2": "Florentina",
  "fnn-20261226-112821-0c83b2": "Florentina",
  "fnn-20261226-071323-83bc22": "Florentina",
  "fnn-20261225-122126-9cc1d1": "Florentina",
  "fnn-20261225-050624-9d611d": "Florentina",
  "fnn-20261225-041635-77ec0f": "Florentina",
  "fnn-20261224-155611-80a47a": "Florentina",
  "fnn-20261224-133753-4819d6": "Florentina",
  "fnn-20261224-050745-9b2f50": "Florentina",
  "fnn-20261223-151641-f5a9f2": "Florentina",
  "fnn-20261223-145744-39dae3": "Florentina",
  "fnn-20261223-063550-5caf16": "Florentina",
  "fnn-20261222-160404-a163f9": "Florentina",
  "fnn-20261222-073552-5e830b": "Florentina",
  "fnn-20261222-031546-ec8211": "Florentina",
  "fnn-20261221-182204-9aea06": "Florentina",
  "fnn-20261221-144930-02464c": "Florentina",
  "fnn-20261221-142634-bfa817": "Florentina",
  "fnn-20261220-065135-e0bae3": "Florentina",
  "fnn-20261219-064411-9f9d10": "Florentina",
  "fnn-20261218-154156-6cc5c4": "Florentina",
  "fnn-20261218-144157-4f4cb2": "Florentina",
  "fnn-20261217-182848-4791ec": "Florentina",
  "fnn-20261217-082115-d6a8b2": "Florentina",
  "fnn-20261216-163258-f92c05": "Florentina",
  "fnn-20261216-082716-d1eac6": "Florentina",
  "fnn-20261216-051300-376722": "Florentina",
  "fnn-20261215-191812-3fd5dc": "Florentina",
  "fnn-20261215-131344-fd58ea": "Florentina",
  "fnn-20261215-065201-e6af3c": "Florentina",
  "fnn-20261214-192751-627d1a": "Florentina",
  "fnn-20261214-164053-d259f4": "Florentina",
  "fnn-20261214-074100-9dfc98": "Florentina",
  "fnn-20261214-065348-5a43d5": "Florentina",
  "fnn-20261213-105059-3f037d": "Florentina",
  "fnn-20261213-054043-599fe5": "Florentina",
  "fnn-20261212-190601-260b7d": "Florentina",
  "fnn-20261211-193102-a1eaaf": "Florentina",
  "fnn-20261210-142652-acd4f6": "Florentina",
  "fnn-20261210-073324-6feb71": "Florentina",
  "fnn-20261210-043427-20223a": "Florentina",
  "fnn-20261209-152030-34cac9": "Florentina",
  "fnn-20261209-075145-211269": "Florentina",
  "fnn-20261208-150221-1df283": "Florentina",
  "fnn-20261208-075053-d12023": "Florentina",
  "fnn-20261207-185051-d9e92b": "Florentina",
  "fnn-20261207-155425-5fb409": "Florentina",
  "fnn-20261207-132507-fd4d69": "Florentina",
  "fnn-20261207-021811-1e129d": "Florentina",
  "fnn-20261207-015454-90cf5d": "Florentina",
  "fnn-20261206-134444-508ab0": "Florentina",
  "fnn-20261206-091335-bbadfd": "Florentina",
  "fnn-20261206-053427-52eb9f": "Florentina",
  "fnn-20261205-175443-0b69cf": "Florentina",
  "fnn-20261204-182357-99cc3f": "Florentina",
  "fnn-20261204-133547-029d18": "Florentina",
  "fnn-20261204-074654-2f2ccc": "Florentina",
  "fnn-20261204-043949-e0a945": "Florentina",
  "fnn-20261203-045706-0907fa": "Florentina",
  "fnn-20261202-152719-b39747": "Florentina",
  "fnn-20261202-052104-16b52b": "Florentina",
  "fnn-20261202-044344-93eb85": "Florentina",
  "fnn-20261201-181528-b68583": "Florentina",
  "fnn-20261201-065557-43d4ef": "Florentina",
  "fnn-20261201-041801-84d9f6": "Florentina",
  "fnn-20261130-190424-a51753": "Florentina",
  "fnn-20261130-153403-86842c": "Florentina",
  "fnn-20261130-124151-434713": "Florentina",
  "fnn-20261130-113137-507f6a": "Florentina",
  "fnn-20261130-055405-fb741a": "Florentina",
  "fnn-20261129-181354-7f7095": "Florentina",
  "fnn-20261128-065152-e4fc70": "Florentina",
  "fnn-20261127-152110-d56fc1": "Florentina",
  "fnn-20261126-044046-54b590": "Florentina",
  "fnn-20261125-042128-e1ef23": "Florentina",
  "fnn-20261124-184346-afdc44": "Florentina",
  "fnn-20261124-184212-1c367b": "Florentina",
  "fnn-20261124-064158-a3e1b0": "Florentina",
  "fnn-20261123-063334-42c4b7": "Florentina",
  "fnn-20261122-161403-613692": "Florentina",
  "fnn-20261122-075534-64f6cc": "Florentina",
  "fnn-20261121-184133-ca359b": "Florentina",
  "fnn-20261121-050420-38c15a": "Florentina",
  "fnn-20261120-151440-a878a7": "Florentina",
  "fnn-20261120-143627-586f2d": "Florentina",
  "fnn-20261119-182155-c6886d": "Florentina",
  "fnn-20261119-151907-7676a4": "Florentina",
  "fnn-20261118-155408-d50946": "Florentina",
  "fnn-20261118-080824-6e2777": "Florentina",
  "fnn-20261118-035712-21386f": "Florentina",
  "fnn-20261117-144722-51e03a": "Florentina",
  "fnn-20261117-061705-689d49": "Florentina",
  "fnn-20261117-051311-2ded53": "Florentina",
  "fnn-20261116-144554-f1991c": "Florentina",
  "fnn-20261116-065618-8afc5b": "Florentina",
  "fnn-20261115-194349-8d05bb": "Florentina",
  "fnn-20261115-155303-032e18": "Florentina",
  "fnn-20261115-093610-b7a4f4": "Florentina",
  "fnn-20261115-045125-220d52": "Florentina",
  "fnn-20261114-185946-43b1ec": "Florentina",
  "fnn-20261114-152321-b69fc1": "Florentina",
  "fnn-20261114-103633-259e2d": "Florentina",
  "fnn-20261114-063228-05efd0": "Florentina",
  "fnn-20261114-045610-4e176e": "Florentina",
  "fnn-20261113-182039-264bad": "Florentina",
  "fnn-20261113-150619-f52244": "Florentina",
  "fnn-20261113-124928-691cb4": "Florentina",
  "fnn-20261113-080937-53b7dd": "Florentina",
  "fnn-20261113-072431-cc8368": "Florentina",
  "fnn-20261112-131341-1b4bb9": "Florentina",
  "fnn-20261112-101748-0cb0fa": "Florentina",
  "fnn-20261112-081054-db61fb": "Florentina",
  "fnn-20261112-063901-090cb9": "Florentina",
  "fnn-20261112-052609-2851b0": "Florentina",
  "fnn-20261112-041233-e9615b": "Florentina",
  "fnn-20261111-163510-55faec": "Florentina",
  "fnn-20261111-122323-48de9b": "Florentina",
  "fnn-20261111-065813-e800c1": "Florentina",
  "fnn-20261111-061444-6d39c0": "Florentina",
  "fnn-20261110-190952-604b0c": "Florentina",
  "fnn-20261110-173900-17cc66": "Florentina",
  "fnn-20261110-075237-b892df": "Florentina",
  "fnn-20261110-061855-da5946": "Florentina",
  "fnn-20261109-080544-28b46f": "Florentina",
  "fnn-20261109-031517-c8d65d": "Florentina",
  "fnn-20261109-014420-381576": "Florentina",
  "fnn-20261107-144943-918839": "Florentina",
  "fnn-20261106-143214-6d91e8": "Florentina",
  "fnn-20261105-170540-a77fdf": "Florentina",
  "fnn-20261105-130806-b1e947": "Florentina",
  "fnn-20261104-182947-071a00": "Florentina",
  "fnn-20261104-173548-d9a2cb": "Florentina",
  "fnn-20261104-060736-d0ebea": "Florentina",
  "fnn-20261103-142310-e80288": "Florentina",
  "fnn-20261103-142049-94673e": "Florentina",
  "fnn-20261103-064634-f3242a": "Florentina",
  "fnn-20261102-143618-2c017a": "Florentina",
  "fnn-20261102-105807-387274": "Florentina",
  "fnn-20261101-141041-9ec03a": "Florentina",
  "fnn-20261101-084442-bc4815": "Florentina",
  "fnn-20261031-185629-a60b22": "Florentina",
  "fnn-20261031-164101-300875": "Florentina",
  "fnn-20261031-140636-de4f07": "Florentina",
  "fnn-20261031-105958-be376f": "Florentina",
  "fnn-20261031-044302-a83dd2": "Florentina",
  "fnn-20261030-043219-36056f": "Florentina",
  "fnn-20261029-145640-30869f": "Florentina",
  "fnn-20261029-144042-552150": "Florentina",
  "fnn-20261029-093217-7df3fd": "Florentina",
  "fnn-20261029-043707-3e6b2f": "Florentina",
  "fnn-20261028-161746-09685c": "Florentina",
  "fnn-20261028-111504-349e94": "Florentina",
  "fnn-20261028-090109-6d6799": "Florentina",
  "fnn-20261028-063500-f24ebe": "Florentina",
  "fnn-20261028-040753-eb9dc4": "Florentina",
  "fnn-20261027-180549-a80355": "Florentina",
  "fnn-20261027-154913-651767": "Florentina",
  "fnn-20261027-122218-dc7a20": "Florentina",
  "fnn-20261027-090834-392237": "Florentina",
  "fnn-20261027-085718-76946a": "Florentina",
  "fnn-20261027-060707-ba5d36": "Florentina",
  "fnn-20261027-044402-7e9f8b": "Florentina",
  "fnn-20261027-015724-384827": "Florentina",
  "fnn-20261026-194300-02145a": "Florentina",
  "fnn-20261026-173109-80235d": "Florentina",
  "fnn-20261026-144342-881a54": "Florentina",
  "fnn-20261026-141652-3fe3f8": "Florentina",
  "fnn-20261026-114457-4c6b52": "Florentina",
  "fnn-20261026-090540-df848e": "Florentina",
  "fnn-20261026-064932-550a95": "Florentina",
  "fnn-20261026-062434-f5e15c": "Florentina",
  "fnn-20261026-051109-898a49": "Florentina",
  "fnn-20261026-042408-d6d327": "Florentina",
  "fnn-20261025-193135-91f941": "Florentina",
  "fnn-20261025-185913-a520fc": "Florentina",
  "fnn-20261025-182611-dfaceb": "Florentina",
  "fnn-20261025-160306-3e60fe": "Florentina",
  "fnn-20261025-141034-5f42cb": "Florentina",
  "fnn-20261025-115459-9d2219": "Florentina",
  "fnn-20261025-110835-40e5e7": "Florentina",
  "fnn-20261025-100003-a3c87a": "Florentina",
  "fnn-20261025-074601-6b3ac5": "Florentina"
});
const valid = value => value === 'Florentina' || value === 'ChatGPT';
const nativeCredit = /<div\b[^>]*\bclass="fnn-published-by"[^>]*\bdata-fnn-published-by="(Florentina|ChatGPT)"[^>]*>/i;
const dates = /<div\s+class="dates"[^>]*>[\s\S]*?<\/div>/i;
const compact = operator => '<span class="fnn-credit-small" data-fnn-published-by="' + operator + '"> · Publicat de: <strong>' + operator + '</strong></span>';
const full = operator => '<div class="fnn-published-by" data-fnn-published-by="' + operator + '" style="margin:8px 0 16px;font-size:0.95em">Publicat de: <strong>' + operator + '</strong>' + (operator === 'ChatGPT' ? ' · cu aprobarea Florentinei' : '') + '</div>';
const policy = '<section id="fnn-publication-policy"><h2>Cine publică articolele?</h2><p>Mențiunea „Publicat de” identifică operatorul care a efectuat publicarea, nu neapărat autorul textului. Florentina păstrează controlul editorial. ChatGPT poate publica numai cu aprobarea explicită a Florentinei.</p></section>';
const cardMarker = /<span\b[^>]*\bclass="fnn-credit-small"[^>]*>[\s\S]*?<\/span>/i;

export function applyPublicationCredits(out, selected) {
  const effective = new Map();
  const totals = {Florentina: 0, ChatGPT: 0, unassigned: 0};
  for (const p of selected) {
    const match = /^Articole\/([A-Za-z0-9_-]+)\.html$/.exec(p);
    if (!match) continue;
    const target = path.join(out, p);
    let html = fs.readFileSync(target, 'utf8');
    const native = nativeCredit.exec(html)?.[1];
    const operator = valid(native) ? native : legacy[match[1]];
    if (!valid(operator)) { totals.unassigned++; continue; }
    effective.set(match[1], operator);
    totals[operator]++;
    if (native) continue;
    if (dates.test(html)) html = html.replace(dates, block => block + '\n' + full(operator));
    else if (/<\/h1>/i.test(html)) html = html.replace(/<\/h1>/i, block => block + '\n' + full(operator));
    else throw new Error('Article credit insertion point missing: ' + p);
    fs.writeFileSync(target, html);
  }

  for (const p of ['index.html', 'arhiva.html', 'rss.html']) {
    if (!selected.has(p)) continue;
    const target = path.join(out, p);
    const html = fs.readFileSync(target, 'utf8');
    const updated = html.replace(/<article\b[^>]*>[\s\S]*?<\/article>/gi, block => {
      const id = /\bdata-search-id="([A-Za-z0-9_-]+)"/i.exec(block)?.[1]
        || /href="\/?Articole\/([A-Za-z0-9_-]+)(?:\.html)?"/i.exec(block)?.[1];
      const operator = effective.get(id);
      if (!operator) return block;
      if (cardMarker.test(block)) return block.replace(cardMarker, compact(operator));
      const metadata = p === 'rss.html' ? /<\/small>/i : /(<div class="meta">[\s\S]*?)(<\/div>)/i;
      return p === 'rss.html'
        ? block.replace(metadata, end => compact(operator) + end)
        : block.replace(metadata, (_, start, end) => start + compact(operator) + end);
    });
    fs.writeFileSync(target, updated);
  }

  if (selected.has('despre.html')) {
    const target = path.join(out, 'despre.html');
    const html = fs.readFileSync(target, 'utf8');
    if (!html.includes('id="fnn-publication-policy"')) {
      const anchor = /<h2>Politica editorială[^<]*<\/h2>/i;
      if (anchor.test(html)) fs.writeFileSync(target, html.replace(anchor, title => policy + '\n' + title));
      else if (/<\/article>/i.test(html)) fs.writeFileSync(target, html.replace(/<\/article>/i, tag => policy + tag));
    }
  }
  console.log('FNN publication credits: ' + JSON.stringify(totals));
  return totals;
}
