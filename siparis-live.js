(()=>{
 const B=window.BB,isEN=()=>LANG==='en',tr=(a,b)=>isEN()?b:a,el=document.querySelector('#onay'),dialog=document.querySelector('.sepet');
 const tip=document.createElement('p');tip.className='live-order-tip';tip.setAttribute('role','status');el.before(tip);
 const last=document.createElement('a');last.className='live-order-link';last.hidden=true;last.textContent=tr('Son siparişimi takip et','Track my last order');el.after(last);
 const quick=document.createElement('a');quick.hidden=true;quick.style.cssText='color:inherit;font-weight:800;white-space:nowrap;text-decoration:underline;padding:6px 2px';document.querySelector('.isletme-satiri').append(quick);let busy=false;const token=()=>B.token&&B.token.n===masa?B.token:null;
 const original=el.innerHTML;
 function sync(){const t=token();if(t){el.textContent=tr('Siparişi bara gönder →','Send order to bar →');el.removeAttribute('target');el.href='#';tip.textContent=B.ready&&B.promoReady&&B.settings.orders_enabled?tr('Siparişiniz doğrudan yönetim paneline gider.','Your order is sent directly to the bar.'):(B.ready&&B.settings.orders_enabled?tr('Güncel fiyatlar doğrulanamadı. Tekrar deneyin.','Offer prices could not be verified. Try again.'):tr('Canlı sipariş şu anda kapalı.','Live orders are currently unavailable.'));el.setAttribute('aria-disabled',String(!B.ready||!B.promoReady||!B.settings.orders_enabled||busy));}else{el.innerHTML=original;el.target='_blank';el.removeAttribute('aria-disabled');tip.textContent=tr('Canlı sipariş için masanızın özel bağlantısını kullanın.','Use your table’s special link for live orders.');}try{const k=sessionStorage.getItem('bb-last'),n=sessionStorage.getItem('bb-last-table'),ok=!!(t&&String(t.n)===n&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k||''));last.hidden=quick.hidden=!ok;if(ok){last.href=quick.href='takip.html#'+k;last.textContent=tr('Son siparişimi takip et','Track my last order');quick.textContent=tr('Masam','My table')}}catch{}}
 if(B.token){masa=B.token.n;try{localStorage.setItem('bar-masa',masa)}catch{}document.querySelectorAll('[data-masa]').forEach(e=>{e.value=masa;e.readOnly=true});sepetYaz()}
 dialog.addEventListener('toggle',()=>{sync();if(dialog.open)refreshPricing()});document.querySelector('#sepetac').addEventListener('click',sync);document.querySelectorAll('[data-dil]').forEach(e=>e.addEventListener('click',()=>setTimeout(sync,0)));sync();
 let pricingSig='';
 async function refreshPricing(){
  if(!B.ready)return false;
  const ok=await B.refreshPromo();
  let catalogChanged=false;
  if(ok){const h=B.promo.happy;const bas=h.start.slice(0,5),bit=h.end.slice(0,5),oran=+h.rate;
   S.firsat={bas,bit,oran,yazi:tr('Happy Hour: '+bit+'’ye kadar alkolsüz içeceklerde %'+oran+' indirim','Happy Hour: '+oran+'% off alcohol-free drinks until '+bit)};
   if(SO!==S)SO.firsat={...S.firsat};
   if(Array.isArray(B.promo.products)){for(const p of B.promo.products){if(!/^[ia][0-9]+$/.test(p.id)||!Number.isInteger(p.price))continue;const old=B.products[p.id];if(old?.price!==p.price||old?.available!==p.available)catalogChanged=true;B.products[p.id]={...old,...p};const i=+p.id.slice(1);if(p.id[0]==='i'&&U[i]){U[i].fiyat=p.price;SO.urunler[i].fiyat=p.price}if(p.id[0]==='a'&&S.atistirma[i]){S.atistirma[i][2]=p.price;SO.atistirma[i][2]=p.price}}}
   if(Number.isInteger(h.virgin_price)&&S.alkolsuzKokteyl!==h.virgin_price){S.alkolsuzKokteyl=SO.alkolsuzKokteyl=h.virgin_price;catalogChanged=true}
   if(typeof h.orders_enabled==='boolean')B.settings.orders_enabled=h.orders_enabled;
  }
  const sig=JSON.stringify([B.promo?.campaigns||[],B.promo?.pairs||[],S.firsat?.bas,S.firsat?.bit,S.firsat?.oran,DR().firsat]);
  if(catalogChanged){fiyatlariYenile();}if(sig!==pricingSig||catalogChanged){pricingSig=sig;promoRender();sepetYaz();tutarYaz();saatYaz()}
  if(!busy)sync();return ok
 }
 refreshPricing();setInterval(()=>{if(!document.hidden)refreshPricing()},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPricing()});
 const msg=e=>({INVALID_TABLE:tr('Masa bağlantısı geçersiz. Yeni bağlantı isteyin.','Invalid table link. Ask for a new link.'),ORDERS_DISABLED:tr('Canlı siparişler kapalı.','Live orders are disabled.'),CLOSED:tr('Sipariş saati dışında.','Ordering hours have ended.'),UNAVAILABLE:tr('Bir ürün stokta yok. Menüyü yenileyin.','An item is unavailable. Refresh the menu.'),PRICE_CHANGED:tr('Fiyat veya indirim değişti. Menüyü yenileyin.','Price or discount changed. Refresh the menu.'),RATE_LIMIT:tr('Çok sayıda sipariş verildi. Biraz bekleyin.','Too many orders. Please wait.'),INVALID_ORDER:tr('Sipariş bilgileri geçersiz. Sepeti kontrol edin.','Check your order details.')})[e.message]||tr('Sipariş doğrulanamadı. Sepetiniz duruyor; yeniden deneyin.','Order not confirmed. Your cart is saved; try again.');
 el.addEventListener('click',async e=>{
  const t=token();if(!t)return;e.preventDefault();e.stopImmediatePropagation();if(busy||!B.ready||!B.settings.orders_enabled||!sepet.length)return;
  if(sepet.some(s=>!B.available(s.a!==undefined?'a'+s.a:'i'+s.i))){tip.textContent=msg(Error('UNAVAILABLE'));return}
  const before=sepet.reduce((v,s)=>v+sTut(s)*s.n-indirim(s),0);
  busy=true;sync();tip.textContent=tr('Güncel fiyatlar doğrulanıyor…','Checking current prices…');
  const ok=await refreshPricing();
  if(!ok){busy=false;sync();tip.textContent=tr('Kampanya ve fiyat bilgisi doğrulanamadı. Tekrar deneyin.','Offer prices could not be verified. Try again.');return}
  if(!B.settings.orders_enabled||sepet.some(s=>!B.available(s.a!==undefined?'a'+s.a:'i'+s.i))){busy=false;sync();tip.textContent=msg(Error(B.settings.orders_enabled?'UNAVAILABLE':'ORDERS_DISABLED'));return}
  const after=sepet.reduce((v,s)=>v+sTut(s)*s.n-indirim(s),0);
  if(before!==after){busy=false;sync();tip.textContent=tr('İndirim değişti; güncel toplamı kontrol edip tekrar gönderin.','Discount changed; review the new total and send again.');return}
  const body={p_table:+t.n,p_table_token:t.k,p_items:sepet.map(s=>({...s,id:s.a!==undefined?'a'+s.a:'i'+s.i})),p_note:servisNot.trim(),p_payment:odemeTip,p_expected_total:sepet.reduce((v,s)=>v+sTut(s)*s.n-indirim(s),0)};
  const fingerprint=JSON.stringify({...body,p_expected_total:undefined});let request;try{request=JSON.parse(sessionStorage.getItem('bb-pending')||'null')}catch{}if(request?.fingerprint!==fingerprint)request={fingerprint,id:crypto.randomUUID()};try{sessionStorage.setItem('bb-pending',JSON.stringify(request))}catch{}
  body.p_request_id=request.id;busy=true;sync();tip.textContent=tr('Sipariş gönderiliyor…','Sending order…');
  try{const r=await B.rpc('bb_submit_order',body);if(!r?.tracking_token)throw Error('UNKNOWN');try{sessionStorage.setItem('bb-last',r.tracking_token);sessionStorage.setItem('bb-last-table',String(t.n));sessionStorage.removeItem('bb-pending')}catch{}sepet=[];servisNot='';odemeTip='';sakla('bar-snot','');sakla('bar-odeme','');sepetYaz();location.href='takip.html#'+r.tracking_token}catch(err){tip.textContent=msg(err)}finally{busy=false;el.setAttribute('aria-disabled',String(!B.ready||!B.promoReady||!B.settings.orders_enabled))}
 },true);
})();
