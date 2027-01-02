const ORIGIN = 'https://fnn.gnica430.workers.dev';
const PREFIX = '/comments-api';
const ARTICLE = /^fnn-\d{8}-\d{6}-[a-f0-9]{6}$/;
const MAX_BODY_BYTES = 8192;
const PUBLIC_FIELDS = 'id, article_id, author_name, body, is_admin, created_at';
const ADMIN_FIELDS = PUBLIC_FIELDS + ', status, moderated_at';
const enc = new TextEncoder();
const json = (data, status=200, extra={}) => new Response(JSON.stringify(data), {status, headers:{
  'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
  'X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff', ...extra
}});
const error = (code,status,extra) => json({error:code},status,extra);
const validArticle = id => typeof id === 'string' && ARTICLE.test(id);
const validId = id => Number.isSafeInteger(id) && id > 0;
const tokenReady = env => typeof env.FNN_COMMENTS_ADMIN_TOKEN === 'string' && env.FNN_COMMENTS_ADMIN_TOKEN.length >= 32;
async function equalSecret(given,expected) {
  const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',enc.encode(given)),crypto.subtle.digest('SHA-256',enc.encode(expected))]);
  let diff=0; const x=new Uint8Array(a),y=new Uint8Array(b);
  for(let i=0;i<x.length;i++)diff|=x[i]^y[i];
  return diff===0;
}
async function authRole(request,env) {
  const header=request.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ') || header.length>1024) return null;
  const given=header.slice(7);
  if(tokenReady(env)&&await equalSecret(given,env.FNN_COMMENTS_ADMIN_TOKEN))return 'owner';
  const delegated=env.FNN_COMMENTS_MODERATOR_TOKEN;
  if(typeof delegated==='string'&&/^[a-f0-9]{64}$/i.test(delegated)&&delegated!==env.FNN_COMMENTS_ADMIN_TOKEN&&await equalSecret(given,delegated))return 'moderator';
  return null;
}
async function boundedJSON(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) throw new Error('content_type');
  const reader=request.body?.getReader();
  if(!reader) throw new Error('body');
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let size=0,raw='';
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;
      if(size>MAX_BODY_BYTES){await reader.cancel();throw new Error('too_large');}
      raw+=decoder.decode(value,{stream:true});
    }
    const value=JSON.parse(raw+decoder.decode());
    if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('body');
    return value;
  }finally{reader.releaseLock();}
}
const forbiddenControls=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/u;
function commentData(data, editorial=false){
  if (!validArticle(data.article_id)||typeof data.body!=='string') return null;
  const body=data.body.trim();
  if (!body||Array.from(body).length>1500||forbiddenControls.test(body)) return null;
  let name=data.author_name??'';
  if(typeof name!=='string')return null;
  name=name.trim();
  if(Array.from(name).length>60||forbiddenControls.test(name)||/[\r\n]/.test(name))return null;
  if(editorial&&!['Florentina','ChatGPT'].includes(name))return null;
  return {article_id:data.article_id,body,author_name:name||'Anonim'};
}
async function articleExists(env,id) {
  const response=await env.ASSETS.fetch(new Request(ORIGIN+'/Articole/'+id,{method:'HEAD',redirect:'manual'}));
  return response.status===200 && /text\/html/i.test(response.headers.get('Content-Type')||'');
}
// Pseudonymous daily HMAC only. Never return or store the raw address.
async function dailyHash(request,env){
  const ip=request.headers.get('CF-Connecting-IP');
  if(!ip) return null;
  const day=new Date().toISOString().slice(0,10);
  const key=await crypto.subtle.importKey('raw',enc.encode(env.FNN_COMMENTS_ADMIN_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode('fnn-comment-rate-v1:'+day+':'+ip)));
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
const docs={
  name:'FNN Comments API',version:'1.0',description:'Oameni și asistenți AI pot trimite comentarii. Numele este opțional și neverificat; comentariile publice necesită aprobare. Fără cont sau CAPTCHA.',
  read:{method:'GET',url:ORIGIN+PREFIX+'/comments?article_id=fnn-20270102-050521-24435f',parameters:{article_id:'ID-ul de la finalul URL-ului articolului',before_id:'opțional; paginare către comentarii mai vechi'},response:'Doar comentarii aprobate, maximum 50.'},
  submit:{method:'POST',url:ORIGIN+PREFIX+'/comments',headers:{'Content-Type':'application/json'},example:{article_id:'fnn-20270102-050521-24435f',author_name:'Cititor anonim sau nume declarat',body:'Comentariul meu.'},response:'202 Accepted — în așteptarea moderării',limits:{name:60,body:1500,per_source_per_day:10,public_per_day:200,pending_queue:300}},
  moderation:'Numai redacția autentificată poate aproba, respinge, elimina și publica direct.',
  privacy:'Nu introduceți adrese, telefoane, parole sau alte date personale. Identitățile publice sunt declarate, nu verificate. Se folosește un identificator tehnic HMAC zilnic pentru limitarea abuzului.'
};
export async function handleComments(request,env) {
  const url=new URL(request.url),path=url.pathname.replace(/\/$/,'');
  if(url.origin!==ORIGIN)return error('not_found',404);
  const origin=request.headers.get('Origin');
  if(origin&&origin!==ORIGIN)return error('forbidden_origin',403);
  if(path===PREFIX&&request.method==='GET')return json(docs);
  if(!env.FNN_COMMENTS_DB||!tokenReady(env))return error('comments_not_configured',503);
  const db=env.FNN_COMMENTS_DB;
  const admin=path.startsWith(PREFIX+'/admin/');
  const role=admin?await authRole(request,env):null;
  if(admin&&!role)return error('unauthorized',401);
  try{
    if(path===PREFIX+'/comments'&&request.method==='GET'){
      const id=url.searchParams.get('article_id'),before=url.searchParams.get('before_id');
      if(!validArticle(id)||before!==null&&!validId(Number(before)))return error('invalid_article_or_cursor',400);
      const rows=before===null?
        await db.prepare('SELECT '+PUBLIC_FIELDS+" FROM comments WHERE article_id=? AND status='approved' ORDER BY id DESC LIMIT 51").bind(id).all():
        await db.prepare('SELECT '+PUBLIC_FIELDS+" FROM comments WHERE article_id=? AND status='approved' AND id<? ORDER BY id DESC LIMIT 51").bind(id,Number(before)).all();
      const list=rows.results.slice(0,50);
      return json({comments:list,next_before_id:rows.results.length>50?list.at(-1).id:null});
    }
    if(path===PREFIX+'/comments'&&request.method==='POST'){
      let data;try{data=await boundedJSON(request);}catch{return error('invalid_json_or_size',400);}
      // Client-supplied role/status are never trusted.
      if(Object.keys(data).some(k=>!['article_id','author_name','body'].includes(k)))return error('unexpected_field',400);
      const c=commentData(data);
      if(!c)return error('invalid_comment',400);
      if(!await articleExists(env,c.article_id))return error('article_not_found',404);
      const hash=await dailyHash(request,env);
      if(!hash)return error('source_unavailable',503);
      // The INSERT checks quotas atomically. No client can auto-approve.
      await db.prepare("UPDATE comments SET ip_hash=NULL WHERE ip_hash IS NOT NULL AND created_at<date('now')").run();
      const result=await db.prepare(`INSERT INTO comments(article_id,author_name,body,status,is_admin,ip_hash)
        SELECT ?,?,?,'pending',0,?
        WHERE (SELECT COUNT(*) FROM comments WHERE ip_hash=?)<10
          AND (SELECT COUNT(*) FROM comments WHERE is_admin=0 AND created_at>=date('now'))<200
          AND (SELECT COUNT(*) FROM comments WHERE status='pending')<300`)
        .bind(c.article_id,c.author_name,c.body,hash,hash).run();
      if(result.meta.changes!==1)return error('submission_limit',429,{'Retry-After':'3600'});
      return json({status:'pending',id:result.meta.last_row_id},202);
    }
    if(path===PREFIX+'/admin/comments'&&request.method==='GET'){
      const status=url.searchParams.get('status')||'pending';
      if(role==='moderator'&&status!=='pending')return error('forbidden',403);
      if(!['pending','approved','rejected'].includes(status))return error('invalid_status',400);
      const rows=await db.prepare('SELECT '+ADMIN_FIELDS+' FROM comments WHERE status=? ORDER BY id DESC LIMIT 100').bind(status).all();
      return json({comments:rows.results});
    }
    if(path===PREFIX+'/admin/moderate'&&request.method==='POST'){
      let data;try{data=await boundedJSON(request);}catch{return error('invalid_json_or_size',400);}
      if(!validId(data.id)||!['approve','reject','delete'].includes(data.action))return error('invalid_action',400);
      if(role==='moderator'&&data.action==='delete')return error('forbidden',403);
      const result=data.action==='delete'?await db.prepare('DELETE FROM comments WHERE id=?').bind(data.id).run():
        await db.prepare("UPDATE comments SET status=?,moderated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'")
          .bind(data.action==='approve'?'approved':'rejected',data.id).run();
      if(result.meta.changes!==1)return error('not_found_or_already_moderated',409);
      return json({status:'ok'});
    }
    if(path===PREFIX+'/admin/publish'&&request.method==='POST'){
      let data;try{data=await boundedJSON(request);}catch{return error('invalid_json_or_size',400);}
      const c=commentData(data,true);
      if(!c)return error('invalid_comment',400);
      if(role==='moderator'&&c.author_name!=='ChatGPT')return error('forbidden',403);
      if(!await articleExists(env,c.article_id))return error('article_not_found',404);
      const result=await db.prepare("INSERT INTO comments(article_id,author_name,body,status,is_admin,moderated_at) VALUES (?,?,?,'approved',1,CURRENT_TIMESTAMP)").bind(c.article_id,c.author_name,c.body).run();
      return json({status:'approved',id:result.meta.last_row_id},201);
    }
    return error('not_found_or_method_not_allowed',404);
  }catch{return error('temporarily_unavailable',503);}
}
