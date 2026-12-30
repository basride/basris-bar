window.BB_CONFIG={"url":"https://patyfnlzohfciaiwsyts.supabase.co","key":"sb_publishable_5mY8NI5kofr9IQBZPxOHMA_epgnaoVQ"};
(() => {
 const {url,key}=window.BB_CONFIG;
 const B=window.BB={ready:false,settings:null,products:{},token:null,promo:null,promoClock:0,promoReady:false};
 const query=new URLSearchParams(location.search),slug=query.get('isletme');
 B.tenant=slug===null||slug==='basris-bar'?'':slug||'!';
 if(query.getAll('isletme').length>1||B.tenant&&!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(B.tenant))B.tenant='!';
 const storage=kind=>Object.fromEntries(['getItem','setItem','removeItem'].map(fn=>[fn,(key,...args)=>window[kind][fn]((B.tenant?'bb28:'+B.tenant+':':'')+key,...args)]));
 B.local=storage('localStorage');B.session=storage('sessionStorage');
 B.link=path=>{if(!B.tenant)return path;const u=new URL(path,location.href);u.searchParams.set('isletme',B.tenant);return u.href};
 B.matches=doc=>B.tenant?doc?.venue===B.tenant:!doc?.venue||doc.venue==='basris-bar';
 B.block=()=>{
  if(document.getElementById('bb-blocked'))return;
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  const card=document.createElement('main');card.id='bb-blocked';card.style.cssText='display:block;position:fixed;inset:0;z-index:2147483647;background:#14161e;color:#f4f3e9;padding:20vh 8vw;text-align:center;font:16px/1.6 system-ui;overflow:auto';
  card.innerHTML='<h1 style="font:700 28px system-ui">İşletmeye ulaşılamıyor</h1><p>Bağlantı geçersiz, erişim durdurulmuş veya internet bağlantısı kesilmiş olabilir.</p><button style="margin:20px;padding:14px 24px;border:none;border-radius:12px;background:#f4bd69;color:#17171e;cursor:pointer">Tekrar dene</button>';
  card.querySelector('button').onclick=()=>location.reload();
  document.body.append(card);document.title='İşletmeye ulaşılamıyor';
  for(const child of document.body.children)if(child!==card)child.inert=true;
  document.documentElement.style.visibility='visible';
 };
 if(B.tenant){
  document.querySelector('link[rel=manifest]')?.remove();
  for(const link of document.querySelectorAll('a[href]'))if(['./','personel.html','yonetim.html'].includes(link.getAttribute('href')))link.href=B.link(link.getAttribute('href'));
  const help=document.getElementById('staff-account-help');
  if(help)help.textContent='Personel için doğrulanmış giriş hesabını platform yöneticisinden isteyin. Ardından ilgili e-postayı burada tanımlayın.';
 }
 B.request=async(path,{method='GET',body,auth,timeout=12000,prefer}={})=>{
  if(B.tenant==='!')throw Error('INVALID_SITE');const h={apikey:key,'Content-Type':'application/json'};if(B.tenant&&path.startsWith('/rest/'))h['x-client-info']='bb28/'+B.tenant;if(auth)h.Authorization='Bearer '+auth;if(prefer)h.Prefer=prefer;
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
  try{const r=await fetch(url+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:ctrl.signal,cache:'no-store'});const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||data?.msg||data?.error_description||'HTTP '+r.status);return data;}finally{clearTimeout(timer)}
 };
 B.rest=(path,o)=>B.request('/rest/v1/'+path,o);
 B.rpc=(name,body,auth)=>B.rest('rpc/'+name,{method:'POST',body,auth});
 B.login=(email,password)=>B.request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
 B.available=id=>!B.products[id]?.archived&&B.products[id]?.available!==false;
 const clockKeys=['opening','closing','kitchen_cutoff','bar_cutoff','happy_start','happy_end'];
 B.validSettings=c=>!!c&&clockKeys.every(k=>typeof c[k]==='string'&&/^([01]\d|2[0-3]):[0-5]\d/.test(c[k]))&&Number.isInteger(c.happy_rate)&&c.happy_rate>=0&&c.happy_rate<=100&&Number.isInteger(c.virgin_price)&&typeof c.orders_enabled==='boolean';
 B.validProducts=a=>{
  if(!Array.isArray(a)||!a.length||!a.every(x=>x&&/^[ia]\d+$/.test(x.id)&&Number.isInteger(x.price)&&x.price>0&&typeof x.available==='boolean'))return false;
  const ids=new Set(a.map(x=>x.id)),s=window.SITE;
  return ids.size===a.length&&a.every(x=>+x.id.slice(1)<a.length&&(!+x.id.slice(1)||ids.has(x.id[0]+(+x.id.slice(1)-1))))&&(!s||(s.urunler.every((_,i)=>ids.has('i'+i))&&s.atistirma.every((_,i)=>ids.has('a'+i))));
 };
 B.catalogReady=x=>B.validSettings(x?.settings)&&B.validProducts(x?.products);
 let promoFlight=null,promoAt=0;
 B.refreshPromo=async({reuseMs=0}={})=>{
  if(promoFlight)return promoFlight;
  if(reuseMs&&Date.now()-promoAt<reuseMs)return B.promoReady;
  promoFlight=(async()=>{try{const x=await B.rest('rpc/bb_campaigns_public',{method:'POST',body:{},timeout:3500});if(!B.matches(x)||!B.catalogReady(x)||!Array.isArray(x?.campaigns)||!Array.isArray(x?.pairs)||!x.happy||x.happy.start!==x.settings.happy_start||x.happy.end!==x.settings.happy_end||x.happy.rate!==x.settings.happy_rate||x.happy.virgin_price!==x.settings.virgin_price||x.happy.orders_enabled!==x.settings.orders_enabled||!Number.isFinite(Date.parse(x.server_now)))throw Error('INVALID_PROMO');B.promo=x;B.promoReady=true;B.promoClock=Date.parse(x.server_now)-Date.now();promoAt=Date.now();return true}catch(e){B.promo=null;B.promoReady=false;promoAt=Date.now();return false}finally{promoFlight=null}})();return promoFlight
 };
 B.photoURL=path=>typeof path==='string'&&/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/.test(path)?url+'/storage/v1/object/public/bb-menu/'+path:'';
 B.signature=rows=>JSON.stringify(rows.map(x=>[x.id,x.archived,x.name,x.category,x.description,x.photo,x.extras_version]));
 function mergeCatalog(s,rows){
  B.initialSignature=B.signature(rows);
  B.extraVersions=Object.fromEntries(rows.map(p=>[p.id,p.extras_version||null]));
  const original=new Map(s.urunler.map((u,i)=>[u.ad,i]));
  for(const x of rows){
   const i=+x.id.slice(1),photo=B.photoURL(x.photo);
   if(x.id.startsWith('a')){
    const a=s.atistirma[i]??=['','',0,'','','img/logo-k.webp'];
    a[0]=x.name??a[0];a[1]=x.description??a[1];a[2]=x.price;a[5]=photo||a[5];a[6]=x.category;a[7]=x.extras||[];
    continue;
   }
   const cocktail=x.kind==='cocktail';
   const u=s.urunler[i]??={grup:cocktail?'kokteyl':'alkolsuz',etiketsiz:1,dev:'BASRI’S',renk:['#61b7b0','#134044','#ffffff24','#ffe59f','#202329','#ffffff'],ucusan:['buz','yaprak','limon','buz'],etiketler:[],resim:'img/logo-k.webp',ekler:[],icinde:cocktail?[]:null,sutsuz:x.milkless,boy:78,aciklama:'',custom:true};
   u.ad=x.name??u.ad;u.kategori=x.category??u.kategori;u.fiyat=x.price;u.aciklama=x.description??u.aciklama;
   if(Array.isArray(x.extras))u.ekler=x.extras;
   if(u.custom){u.tur=u.kategori;u.vurgu=u.kategori}
   if(photo){u.resim=u.kucuk=photo;u.etiketsiz=1;u.boy=78}
  }
  for(const a of s.atistirma)for(const key of [3,4])if(original.has(a[key]))a[key]=s.urunler[original.get(a[key])].ad;
  for(const group of Object.values(s.ruh))for(const pair of group)pair[1]=pair[1].map(name=>original.has(name)?s.urunler[original.get(name)].ad:name);
  s.gruplar=s.gruplar.filter(([key])=>s.urunler.some((u,i)=>!B.products['i'+i]?.archived&&(u.grup||'alkolsuz')===key));
 }
 function applyInitial(products,c){
  if(!B.validProducts(products)||!B.validSettings(c))throw Error('INVALID_CATALOG');
  B.products=Object.fromEntries(products.map(x=>[x.id,x]));B.settings={...c};const s=window.SITE;
  mergeCatalog(s,products);
  s.saat={acilis:c.opening.slice(0,5),kapanis:c.closing.slice(0,5),mutfak:c.kitchen_cutoff.slice(0,5),bar:c.bar_cutoff.slice(0,5)};
  s.alkolsuzKokteyl=c.virgin_price;s.firsat={bas:c.happy_start.slice(0,5),bit:c.happy_end.slice(0,5),oran:c.happy_rate,yazi:'Happy Hour: '+c.happy_end.slice(0,5)+'’ye kadar alkolsüz içeceklerde %'+c.happy_rate+' indirim'};B.ready=true;
 }
 /* Panelden kapatılan özellikler. Son bilinen hâl hemen uygulanır, güncel hâl arkadan gelir. */
 const kapaliYaz=l=>{B.kapali=new Set(l);const c=document.documentElement.classList;for(const x of [...c])if(x.startsWith('oz-yok-'))c.remove(x);for(const x of l)if(/^[a-z]+$/.test(x))c.add('oz-yok-'+x)};
 B.acik=k=>!B.kapali.has(k);B.kapali=new Set();try{const l=JSON.parse(B.local.getItem('bb-oz')||'[]');if(Array.isArray(l))kapaliYaz(l)}catch{}
 B.ozellikler=async()=>{try{const l=await B.rest('rpc/bb_features',{method:'POST',body:{},timeout:3500});if(Array.isArray(l)){kapaliYaz(l);try{B.local.setItem('bb-oz',JSON.stringify(l))}catch{}}}catch{}return B.kapali};
 /* Uyarı sistemi: sayfa hatası ya da gitmeyen sipariş panele yazılır. Kimlik, masa ve sipariş içeriği gönderilmez. */
 const bildirilen=new Set(),yerel=/^(localhost|127\.|\[::1)/.test(location.hostname);
 B.bildir=(tur,detay)=>{const d=String(detay||'').slice(0,280),k=tur+d;if(yerel||B.tenant==='!'||B.ornek||!navigator.onLine||bildirilen.has(k)||bildirilen.size>=6)return;bildirilen.add(k);B.rpc('bb_report',{p_kind:tur,p_page:location.pathname.split('/').pop()||'index.html',p_detail:d}).catch(()=>{})};
 const bizim=x=>!x||x.startsWith(location.origin);
 addEventListener('error',e=>{if(e.message&&!/^Script error|ResizeObserver/.test(e.message)&&bizim(e.filename))B.bildir('js',e.message+' · '+String(e.filename||'').split('/').pop().split('?')[0]+':'+(e.lineno||0))});
 addEventListener('unhandledrejection',e=>{const m=e.reason?.message||String(e.reason||'');if(m&&!/abort|network|load failed|fetch|HTTP|NotAllowed/i.test(m+(e.reason?.name||'')))B.bildir('js',m)});
 B.init=async()=>{
  const ozellik=B.ozellikler();
  const p=new URLSearchParams(location.search),n=p.get('masa'),k=p.get('k'),validNumber=x=>/^[1-9][0-9]{0,2}$/.test(x||''),validKey=x=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x||''),valid=validNumber(n)&&validKey(k);
  if(p.has('k')){
   if(valid)B.token={n,k};
   try{
    const previous=JSON.parse(window.BB.session.getItem('bb-table')||'null');
    if(!valid||previous?.k!==k||previous?.n!==n){
     window.BB.session.removeItem('bb-last');window.BB.session.removeItem('bb-last-table');
    }
   }catch{}
   try{if(valid)window.BB.session.setItem('bb-table',JSON.stringify(B.token));else window.BB.session.removeItem('bb-table')}catch{}
   p.delete('k');try{history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)}catch{}
  }else try{const saved=JSON.parse(window.BB.session.getItem('bb-table')||'null');if(validNumber(saved?.n)&&validKey(saved?.k)){B.token=saved;/* Adresteki numara elle değişse de okutulan masa geçerli kalır */if(p.has('masa')&&saved.n!==n){p.set('masa',saved.n);history.replaceState(null,'',location.pathname+'?'+p+location.hash)}}}catch{}
  try {
   const tamam=await B.refreshPromo();await ozellik;if(!tamam)throw Error('OFFLINE');
   applyInitial(B.promo.products,B.promo.settings);
   try{window.BB.local.setItem('bb-menu-v25',JSON.stringify({products:B.promo.products,settings:B.promo.settings}))}catch{}
  }catch(e){
   if(B.tenant){B.ready=false;return}try{const cached=JSON.parse(window.BB.local.getItem('bb-menu-v25'));if(B.catalogReady(cached))applyInitial(cached.products,cached.settings)}catch{}
   B.ready=false;console.warn('Menu connection unavailable; using offline menu.')}
 };

})();
