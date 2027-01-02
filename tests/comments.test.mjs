import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleComments } from '../worker/comments.js';
import { injectComments } from '../scripts/comments-build.mjs';
import worker from '../worker/contact.js';
const origin='https://fnn.gnica430.workers.dev',id='fnn-20270102-050521-24435f';
const token='only-local-test-secret-not-for-production-12345';
function setup(){
  const raw=new DatabaseSync(':memory:');
  raw.exec(`CREATE TABLE comments(id INTEGER PRIMARY KEY AUTOINCREMENT,article_id TEXT NOT NULL,article_title TEXT NOT NULL DEFAULT '',author_name TEXT NOT NULL,body TEXT NOT NULL,status TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),is_admin INTEGER DEFAULT 0 CHECK(is_admin IN(0,1)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,moderated_at TEXT,ip_hash TEXT);`);
  raw.exec(readFileSync(new URL('../worker/comments-schema.sql',import.meta.url),'utf8'));
  const env={FNN_COMMENTS_DB:{prepare(sql){
    const statement=raw.prepare(sql);
    return {bind(...args){return {async all(){return {results:statement.all(...args)};},async run(){const r=statement.run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}};}};},async run(){const r=statement.run();return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}};}};
  }},FNN_COMMENTS_ADMIN_TOKEN:token,ASSETS:{async fetch(req){return new Response(null,{status:new URL(req.url).pathname==='/Articole/'+id?200:404,headers:{'Content-Type':'text/html'}});}}};
  const call=async(path,{body,auth=false,ip='192.0.2.1',headers={},method}={})=>{
    const r=await handleComments(new Request(origin+'/comments-api'+path,{method:method??(body?'POST':'GET'),headers:{'CF-Connecting-IP':ip,...(body?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+token}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})}),env);
    return {status:r.status,data:await r.json()};
  };
  return {raw,env,call};
}
test('public comment is anonymous and pending; only editor can approve',async()=>{
  const {call,raw}=setup();const submitted=await call('/comments',{body:{article_id:id,body:'Salut! <script>alert(1)</script>'}});
  assert.equal(submitted.status,202);
  assert.deepEqual((await call('/comments?article_id='+id)).data.comments,[]);
  assert.equal((await call('/admin/comments')).status,401);
  assert.equal((await call('/admin/moderate',{body:{id:submitted.data.id,action:'approve'}})).status,401);
  const pending=(await call('/admin/comments',{auth:true})).data.comments;
  assert.equal(pending[0].author_name,'Anonim');assert.equal(pending[0].is_admin,0);
  assert(!('ip_hash' in pending[0]));
  const dbrow=raw.prepare('SELECT ip_hash FROM comments').get();assert.match(dbrow.ip_hash,/^[a-f0-9]{64}$/);assert(!dbrow.ip_hash.includes('192.0.2.1'));
  assert.equal((await call('/admin/moderate',{auth:true,body:{id:submitted.data.id,action:'approve'}})).status,200);
  const published=(await call('/comments?article_id='+id)).data.comments[0];assert.equal(published.body,'Salut! <script>alert(1)</script>');assert.equal(published.is_admin,0);assert(!('ip_hash' in published));
  assert.equal((await call('/admin/moderate',{auth:true,body:{id:submitted.data.id,action:'reject'}})).status,409);
});
test('reject, delete, editorial publishing, forged role and invalid article',async()=>{
  const {call}=setup();
  assert.equal((await call('/comments',{body:{article_id:id,body:'Fake',is_admin:1,status:'approved'}})).status,400);
  assert.equal((await call('/comments',{body:{article_id:'fnn-20270102-000000-aaaaaa',body:'fake'}})).status,404);
  assert.equal((await call('/comments',{body:{article_id:id,body:'a'.repeat(1501)}})).status,400);
  const c=(await call('/comments',{body:{article_id:id,author_name:'ChatGPT',body:'Unverified'}})).data;
  assert.equal((await call('/admin/moderate',{auth:true,body:{id:c.id,action:'reject'}})).status,200);
  assert.deepEqual((await call('/comments?article_id='+id)).data.comments,[]);
  assert.equal((await call('/admin/publish',{body:{article_id:id,author_name:'ChatGPT',body:'direct'}})).status,401);
  const direct=await call('/admin/publish',{auth:true,body:{article_id:id,author_name:'ChatGPT',body:'direct'}});
  assert.equal(direct.status,201);assert.equal((await call('/comments?article_id='+id)).data.comments[0].is_admin,1);
  assert.equal((await call('/admin/moderate',{auth:true,body:{id:direct.data.id,action:'delete'}})).status,200);
  assert.deepEqual((await call('/comments?article_id='+id)).data.comments,[]);
});
test('limits, cross-origin rejection and offline configuration',async()=>{
  const {call,env}=setup();for(let i=0;i<10;i++)assert.equal((await call('/comments',{body:{article_id:id,body:'message '+i}})).status,202);
  assert.equal((await call('/comments',{body:{article_id:id,body:'11'}})).status,429);
  assert.equal((await call('/comments',{body:{article_id:id,body:'new'},ip:'192.0.2.2'})).status,202);
  assert.equal((await call('/comments',{body:{article_id:id,body:'cross'},headers:{Origin:'https://example.com'}})).status,403);
  delete env.FNN_COMMENTS_ADMIN_TOKEN;
  assert.equal((await call('/comments?article_id='+id)).status,503);
  assert.equal((await call('')).status,200);
});
test('injection changes only generated article copy, exact article id',()=>{
  const source='<html><head><title>Test</title></head><body><main><article>Text untouched</article></main><footer>Footer</footer></body></html>';
  const updated=injectComments(source,id);assert(updated.includes('data-article="'+id+'"'));assert(updated.includes('<article>Text untouched</article>'));assert(updated.includes('<footer>Footer</footer>'));
  assert.throws(()=>injectComments(updated,id));assert.throws(()=>injectComments(source,'../evil'));
});
test('contact endpoint unchanged and other assets delegated',async()=>{
  const {env}=setup();assert.equal((await worker.fetch(new Request(origin+'/contact-email'),env)).status,405);
  assert.equal((await worker.fetch(new Request(origin+'/Articole/'+id),env)).status,200);
  assert.equal((await worker.fetch(new Request(origin+'/comments-api'),env)).status,200);
});

test('independent moderator can review pending and publish as ChatGPT, not delete or impersonate owner',async()=>{
  const {call,env}=setup();
  const delegated='ab'.repeat(32);
  env.FNN_COMMENTS_MODERATOR_TOKEN=delegated;
  const auth={Authorization:'Bearer '+delegated};
  const item=(await call('/comments',{body:{article_id:id,body:'pending'}})).data;
  assert.equal((await call('/admin/comments',{headers:auth})).status,200);
  assert.equal((await call('/admin/comments?status=approved',{headers:auth})).status,403);
  assert.equal((await call('/admin/moderate',{headers:auth,body:{id:item.id,action:'delete'}})).status,403);
  assert.equal((await call('/admin/moderate',{headers:auth,body:{id:item.id,action:'approve'}})).status,200);
  const item2=(await call('/comments',{body:{article_id:id,body:'another'}})).data;
  assert.equal((await call('/admin/moderate',{headers:auth,body:{id:item2.id,action:'reject'}})).status,200);
  assert.equal((await call('/admin/publish',{headers:auth,body:{article_id:id,author_name:'Florentina',body:'forged'}})).status,403);
  assert.equal((await call('/admin/publish',{headers:auth,body:{article_id:id,author_name:'ChatGPT',body:'editorial'}})).status,201);
  delete env.FNN_COMMENTS_MODERATOR_TOKEN;
  assert.equal((await call('/admin/comments',{headers:auth})).status,401);
  assert.equal((await call('/admin/comments',{auth:true})).status,200);
  assert.equal((await call('/comments?article_id='+id)).status,200);
});
