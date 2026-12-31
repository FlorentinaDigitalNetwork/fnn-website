window.PFA_ASPECT = {
  "logo": "assets/identitate-logo-Logo PFA 2026.png",
  "logo_iarna": "assets/identitate-logo_iarna-Logo PFA iarna 2026.png",
  "favicon": "",
  "decor": true,
  "aniversare": true
};

/* Decor sezonier PFA — 1 decembrie–15 ianuarie, ora României. */
(function () {
  "use strict";
  function init() {
    if (document.getElementById("pfa-winter-style")) return;
    const style = document.createElement("style");
    style.id = "pfa-winter-style";
    style.textContent = `
      body.pfa-winter .hero {background:radial-gradient(circle at 80% 30%,#fff 0,#eaf3f8 55%,#f2e8d8 100%);}
      body.pfa-winter {background-image:linear-gradient(180deg,rgba(218,235,247,.58),rgba(255,250,242,.38)) !important;background-attachment:fixed;}
      #pfa-snow-layer {position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:9000;}
      .pfa-snowflake {position:absolute;top:-2em;color:#f5fbff;text-shadow:0 0 2px #315d80,0 1px 3px #315d80;-webkit-text-stroke:0.65px #527b9c;font-weight:600;user-select:none;animation:pfa-snowfall linear infinite;}
      @keyframes pfa-snowfall {from{transform:translate3d(0,-5vh,0) rotate(0)}to{transform:translate3d(var(--drift),115vh,0) rotate(180deg)}}
      #pfa-snow-toggle {position:fixed;left:12px;bottom:12px;z-index:9001;border:1px solid #b8cbd8;border-radius:24px;background:#fffaf2;color:#533b2e;padding:9px 13px;font:600 13px Arial,sans-serif;cursor:pointer;box-shadow:0 2px 8px #0002;}
      @media(prefers-reduced-motion:reduce){.pfa-snowflake{display:none!important;animation:none!important}}
    `;
    document.head.appendChild(style);
    const fmt = new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Bucharest",month:"2-digit",day:"2-digit"});
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let layer=null, button=null, active=false, enabled=true;
    try { enabled=localStorage.getItem("pfa-snow-disabled")!=="1"; } catch(e) {}
    function isWinter() {
      const parts=fmt.formatToParts(new Date());
      const n=t=>Number(parts.find(p=>p.type===t).value);
      return n("month")===12 || (n("month")===1 && n("day")<=15);
    }
    function clearSnow(){if(layer){layer.remove();layer=null;}}
    function render(){
      clearSnow();
      if(!active || !enabled || reduce.matches || document.hidden)return;
      layer=document.createElement("div");layer.id="pfa-snow-layer";layer.setAttribute("aria-hidden","true");
      const count=Math.min(30,Math.max(10,Math.floor(window.innerWidth/45)));
      for(let i=0;i<count;i++){
        const f=document.createElement("span");f.className="pfa-snowflake";f.textContent=i%4===0?"•":"❄";
        f.style.left=(Math.random()*100)+"%";f.style.fontSize=(13+Math.random()*13)+"px";
        f.style.opacity=String(.78+Math.random()*.22);f.style.animationDuration=(12+Math.random()*16)+"s";
        f.style.animationDelay=(-Math.random()*28)+"s";f.style.setProperty("--drift",(Math.random()*80-40)+"px");
        layer.appendChild(f);
      }
      document.body.appendChild(layer);
    }
    function update(){
      const season=isWinter(), appearance=window.PFA_ASPECT||{};
      const logo=document.querySelector('.main-logo');
      const standard=appearance.logo||'assets/logo-pfa-2026.png';
      const target=season&&appearance.logo_iarna?appearance.logo_iarna:standard;
      if(logo&&logo.getAttribute('src')!==target){logo.onerror=()=>{logo.onerror=null;logo.src=standard;};logo.src=target;}
      if(appearance.favicon){let icon=document.querySelector('link[rel="icon"]');if(!icon){icon=document.createElement('link');icon.rel='icon';document.head.appendChild(icon);}if(icon.getAttribute('href')!==appearance.favicon)icon.href=appearance.favicon;}
      active=season&&appearance.decor!==false;document.body.classList.toggle("pfa-winter",active);
      if(!active || reduce.matches){clearSnow();if(button){button.remove();button=null;}return;}
      if(!button){
        button=document.createElement("button");button.id="pfa-snow-toggle";button.type="button";
        button.addEventListener("click",()=>{enabled=!enabled;try{localStorage.setItem("pfa-snow-disabled",enabled?"0":"1");}catch(e){}update();});
        document.body.appendChild(button);
      }
      button.textContent=enabled?"❄ Oprește ninsoarea":"❄ Pornește ninsoarea";
      if(!enabled || document.hidden)clearSnow();else if(!layer)render();
    }
    update();setInterval(update,60000);
    document.addEventListener("visibilitychange",update);
    if(reduce.addEventListener)reduce.addEventListener("change",update);else if(reduce.addListener)reduce.addListener(update);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();


(function(){
'use strict';
function init(){
 if(document.getElementById('pfa-anniversary-style'))return;
 const style=document.createElement('style');style.id='pfa-anniversary-style';style.textContent=`
 #pfa-anniversary{box-sizing:border-box;max-width:1100px;margin:18px auto;padding:24px 16px;text-align:center;border:2px solid #c59a46;border-radius:20px;background:linear-gradient(125deg,#fff8e6,#fff,#f8e6b9);color:#553b22;box-shadow:0 6px 24px #a77a3333;font-family:inherit;position:relative}
 #pfa-anniversary strong{display:block;font-size:clamp(26px,5vw,48px);color:#8b521c;margin:8px 0}
 #pfa-anniversary button{background:#fff;border:1px solid #a77a33;border-radius:20px;padding:8px 14px;color:#553b22;cursor:pointer;font:inherit}
 #pfa-anniversary-layer{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:8999}
 .pfa-balloon{position:absolute;bottom:-100px;width:42px;height:53px;border-radius:50% 50% 46% 46%;background:var(--c);box-shadow:inset 8px 5px 12px #ffffff66;animation:pfa-rise linear infinite}
 .pfa-balloon:after{content:'';position:absolute;top:100%;left:50%;height:34px;border-left:1px solid #777}
 .pfa-confetti{position:absolute;top:-20px;width:7px;height:12px;background:var(--c);animation:pfa-fall linear infinite}
 @keyframes pfa-rise{to{transform:translate(var(--drift),calc(-100vh - 180px)) rotate(18deg)}}
 @keyframes pfa-fall{to{transform:translate(var(--drift),110vh) rotate(540deg)}}
 @media(prefers-reduced-motion:reduce){#pfa-anniversary-layer{display:none!important}}
 `;document.head.appendChild(style);
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bucharest',year:'numeric',month:'numeric',day:'numeric'});
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let banner=null,layer=null,button=null,enabled=true;
 try{enabled=localStorage.getItem('pfa-anniversary-motion')!=='off'}catch(e){}
 function clear(){if(layer){layer.remove();layer=null}}
 function update(){
 const parts=fmt.formatToParts(new Date());const n=k=>Number(parts.find(p=>p.type===k).value);const years=n('year')-2018;
 const active=n('month')===12&&n('day')===20&&years>0&&(window.PFA_ASPECT||{}).aniversare!==false;
 if(!active){clear();if(banner){banner.remove();banner=null}return}
 if(!banner){banner=document.createElement('aside');banner.id='pfa-anniversary';banner.setAttribute('aria-label','Aniversare profesională');
 const top=document.createElement('div');top.textContent='✦ 20 decembrie • Aniversare profesională ✦';banner.appendChild(top);
 const heading=document.createElement('strong');heading.textContent='Astăzi împlinesc '+years+(years===1?' an':(years%100>=20||years%100===0?' de ani':' ani'))+' de când am devenit tehnician maseur!';banner.appendChild(heading);
 const p=document.createElement('p');p.textContent='Din 20 decembrie 2018. Vă mulțumesc pentru încredere și pentru că faceți parte din povestea mea profesională!';banner.appendChild(p);
 button=document.createElement('button');button.type='button';button.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('pfa-anniversary-motion',enabled?'on':'off')}catch(e){}update()});banner.appendChild(button);
 const main=document.querySelector('main');if(main)main.prepend(banner);else{const header=document.querySelector('header');if(header)header.after(banner);else document.body.prepend(banner)}}
 button.hidden=motion.matches;button.textContent=enabled?'Oprește animațiile aniversare':'Pornește animațiile aniversare';
 if(!enabled||motion.matches||document.hidden){clear();return}if(layer)return;
 layer=document.createElement('div');layer.id='pfa-anniversary-layer';layer.setAttribute('aria-hidden','true');const colors=['#d4a84e','#b74455','#40866d','#648fc5','#e8a4b9'];
 for(let i=0;i<36;i++){const el=document.createElement('span');el.className=i<10?'pfa-balloon':'pfa-confetti';el.style.left=(Math.random()*96)+'%';el.style.setProperty('--c',colors[i%colors.length]);el.style.setProperty('--drift',(Math.random()*100-50)+'px');el.style.animationDuration=(i<10?12+Math.random()*10:6+Math.random()*8)+'s';el.style.animationDelay=(-Math.random()*12)+'s';layer.appendChild(el)}document.body.appendChild(layer);
 }
 update();setInterval(update,60000);document.addEventListener('visibilitychange',update);if(motion.addEventListener)motion.addEventListener('change',update);else if(motion.addListener)motion.addListener(update);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();


/* Urări de sărbători — ora României. Paștele este cel catolic. */
(function(){
'use strict';
function easter(y){
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
 const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
 const n=h+l-7*m+114;return Date.UTC(y,Math.floor(n/31)-1,n%31+1);
}
function holiday(){
 const test={'#test-craciun':'craciun','#test-anul-nou':'nou','#test-paste':'paste'}[location.hash];
 if(test)return test;
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Bucharest',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date());
 const n=k=>Number(parts.find(p=>p.type===k).value),y=n('year'),m=n('month'),d=n('day');
 if(m===12&&(d===25||d===26))return 'craciun';
 if(m===1&&(d===1||d===2))return 'nou';
 const diff=(Date.UTC(y,m-1,d)-easter(y))/86400000;
 return diff===0||diff===1?'paste':null;
}
function init(){
 const key=holiday();if(!key||document.getElementById('pfa-holiday'))return;
 const info={craciun:['🎄','Crăciun fericit!'],nou:['🎆','An Nou fericit!'],paste:['🐣','Paște fericit!']}[key];
 const box=document.createElement('dialog');box.id='pfa-holiday';box.setAttribute('aria-labelledby','pfa-holiday-title');
 box.style.cssText='box-sizing:border-box;width:min(440px,90vw);padding:28px 22px;text-align:center;border:2px solid #c59a46;border-radius:20px;background:#fffaf2;color:#533b2e;box-shadow:0 10px 40px #0005';
 function add(tag,text,css){const el=document.createElement(tag);el.textContent=text;el.style.cssText=css;box.appendChild(el);return el}
 add('div',info[0],'font-size:52px');
 add('h2',info[1],'margin:10px 0;font-size:30px;color:#8b521c').id='pfa-holiday-title';
 add('p','Nica Florentina Gabriela PFA vă urează sărbători fericite!','margin:0 0 20px;font-size:18px;line-height:1.5');
 const btn=add('button','Închide','padding:10px 26px;border:1px solid #a77a33;border-radius:22px;background:#fff;color:#533b2e;font:inherit;cursor:pointer');
 btn.type='button';btn.addEventListener('click',()=>box.remove());
 document.body.appendChild(box);
 if(box.showModal)box.showModal();else box.setAttribute('open','');
 box.addEventListener('close',()=>box.remove());
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();



(function(){
 function restore(){
  document.querySelectorAll('[data-pfa-contact]').forEach(el=>{
   try {
    const v=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(el.dataset.pfaContact),c=>c.charCodeAt(0))));
    if(v.href && !/^(tel:|mailto:|https:\/\/wa\.me\/)/i.test(v.href))return;
    el.textContent=v.text;
    if(v.href)el.setAttribute('href',v.href);
    el.removeAttribute('data-pfa-contact');
   }catch(e){}
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restore,{once:true});else restore();
})();
