(()=>{
 const tabs=document.querySelector('#tarife .tabs'), buttons=[...tabs.querySelectorAll('.tab')];
 const fmt=new Intl.DateTimeFormat('en',{timeZone:'Europe/Bucharest',year:'numeric'});
 const panels=['2026','2027'].map(y=>document.getElementById('price'+y));
 const headings=['2026','2027'].map(y=>document.getElementById('priceHeading'+y));
 let selected=0, previous=null;
 function refresh(){
   const year=Number(fmt.format(new Date())), current=year>=2027;
   if(previous!==current){selected=current?1:0;previous=current;}
   tabs.hidden=current; tabs.style.display=current?'none':'';
   buttons.forEach((b,i)=>{b.classList.toggle('active',i===selected);b.setAttribute('aria-pressed',String(i===selected));panels[i].hidden=i!==selected;panels[i].classList.toggle('hidden',i!==selected);headings[i].hidden=!(current&&i===1);});
   document.getElementById('year').textContent=String(year);
 }
 buttons.forEach((b,i)=>b.addEventListener('click',()=>{if(Number(fmt.format(new Date()))<2027)selected=i;refresh();}));
 refresh();setInterval(refresh,1000);document.addEventListener('visibilitychange',refresh);
 const menu=document.getElementById('menuBtn'),nav=document.getElementById('nav');
 menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',String(nav.classList.toggle('open'))));
 nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
 document.body.classList.add('js-ready');
})();
