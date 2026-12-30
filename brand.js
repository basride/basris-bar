/* Public business identity. Only the management form can publish edits. */
(()=>{
 'use strict';
 const B=window.BB,site=window.SITE,menu=!!document.querySelector('.vitrin'),q=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
 const cache='bb-profile-v27:'+new URL('.',location.href).pathname;
 const themes={
  original:['Orijinal','#141124','#ffffff','#f4b63f'],
  forest:['Orman','#103930','#f4f8f2','#bce69d'],
  navy:['Lacivert','#142a49','#f3f6fb','#9bdcff'],
  coffee:['Kahve','#422b22','#fff8ef','#ffc590']
 };
 const defaults={name:'Basri’s Bar',logo:'',theme:'original',accent:'#f4b63f',phone:'',instagram:'',facebook:'',tiktok:'',
  address:site?.adres||'',whatsapp:site?.whatsapp||'',slogan:site?.slogan||'',notice:site?.vergi||'',
  storyTitle:site?.hikaye?.[0]||'',storyText:site?.hikaye?.[1]||'',menuTitle:'Menü',snackTitle:'Atıştırmalıklar',
  showIntro:true,showStory:true,showSuggestions:true,showEvents:true,showMaterials:true,showDemo:true,showWifi:true,showFaq:true};
 let record=null,connected=false,serial=0;
 const title=document.title;
 function ink(color){
  const [r,g,b]=color.slice(1).match(/../g).map(h=>parseInt(h,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return r*.2126+g*.7152+b*.0722>.179?'#000000':'#ffffff';
 }
 function safe(doc){
  if(!doc||!Object.hasOwn(doc,'profile'))return false;
  const p=doc.profile;
  return p===null?doc.revision===null:typeof doc.revision==='string'&&Object.keys(defaults).every(k=>typeof p[k]===typeof defaults[k])&&Object.hasOwn(themes,p.theme)&&/^#[0-9a-f]{6}$/i.test(p.accent)&&(!p.logo||!!B.photoURL(p.logo))&&['whatsapp','phone'].every(k=>/^(?:[1-9]\d{7,14})?$/.test(p[k]));
 }
 function logo(p){
  if(p.logo)return B.photoURL(p.logo);
  if(p.name===defaults.name)return 'img/logo-k.webp';
  const c=document.createElement('canvas');c.width=c.height=320;const g=c.getContext('2d');
  g.fillStyle=themes[p.theme][1];g.beginPath();g.arc(160,160,158,0,Math.PI*2);g.fill();
  g.fillStyle=g.strokeStyle=p.accent;g.lineWidth=5;g.beginPath();g.arc(160,160,139,0,Math.PI*2);g.stroke();
  g.fillStyle=ink(themes[p.theme][1]);g.textAlign='center';g.textBaseline='middle';g.font='bold 116px Georgia';
  g.fillText(p.name.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).slice(0,2).map(s=>Array.from(s)[0]).join('').toLocaleUpperCase('tr')||'•',160,167,230);
  return c.toDataURL();
 }
 function apply(p){
  if(!p)return;
  const root=document.documentElement,url=logo(p),[,dark,paper]=themes[p.theme],custom=p.name!==defaults.name;
  root.dataset.brand=p.theme;
  for(const [k,v] of Object.entries({'--brand-dark':dark,'--brand-paper':paper,'--brand-accent':p.accent,'--brand-ink':ink(p.accent)}))root.style.setProperty(k,v);
  const icon=q('link[rel="icon"]');if(icon){icon.removeAttribute('type');icon.href=url}
  const touch=q('link[rel="apple-touch-icon"]');if(touch)touch.href=url;
  if(q('meta[name="theme-color"]'))q('meta[name="theme-color"]').content=dark;
  if(custom)root.dataset.customName='true';else delete root.dataset.customName;
  document.title=title.replace(defaults.name,()=>p.name);
  all('.brand img,.login-logo,.login-identity img,.cart-brand img').forEach(img=>{img.src=url;img.alt=''});
  all('.brand span,.login-identity span,.cart-brand,[data-track-footer]').forEach(el=>{
   const node=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
   if(node)node.textContent=el.hasAttribute('data-track-footer')?p.name+' · Sipariş takibi':' '+p.name;
  });
  if(!menu)return;
  Object.assign(site,{marka:p.name,adres:p.address,slogan:p.slogan,vergi:p.notice,hikaye:[p.storyTitle,p.storyText],whatsapp:connected?p.whatsapp:''});
  if(custom||p.logo)site.logo=site.logoKucuk=url;
  if(custom){
   site.cephe=null;
   for(const u of site.urunler){
    if(u.rozet?.includes('Basri'))delete u.rozet;
    if(u.yorum?.[0].includes('Basri'))delete u.yorum;
    if(u.custom)u.dev=p.name.slice(0,14);
   }
  }
  if(!p.showIntro)site.acilis=null;
  else if(custom||p.slogan!==defaults.slogan){
   const words=p.name.split(/\s+/);site.acilis=[[words.shift(),words.join(' ')],p.slogan];
  }
  for(const [id,key] of Object.entries({etkinlik:'showEvents',hikaye:'showStory',oneri:'showSuggestions',icinde:'showMaterials'})){
   if(!p[key])all('#'+id+',a[href="#'+id+'"]').forEach(el=>el.classList.add('brand-off'));
  }
  if(!p.showDemo)q('#yer + p').classList.add('brand-off');
  if(!p.showWifi||custom){const w=q('.wifi-kutu');w.classList.add('brand-off');w.previousElementSibling.classList.add('brand-off')}
  if(!p.showFaq){q('.sr').parentElement.classList.add('brand-off');q('#bilgi').classList.add('brand-hours')}
  if(!site.whatsapp)root.classList.add('brand-no-wa');
  for(const [id,key] of [['menu','menuTitle'],['atistirmalik','snackTitle']]){
   q('#'+id+' h2').textContent=p[key];q('#site-nav a[href="#'+id+'"]').textContent=p[key];
  }
 }
 function footer(){
  if(!menu)return;
  const p=record?.profile;
  if(!p)return;
  const en=document.documentElement.lang!=='tr',box=q('#brand-contact');
  box.hidden=false;box.replaceChildren();
  const h=document.createElement('h3'),lead=document.createElement('p'),links=document.createElement('div');
  h.textContent=p.name;lead.textContent=p.slogan;box.append(h,lead,links);
  function link(label,href){
   const a=document.createElement('a');a.textContent=label;a.href=href;
   if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer'}links.append(a);
  }
  if(p.phone)link('+'+p.phone,'tel:+'+p.phone);
  if(p.whatsapp&&connected)link('WhatsApp','https://wa.me/'+p.whatsapp);
  if(p.address)link(en?'Directions':'Yol tarifi','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.address));
  for(const [k,label,base] of [['instagram','Instagram','https://www.instagram.com/'],['facebook','Facebook','https://www.facebook.com/'],['tiktok','TikTok','https://www.tiktok.com/@']]){
   if(p[k])link(label,base+encodeURIComponent(p[k]));
  }
  for(const el of all('.marka img,.buyuk img'))el.alt=p.name;
 }
 function remember(doc){
  record=doc;connected=true;
  try{window.BB.local.setItem(cache,JSON.stringify(doc))}catch{}
  apply(doc.profile);
 }
 async function load(){
  const seq=++serial;
  let doc;
  try{
   doc=await B.rest('rpc/bb_brand',{method:'POST',body:{},timeout:3500});
   if(!B.matches(doc)||!safe(doc)||(B.tenant&&!doc.profile))throw Error('BRAND_INVALID');
  }catch{
   if(seq!==serial)return;
   connected=false;
   if(B.tenant){B.block();return}
   try{const saved=JSON.parse(window.BB.local.getItem(cache));if(safe(saved))record=saved}catch{}
   if(menu){site.whatsapp='';document.documentElement.classList.add('brand-no-wa')}
   apply(record?.profile);return;
  }
  if(seq===serial)remember(doc);
 }
 window.BBBrand={get name(){return record?.profile?.name||defaults.name},get instagram(){return record?.profile?.instagram||''},
  get live(){return connected},get data(){return connected?record:null},get defaults(){return {...defaults}},themes,logo,ink,load,footer,
  publish(doc){if(!safe(doc)||!doc.profile)throw Error('BRAND_INVALID');serial++;remember(doc)}};
 if(!menu)BBBrand.ready=load().then(()=>{if(connected||!B.tenant)document.documentElement.style.visibility='visible'});
 if(B.tenant){
  let busy=false;
  const check=async()=>{
   if(busy||document.hidden||document.getElementById('bb-blocked'))return;
   busy=true;try{const doc=await B.rpc('bb_brand',{});if(!doc?.profile||!B.matches(doc))B.block()}catch{}finally{busy=false}
  };
  setInterval(check,60000);document.addEventListener('visibilitychange',check);
 }
})();
