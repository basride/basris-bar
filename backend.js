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
 let promoFlight=null;
 B.refreshPromo=async()=>{
  if(promoFlight)return promoFlight;
  promoFlight=(async()=>{try{const x=await B.rest('rpc/bb_campaigns_public',{method:'POST',body:{},timeout:3500});if(!Array.isArray(x?.campaigns)||!Array.isArray(x?.pairs)||!x.happy||!Number.isFinite(Date.parse(x.server_now)))throw Error('INVALID_PROMO');B.promo=x;B.promoReady=true;B.promoClock=Date.parse(x.server_now)-Date.now();return true}catch(e){B.promo=null;B.promoReady=false;return false}finally{promoFlight=null}})();return promoFlight
 };
 B.init=async()=>{
  const p=new URLSearchParams(location.search),n=p.get('masa'),k=p.get('k'),valid=/^[1-9][0-9]{0,2}$/.test(n||'')&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k||'');
  try{if(valid){sessionStorage.setItem('bb-table',JSON.stringify({n,k}));p.delete('k');history.replaceState(null,'',location.pathname+(p.size?'?'+p:'')+location.hash)}const saved=JSON.parse(sessionStorage.getItem('bb-table')||'null');if(saved&&(!n||saved.n===n))B.token=saved}catch{}
  try {
   const [products,settings]=await Promise.all([B.rest('bb_products?select=id,price,available',{timeout:3500}),B.rest('bb_settings?id=eq.1&select=*',{timeout:3500}),B.refreshPromo()]);
   if(!settings?.length||!Array.isArray(products)||!products.length)throw Error('EMPTY');
   B.products=Object.fromEntries(products.map(x=>[x.id,x]));B.settings=settings[0];const s=window.SITE;
   products.forEach(x=>{let i=+x.id.slice(1);if(x.id[0]==='i'&&s.urunler[i])s.urunler[i].fiyat=x.price;if(x.id[0]==='a'&&s.atistirma[i])s.atistirma[i][2]=x.price});
   const c=B.settings;s.saat={acilis:c.opening.slice(0,5),kapanis:c.closing.slice(0,5),mutfak:c.kitchen_cutoff.slice(0,5),bar:c.bar_cutoff.slice(0,5)};
   s.alkolsuzKokteyl=c.virgin_price;s.firsat={bas:c.happy_start.slice(0,5),bit:c.happy_end.slice(0,5),oran:c.happy_rate,yazi:'Happy Hour: '+c.happy_end.slice(0,5)+'’ye kadar alkolsüz içeceklerde %'+c.happy_rate+' indirim'};B.ready=true;
  }catch(e){console.warn('Menu connection unavailable; using offline menu.')}
 };
})();
