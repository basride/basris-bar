/* Local display choices never modify the published business profile. */
(()=>{
 'use strict';
 const root=document.documentElement,q=s=>document.querySelector(s);
 const menu=!!q('.vitrin'),screen=menu?'menu':q('.staff-portal')?'staff':'admin';
 const key='mv35:'+screen+':';
 const read=k=>{try{return BB.local.getItem(key+k)}catch{return null}};
 function save(k,v){try{BB.local.setItem(key+k,v)}catch{}}
 const tr=(s,en)=>root.lang==='tr'?s:window.EKDIL?.[en]??en;
 const button=(name,parent)=>{
  const b=document.createElement('button');b.type='button';b.className=name;parent.append(b);return b
 };
 root.dataset.surface=screen;
 const toggles=[];
 let dark=read('dark')===null?!menu:read('dark')==='1';
 const moon='<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>';
 const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>';
 function paint(){
  root.dataset.appearance=dark?'dark':'light';
  for(const b of toggles){
   b.title=dark?tr('Açık görünüme geç','Use light mode'):tr('Koyu görünüme geç','Use dark mode');
   b.setAttribute('aria-label',b.title);
   b.innerHTML='<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'+(dark?sun:moon)+'</svg>'+
    (menu?'<span>'+tr(dark?'Açık tema':'Koyu tema',dark?'Light mode':'Dark mode')+'</span>':'')
  }
 }
 function toggle(parent){
  const b=button('mv-light',parent);toggles.push(b);
  b.onclick=()=>{dark=!dark;save('dark',dark?'1':'0');paint()}
 }
 if(!menu){
  const brand=q('.sidebar .brand'),row=document.createElement('div');
  row.className='mv-business';brand.before(row);row.append(brand);toggle(row);toggle(q('.login-card'));paint();
  const color=q('#identity input[name=accent]');
  if(!color)return;
  const palette=document.createElement('div');palette.className='mv-swatches';
  palette.setAttribute('role','group');palette.setAttribute('aria-label','Hazır vurgu renkleri');
  color.closest('label').after(palette);
  for(const [label,hex] of [['Bal','#f4b63f'],['Adaçayı','#bce69d'],['Buz','#9bdcff'],['Şeftali','#ffc590'],['Mercan','#ff8066'],['Lavanta','#c5adff'],['Petrol','#116259'],['Gece','#172846']]){
   const b=button('mv-swatch',palette);b.style.setProperty('--chip',hex);
   b.title=label+' · '+hex.toUpperCase();b.setAttribute('aria-label',b.title);
   b.onclick=()=>{color.value=hex;color.dispatchEvent(new Event('input',{bubbles:true}))}
  }
  const output=q('#brand-code');
  function sync(){for(const b of palette.children)b.setAttribute('aria-pressed',String(b.style.getPropertyValue('--chip')===color.value))}
  new MutationObserver(sync).observe(output,{childList:true});sync();
  const preview=q('.brand-preview'),sw=button('mv-preview',preview);
  sw.textContent='Koyu önizleme';sw.setAttribute('aria-pressed','false');
  sw.onclick=()=>{const isDark=preview.classList.toggle('mv-night');sw.setAttribute('aria-pressed',String(isDark));sw.textContent=isDark?'Açık önizleme':'Koyu önizleme'};
  return
 }
 const tools=document.createElement('div');tools.className='mv-tools';
 q('#menu .sg').prepend(tools);toggle(tools);
 const layout=button('mv-layout',tools);
 let compact=read('compact')==='1';
 function update(){
  paint();root.classList.toggle('mv-compact',compact);
  layout.textContent=tr(compact?'Büyük kartlar':'Kompakt liste',compact?'Large cards':'Compact list');
  layout.setAttribute('aria-label',layout.textContent);
  q('#mv-label').textContent=tr('Sepeti gör','View cart')
 }
 layout.onclick=()=>{compact=!compact;save('compact',compact?'1':'0');update()};
 const dock=button('mv-dock',document.body);
 dock.hidden=true;dock.innerHTML='<b></b><span id="mv-label"></span><strong></strong><span aria-hidden="true">→</span>';
 dock.onclick=()=>q('#sepetac').click();
 // Reuse the displayed, discounted total and the existing cart action.
 const count=q('#say'),total=q('#top'),visible=new Set();
 function syncDock(){
  dock.hidden=!visible.size||Number(count.textContent)<=0||!total.textContent||!!q('dialog[open]')||!!q('input:focus,textarea:focus,select:focus');
  if(!dock.hidden){
   dock.querySelector('b').textContent=count.textContent;
   dock.querySelector('strong').textContent=total.textContent
  }
 }
 update();
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['lang']});
 const changes=new MutationObserver(syncDock);
 for(const el of [count,total])changes.observe(el,{childList:true,subtree:true,characterData:true});
 document.querySelectorAll('dialog').forEach(d=>changes.observe(d,{attributes:true,attributeFilter:['open']}));
 document.addEventListener('focusin',syncDock);document.addEventListener('focusout',()=>queueMicrotask(syncDock));
 if('IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{
   for(const e of entries){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}
   syncDock()
  },{rootMargin:'-90px 0px -110px'});
  document.querySelectorAll('#menu,#atistirmalik').forEach(s=>io.observe(s))
 }
})();
