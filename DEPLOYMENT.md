# Publicare automată FNN

Worker: `fnn`, ramură de producție: `main`.

- Build: `node scripts/prepare-public.mjs` (copie strictă a fișierelor publice urmărite în Git, verifică sitemap-ul și exemplarul Excel original).
- Deploy: `npx wrangler deploy` (configurație în `wrangler.jsonc`; numai `dist/` este publicat).
- Nu adăuga în Git fișierele private ale redacției, arhivele de backup, secrete sau tokenuri. Nu folosi un ZIP vechi pentru a suprascrie site-ul live.
- Înaintea unei actualizări din FNN Publisher, sincronizează exportul public cu depozitul și verifică modificările, inclusiv exponatul din Muzeu.
- În cazul unei erori, verifică jurnalul Cloudflare Workers Builds; versiunea existentă poate fi restaurată din Deployments.
