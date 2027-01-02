(() => {
  'use strict';
  const root=document.getElementById('fnn-comments');
  if(!root)return;
  const article=root.dataset.article;
  const form=root.querySelector('form'),list=root.querySelector('[data-list]'),state=root.querySelector('[data-state]'),more=root.querySelector('[data-more]'),send=form.querySelector('button');
  let cursor=null;
  const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a;};
  const messages={submission_limit:'Limita de comentarii a fost atinsă. Încearcă mai târziu.',invalid_comment:'Verifică numele și lungimea comentariului.',article_not_found:'Articolul nu a fost găsit.'};
  async function load(append=false){
    more.disabled=true;
    try{
      const res=await fetch('/comments-api/comments?article_id='+encodeURIComponent(article)+(append&&cursor?'&before_id='+cursor:''),{cache:'no-store'});
      if(!res.ok)throw Error('unavailable');
      const data=await res.json(); if(!append)list.replaceChildren();
      for(const row of data.comments){
        const item=el('div',undefined,'fnn-comment');
        item.append(el('span',row.author_name,'fnn-comment-author'),el('span',row.is_admin?'Redacția FNN':'Nume declarat','fnn-comment-badge'));
        const date=new Date(row.created_at.replace(' ','T')+'Z');
        item.append(el('div',Number.isNaN(date.getTime())?'':date.toLocaleString('ro-RO'),'fnn-note'),el('p',row.body));
        list.append(item);
      }
      if(!append&&!data.comments.length)list.append(el('p','Încă nu există comentarii aprobate. Poți fi primul!','fnn-note'));
      cursor=data.next_before_id;more.hidden=!cursor;form.hidden=false;
    }catch{if(!append){list.textContent='Comentariile sunt momentan indisponibile.';form.hidden=true;}else state.textContent='Nu am putut încărca mai multe comentarii.';}
    finally{more.disabled=false;}
  }
  more.addEventListener('click',()=>load(true));
  form.addEventListener('submit',async e=>{
    e.preventDefault();send.disabled=true;state.textContent='Se trimite pentru moderare…';
    try{
      const res=await fetch('/comments-api/comments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({article_id:article,author_name:form.elements.author_name.value,body:form.elements.body.value})});
      const data=await res.json();
      if(!res.ok)throw Error(messages[data.error]||'Trimiterea nu a reușit. Încearcă mai târziu.');
      form.reset();state.textContent='Mulțumim! Comentariul a fost primit și va apărea numai după aprobare.';
    }catch(e){state.textContent=e.message||'Trimiterea nu a reușit.';}
    finally{send.disabled=false;}
  });
  load();
})();
