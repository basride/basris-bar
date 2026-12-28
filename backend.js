window.BB_CONFIG={"url":"https://patyfnlzohfciaiwsyts.supabase.co","key":"sb_publishable_5mY8NI5kofr9IQBZPxOHMA_epgnaoVQ"};
(() => {
 const {url,key}=window.BB_CONFIG;
 const B=window.BB={ready:false,settings:null,products:{},token:null,promo:null,promoClock:0,promoReady:false};
 B.request=async(path,{method='GET',body,auth,timeout=12000,prefer}={})=>{
  const h={apikey:key,'Content-Type':'application/json'};if(auth)h.Authorization='Bearer '+auth;if(prefer)h.Prefer=prefer;
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
  try{const r=await fetch(url+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),signal:ctrl.signal,cache:'no-store'});const data=await r.json().catch(()=>null);if(!r.ok)throw Error(data?.message||data?.msg||data?.error_description||'HTTP '+r.status);return data;}finally{clearTimeout(timer)}
 };
 B.rest=(path,o)=>B.request('/rest/v1/'+path,o);
 B.rpc=(name,body,auth)=>B.rest('rpc/'+name,{method:'POST',body,auth});
 B.login=(email,password)=>B.request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
 B.available=id=>B.products[id]?.available!==false;
 const clockKeys=['opening','closing','kitchen_cutoff','bar_cutoff','happy_start','happy_end'];
 B.validSettings=c=>!!c&&clockKeys.every(k=>typeof c[k]==='string'&&/^([01]\d|2[0-3]):[0-5]\d/.test(c[k]))&&Number.isInteger(c.happy_rate)&&c.happy_rate>=0&&c.happy_rate<=100&&Number.isInteger(c.virgin_price)&&typeof c.orders_enabled==='boolean';
 B.validProducts=a=>{
  if(!Array.isArray(a)||!a.length||!a.every(x=>x&&/^[ia]\d+$/.test(x.id)&&Number.isInteger(x.price)&&x.price>0&&typeof x.available==='boolean'))return false;
  const ids=new Set(a.map(x=>x.id)),s=window.SITE;
  return ids.size===a.length&&(!s||(s.urunler.every((_,i)=>ids.has('i'+i))&&s.atistirma.every((_,i)=>ids.has('a'+i))));
 };
 B.catalogReady=x=>B.validSettings(x?.settings)&&B.validProducts(x?.products);
 let promoFlight=null,promoAt=0;
 B.refreshPromo=async({reuseMs=0}={})=>{
  if(promoFlight)return promoFlight;
  if(reuseMs&&Date.now()-promoAt<reuseMs)return B.promoReady;
  promoFlight=(async()=>{try{const x=await B.rest('rpc/bb_campaigns_public',{method:'POST',body:{},timeout:3500});if(!B.catalogReady(x)||!Array.isArray(x?.campaigns)||!Array.isArray(x?.pairs)||!x.happy||x.happy.start!==x.settings.happy_start||x.happy.end!==x.settings.happy_end||x.happy.rate!==x.settings.happy_rate||x.happy.virgin_price!==x.settings.virgin_price||x.happy.orders_enabled!==x.settings.orders_enabled||!Number.isFinite(Date.parse(x.server_now)))throw Error('INVALID_PROMO');B.promo=x;B.promoReady=true;B.promoClock=Date.parse(x.server_now)-Date.now();promoAt=Date.now();return true}catch(e){B.promo=null;B.promoReady=false;promoAt=Date.now();return false}finally{promoFlight=null}})();return promoFlight
 };
 function applyInitial(products,c){
  if(!B.validProducts(products)||!B.validSettings(c))throw Error('INVALID_CATALOG');
  B.products=Object.fromEntries(products.map(x=>[x.id,x]));B.settings={...c};const s=window.SITE;
  products.forEach(x=>{let i=+x.id.slice(1);if(x.id[0]==='i'&&s.urunler[i])s.urunler[i].fiyat=x.price;if(x.id[0]==='a'&&s.atistirma[i])s.atistirma[i][2]=x.price});
  s.saat={acilis:c.opening.slice(0,5),kapanis:c.closing.slice(0,5),mutfak:c.kitchen_cutoff.slice(0,5),bar:c.bar_cutoff.slice(0,5)};
  s.alkolsuzKokteyl=c.virgin_price;s.firsat={bas:c.happy_start.slice(0,5),bit:c.happy_end.slice(0,5),oran:c.happy_rate,yazi:'Happy Hour: '+c.happy_end.slice(0,5)+'’ye kadar alkolsüz içeceklerde %'+c.happy_rate+' indirim'};B.ready=true;
 }
 B.init=async()=>{
  const p=new URLSearchParams(location.search),n=p.get('masa'),k=p.get('k'),validNumber=x=>/^[1-9][0-9]{0,2}$/.test(x||''),validKey=x=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x||''),valid=validNumber(n)&&validKey(k);
  if(p.has('k')){
   if(valid)B.token={n,k};
   try{
    const previous=JSON.parse(sessionStorage.getItem('bb-table')||'null');
    if(!valid||previous?.k!==k||previous?.n!==n){
     sessionStorage.removeItem('bb-last');sessionStorage.removeItem('bb-last-table');
    }
   }catch{}
   try{if(valid)sessionStorage.setItem('bb-table',JSON.stringify(B.token));else sessionStorage.removeItem('bb-table')}catch{}
   p.delete('k');try{history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)}catch{}
  }else try{const saved=JSON.parse(sessionStorage.getItem('bb-table')||'null');if(validNumber(saved?.n)&&validKey(saved?.k)&&(!p.has('masa')||saved.n===n))B.token=saved}catch{}
  try {
   if(!await B.refreshPromo())throw Error('OFFLINE');
   applyInitial(B.promo.products,B.promo.settings);
  }catch(e){B.ready=false;console.warn('Menu connection unavailable; using offline menu.')}
 };

})();
