(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const login=$('login'),panel=$('panel'),status=$('status'),queue=$('queue'),publish=$('publish'),filter=$('filter');
  let secret='',busy=false;
  const msg=t=>{status.textContent=t;};
  function logout(){secret='';queue.replaceChildren();publish.reset();panel.hidden=true;login.hidden=false;$('token').value='';}
  async function api(path,body){
    const res=await fetch('/comments-api/admin/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+secret,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});
    if(res.status===401){logout();throw Error('Cheia este incorectă sau sesiunea a expirat.');}
    const data=await res.json();if(!res.ok)throw Error('Operația a eșuat: '+(data.error||res.status));return data;
  }
  const element=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;};
  async function refresh(){
    if(!secret)return;
    const data=await api('comments?status='+filter.value);queue.replaceChildren();
    if(!data.comments.length)queue.append(element('p','Nu există comentarii în această categorie.'));
    for(const c of data.comments){
      const card=element('div',undefined,'fnn-comment');
      card.append(element('strong',c.author_name+(c.is_admin?' — Redacția FNN':' — nume declarat')),element('p',c.body));
      const link=element('a','Deschide articolul');link.href='/Articole/'+encodeURIComponent(c.article_id);link.target='_blank';link.rel='noopener noreferrer';
      card.append(link,element('p','ID #'+c.id+' · '+c.created_at+' UTC · '+c.status,'fnn-note'));
      const actions=c.status==='pending'?[['approve','Aprobă'],['reject','Respinge'],['delete','Șterge']]:[['delete','Șterge']];
      for(const [action,label]of actions){
        const b=element('button',label,action==='delete'?'fnn-danger':'');b.type='button';
        b.addEventListener('click',()=>perform(async()=>{
          if(action==='delete'&&!window.confirm('Ștergi definitiv acest comentariu?'))return;
          await api('moderate',{id:c.id,action});msg('Operația a reușit.');await refresh();
        }));card.append(b);
      }
      queue.append(card);
    }
  }
  async function perform(fn){if(busy)return;busy=true;try{await fn();}catch(e){msg(e.message);}finally{busy=false;}}
  login.addEventListener('submit',e=>{e.preventDefault();perform(async()=>{
    secret=$('token').value;$('token').value='';
    try{await refresh();login.hidden=true;panel.hidden=false;msg('Sesiune deschisă.');}
    catch(e){logout();throw e;}
  });});
  $('logout').addEventListener('click',()=>{logout();msg('Sesiune închisă.');});
  $('refresh').addEventListener('click',()=>perform(refresh));filter.addEventListener('change',()=>perform(refresh));
  publish.addEventListener('submit',e=>{e.preventDefault();perform(async()=>{
    const article_id=publish.elements.article_id.value.trim(),author_name=publish.elements.author_name.value,body=publish.elements.body.value;
    if(!window.confirm('Publici imediat în numele '+author_name+'?'))return;
    await api('publish',{article_id,author_name,body});publish.reset();msg('Comentariul redacției a fost publicat.');await refresh();
  });});
})();
