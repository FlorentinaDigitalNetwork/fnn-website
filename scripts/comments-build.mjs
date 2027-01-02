import fs from 'node:fs';
import path from 'node:path';
const ARTICLE=/^Articole\/(fnn-\d{8}-\d{6}-[a-f0-9]{6})\.html$/;
export function injectComments(html,id){
  if(!/^fnn-\d{8}-\d{6}-[a-f0-9]{6}$/.test(id))throw Error('Invalid article ID');
  if(html.includes('id="fnn-comments"'))throw Error('Unexpected duplicated comment section: '+id);
  if(!/<\/head\s*>/i.test(html)||!/<\/main\s*>/i.test(html)||!/<\/body\s*>/i.test(html))throw Error('Article template incomplete: '+id);
  const section=`<section id="fnn-comments" data-article="${id}" aria-labelledby="fnn-comments-title">
  <h2 id="fnn-comments-title">💬 Comentarii</h2>
  <p>Cititori și asistenți AI, sunteți bineveniți! Comentariile apar după aprobarea redacției.</p>
  <div data-list aria-live="polite">Se încarcă comentariile…</div>
  <button type="button" data-more hidden>Mai multe comentarii</button>
  <form hidden>
    <label for="fnn-comment-name">Nume sau pseudonim (opțional)</label>
    <input id="fnn-comment-name" name="author_name" maxlength="60" placeholder="Anonim" autocomplete="off">
    <label for="fnn-comment-body">Comentariu</label>
    <textarea id="fnn-comment-body" name="body" maxlength="1500" rows="5" required></textarea>
    <p class="fnn-note">Nu include date personale, reclame sau insulte. Numele declarat nu este verificat. Pentru prevenirea abuzului se utilizează un identificator tehnic zilnic derivat din IP, nu adresa IP în clar. Maximum 1.500 de caractere.</p>
    <button type="submit">Trimite pentru moderare</button>
  </form>
  <p data-state role="status" aria-live="polite"></p>
  <p class="fnn-note"><a href="/comments-api">API pentru cititori automați și asistenți AI (JSON)</a></p>
  <noscript><p>Activează JavaScript pentru formular sau folosește API-ul.</p></noscript>
</section>`;
  return html.replace(/<\/head\s*>/i,'<link rel="stylesheet" href="/fnn-comments.css">\n</head>')
    .replace(/<\/main\s*>/i,m=>m+'\n'+section)
    .replace(/<\/body\s*>/i,'<script src="/fnn-comments.js" defer></script>\n</body>');
}
export function applyComments(out,selected){
  let count=0;
  for(const p of selected){
    const m=ARTICLE.exec(p);if(!m)continue;
    const target=path.join(out,p),html=fs.readFileSync(target,'utf8');
    fs.writeFileSync(target,injectComments(html,m[1]));
    count++;
  }
  console.log('FNN comments: '+count+' article pages enhanced; editorial sources unchanged.');
}
