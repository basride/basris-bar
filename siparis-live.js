(()=>{
 const B=window.BB,isEN=()=>LANG==='en',tr=(a,b)=>isEN()?EKD(b):a,el=document.querySelector('#onay'),dialog=document.querySelector('.sepet');
 const tip=document.createElement('p');tip.className='live-order-tip';tip.setAttribute('role','status');el.before(tip);
 const last=document.createElement('a');last.className='live-order-link';last.hidden=true;last.textContent=tr('Son siparişimi takip et','Track my last order');el.after(last);
 const quick=document.createElement('a');quick.hidden=true;quick.style.cssText='color:inherit;font-weight:800;white-space:nowrap;text-decoration:underline;padding:6px 2px';document.querySelector('.isletme-satiri').append(quick);let busy=false,memoryPending=null;const token=()=>B.token&&B.token.n===masa?B.token:null;
 const original=el.innerHTML;
 const restore=document.createElement('button');restore.type='button';restore.className='pending-restore';restore.hidden=true;restore.textContent=tr('Önceki sepeti geri yükle','Restore previous cart');dialog.querySelector('.cart-scroll').before(restore);
 // Keep unresolved submissions separate when one tab scans a second table.
 const pendingKey='bb-pending-v24-'+(B.token?.n||'none');
 let memorySet=false;
 function setPending(p){
  memoryPending=p;memorySet=true;
  try{if(p)window.BB.session.setItem(pendingKey,JSON.stringify(p));else window.BB.session.removeItem(pendingKey)}catch{}
 }
 function getPending(){
  if(memorySet)return memoryPending;
  try{
   const entry=window.BB.session.getItem(pendingKey);
   if(entry)return JSON.parse(entry);
   const legacy=JSON.parse(window.BB.session.getItem('bb-pending')||'null');
   if(legacy&&B.token){
    const order=JSON.parse(legacy.fingerprint);
    if(order.p_table===+B.token.n&&order.p_table_token===B.token.k){
     setPending(legacy);window.BB.session.removeItem('bb-pending');return legacy
    }
   }
  }catch{}
  return null
 }
 const bodyFor=t=>({p_table:+t.n,p_table_token:t.k,p_items:sepet.map(s=>({...s,id:s.a!==undefined?'a'+s.a:'i'+s.i})),p_note:servisNot.trim(),p_payment:odemeTip});
 const pendingFor=t=>{const p=getPending();if(!p||!t)return null;try{const old=JSON.parse(p.fingerprint);return old.p_table===+t.n&&old.p_table_token===t.k?{...p,old}:null}catch{return null}};
 function sync(){
  const t=token(),pending=pendingFor(t);restore.hidden=true;
  if(t){
   el.textContent=pending?tr('Siparişi yeniden doğrula →','Verify previous order →'):tr('Siparişi bara gönder →','Send order to bar →');el.removeAttribute('target');el.href='#';
   const mismatch=pending&&pending.fingerprint!==JSON.stringify(bodyFor(t));restore.hidden=!mismatch||busy;
   const changed=mismatch&&pending.old.p_items.some(staleExtras);
   restore.textContent=changed?tr('Önceki siparişi doğrula','Verify previous order'):tr('Önceki sepeti geri yükle','Restore previous cart');
   tip.textContent=busy?tip.textContent:changed?tr('Ekstralar değişti. Önceki siparişin durumunu kontrol edin.','Options changed. Verify your previous order.'):mismatch?tr('Önceki siparişin sonucu belirsiz. Yeni sipariş göndermeden önce önceki sepeti geri yükleyip doğrulayın.','Previous order is unconfirmed. Restore and verify the previous cart before sending a new order.'):pending?tr('Önceki gönderim doğrulanamadı. Aynı sipariş numarasıyla tekrar deneyin; çift sipariş oluşmaz.','Previous submission is unconfirmed. Retrying uses the same order ID.'):B.ready&&B.promoReady&&B.settings.orders_enabled?tr('Siparişiniz doğrudan yönetim paneline gider.','Your order is sent directly to the bar.'):B.ready&&B.promoReady&&!B.settings.orders_enabled?tr('Canlı sipariş şu anda kapalı.','Live orders are currently unavailable.'):tr('Güncel fiyatlar henüz doğrulanmadı. Bağlantıyı kontrol edip yeniden deneyin.','Current prices are not verified. Check your connection and retry.');
   if(!navigator.onLine&&!busy){
    tip.textContent=pending?tr('Son gönderim henüz doğrulanmadı. Bağlantı gelince tekrar doğrulayın.','Verify your last order once you reconnect.'):tr('Çevrimdışısınız. Sepetiniz korunuyor. Bağlanınca siparişi kendiniz gönderin.','You are offline. Your cart is saved. Send your order after reconnecting.');
    el.textContent=tr('Bağlantı bekleniyor…','Waiting for connection…')
   }
   el.setAttribute('aria-disabled',String(!navigator.onLine||busy||!!mismatch||(!pending&&B.ready&&B.promoReady&&!B.settings.orders_enabled)));
  }else if(B.ornek){el.textContent='Örnek siparişi gönder →';el.href='#';el.removeAttribute('target');tip.textContent='Bu bir örnek menü. Sipariş kimseye gitmez.'}else if(!S.whatsapp){el.hidden=true;tip.textContent=BBBrand.live?tr('Sipariş için masanızdaki QR kodu okutun.','Scan your table QR code to order.'):tr('İletişim bilgisi doğrulanamadı. Menüyü yenileyin.','Contact unavailable. Reload the menu.')}else{el.innerHTML=original;el.target='_blank';el.removeAttribute('aria-disabled');tip.textContent=tr('Canlı sipariş için masanızın özel bağlantısını kullanın.','Use your table’s special link for live orders.')}
  try{const k=window.BB.session.getItem('bb-last'),n=window.BB.session.getItem('bb-last-table'),ok=!!(t&&String(t.n)===n&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k||''));last.hidden=quick.hidden=!ok;if(ok){last.href=quick.href=B.link('takip.html')+'#'+k;last.textContent=tr('Son siparişimi takip et','Track my last order');quick.textContent=tr('Masam','My table')}}catch{}
 }
 function setBusy(v){busy=v;dialog.setAttribute('aria-busy',String(v));restore.disabled=v;for(const x of dialog.querySelectorAll('header,.cart-scroll,#temizle-onay,#cart-alert'))x.inert=v;sync();if(v)el.focus({preventScroll:true})}
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dialog.addEventListener('click',e=>{if(busy&&e.target!==el){e.preventDefault();e.stopImmediatePropagation()}},true);
 restore.onclick=async()=>{const p=pendingFor(token());if(!p||busy)return;const lines=p.old.p_items.map(({id,...s})=>s);
 if(lines.some(staleExtras)){
  if(!navigator.onLine||!B.ready){tip.textContent=tr('Bağlanıp menüyü yenileyin.','Reconnect and refresh the menu.');return}
  if(!confirm(tr('Önceki sipariş aynı sipariş numarasıyla doğrulansın mı?','Verify the previous submission with its original order ID?')))return;
  if(!Number.isInteger(p.expected)){tip.textContent=tr('Önceki siparişi personelle doğrulayın.','Please check the previous order with staff.');return}
  setBusy(true);
  try{
   const r=await B.rpc('bb_submit_order',{...p.old,p_expected_total:p.expected,p_request_id:p.id});
   if(!/^[0-9a-f-]{36}$/i.test(r?.tracking_token||''))throw Error('UNKNOWN');
   setPending(null);
   try{window.BB.session.setItem('bb-last',r.tracking_token);window.BB.session.setItem('bb-last-table',String(p.old.p_table))}catch{}
   if(JSON.stringify(lines.map(cleanCartLine))===JSON.stringify(sepet)&&servisNot.trim()===p.old.p_note&&odemeTip===p.old.p_payment){sepet=[];servisNot='';odemeTip='';sakla('bar-snot','');sakla('bar-odeme','');sepetYaz()}
   location.href=B.link('takip.html')+'#'+r.tracking_token;
  }catch(err){if(definite.has(err.message))setPending(null);setBusy(false);tip.textContent=msg(err)}
  return;
 }
 if(!confirm(tr('Mevcut sepet yerine önceki doğrulanmamış sepet geri yüklensin mi?','Replace the current cart with the previous unconfirmed cart?')))return;
 cartAlertClear();sepet=lines;servisNot=p.old.p_note;odemeTip=p.old.p_payment;sakla('bar-snot',servisNot);sakla('bar-odeme',odemeTip);sepetYaz();sync()};
 if(B.token){masa=B.token.n;try{window.BB.local.setItem('bar-masa',masa)}catch{}document.querySelectorAll('[data-masa]').forEach(e=>{e.value=masa;e.readOnly=true});sepetYaz()}
 dialog.addEventListener('input',()=>{if(!busy)queueMicrotask(sync)});dialog.addEventListener('click',e=>{if(!busy&&e.target!==el)queueMicrotask(sync)});dialog.addEventListener('toggle',()=>{sync();if(dialog.open)refreshPricing()});document.querySelector('#sepetac').addEventListener('click',sync);document.querySelectorAll('[data-dil]').forEach(e=>e.addEventListener('click',()=>setTimeout(sync,0)));sync();
 const status=document.querySelector('#menu-connection');
 const retry=document.createElement('button');retry.type='button';retry.className='menu-retry';
 retry.textContent=tr('Yeniden dene','Try again');
 function networkState(ok){
  if(!status)return;
  status.hidden=!!(ok&&B.ready&&navigator.onLine);
  if(status.hidden){status.replaceChildren();return}
  const note=navigator.onLine?tr('Güncel fiyat ve stok bilgisi alınamadı.','Prices and availability could not be verified.'):tr('Çevrimdışısınız. Fiyat ve stok bilgileri değişmiş olabilir.','Offline. Prices and availability may have changed.');
  status.replaceChildren(document.createTextNode(note+' '),retry);
  retry.disabled=!navigator.onLine;
 }
 retry.onclick=async()=>{if(busy||retry.disabled)return;retry.disabled=true;try{await refreshPricing()}finally{retry.disabled=!navigator.onLine}};
 let pricingSig='';
 async function refreshPricing(reuseMs=0){
  const ok=await B.refreshPromo({reuseMs});
  let catalogChanged=false;
  if(ok){
   if(B.catalogReady(B.promo)){
    const c=B.promo.settings, beforeHours=JSON.stringify(S.saat),hours={acilis:c.opening.slice(0,5),kapanis:c.closing.slice(0,5),mutfak:c.kitchen_cutoff.slice(0,5),bar:c.bar_cutoff.slice(0,5)};
    B.settings={...c};B.ready=true;S.saat={...hours};SO.saat={...hours};catalogChanged=beforeHours!==JSON.stringify(hours);
   }
   if(!B.ready){B.promoReady=false;if(!busy)sync();return false}
   if(B.signature(B.promo.products)!==B.initialSignature&&!document.getElementById('menu-reload')){
    const reload=document.createElement('button');reload.id='menu-reload';reload.className='dg';reload.style.cssText='position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:1000;background:#222;color:white';
    reload.textContent=tr('Menü güncellendi · Yenile','Menu updated · Refresh');reload.onclick=()=>location.reload();document.body.append(reload);
   }
   const h=B.promo.happy;const bas=h.start.slice(0,5),bit=h.end.slice(0,5),oran=+h.rate;
   S.firsat={bas,bit,oran,yazi:tr('Happy Hour: '+bit+'’ye kadar alkolsüz içeceklerde %'+oran+' indirim','Happy Hour: '+oran+'% off alcohol-free drinks until '+bit)};
   if(SO!==S)SO.firsat={...S.firsat};
   if(Array.isArray(B.promo.products)){for(const p of B.promo.products){if(!/^[ia][0-9]+$/.test(p.id)||!Number.isInteger(p.price))continue;const old=B.products[p.id];if(old?.price!==p.price||old?.available!==p.available)catalogChanged=true;B.products[p.id]={...old,...p};const i=+p.id.slice(1);if(p.id[0]==='i'&&U[i]){U[i].fiyat=p.price;SO.urunler[i].fiyat=p.price}if(p.id[0]==='a'&&S.atistirma[i]){S.atistirma[i][2]=p.price;SO.atistirma[i][2]=p.price}}}
   if(Number.isInteger(h.virgin_price)&&S.alkolsuzKokteyl!==h.virgin_price){S.alkolsuzKokteyl=SO.alkolsuzKokteyl=h.virgin_price;catalogChanged=true}
   if(typeof h.orders_enabled==='boolean')B.settings.orders_enabled=h.orders_enabled;
  }
  networkState(ok);
  const sig=JSON.stringify([B.promo?.campaigns||[],B.promo?.pairs||[],S.firsat?.bas,S.firsat?.bit,S.firsat?.oran,DR().firsat]);
  if(catalogChanged){fiyatlariYenile()}if(sig!==pricingSig||catalogChanged){pricingSig=sig;promoRender();sepetYaz();tutarYaz();saatYaz();if(typeof saatListYaz==='function')saatListYaz()}
  if(!busy)sync();return ok&&B.ready
 }
 refreshPricing(10000);setInterval(()=>{if(!document.hidden&&!busy)refreshPricing()},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refreshPricing()});window.addEventListener('online',()=>{if(!busy)refreshPricing()});window.addEventListener('offline',()=>{B.promoReady=false;networkState(false);if(!busy)sync()});
 const msg=e=>({OPTIONS_CHANGED:tr('Ekstra seçenekler değişti. Menüyü yenileyin.','Extras changed. Refresh the menu.'),INVALID_TABLE:tr('Masa bağlantısı geçersiz. Yeni bağlantı isteyin.','Invalid table link. Ask for a new link.'),ORDERS_DISABLED:tr('Canlı siparişler kapalı.','Live orders are disabled.'),CLOSED:tr('Sipariş saati dışında.','Ordering hours have ended.'),UNAVAILABLE:tr('Bir ürün stokta yok. Menüyü yenileyin.','An item is unavailable. Refresh the menu.'),PRICE_CHANGED:tr('Fiyat veya indirim değişti. Menüyü yenileyin.','Price or discount changed. Refresh the menu.'),RATE_LIMIT:tr('Çok sayıda sipariş verildi. Biraz bekleyin.','Too many orders. Please wait.'),INVALID_ORDER:tr('Sipariş bilgileri geçersiz. Sepeti kontrol edin.','Check your order details.')})[e.message]||tr('Sipariş doğrulanamadı. Sepetiniz duruyor; yeniden deneyin.','Order not confirmed. Your cart is saved; try again.');
 const definite=new Set(['OPTIONS_CHANGED','INVALID_TABLE','ORDERS_DISABLED','CLOSED','UNAVAILABLE','PRICE_CHANGED','RATE_LIMIT','INVALID_ORDER']);
 el.addEventListener('click',async e=>{
  if(B.ornek){e.preventDefault();e.stopImmediatePropagation();if(sepet.length){sepet=[];sepetYaz();dialog.close();bildirim('Örnek sipariş tamamlandı. Gerçek menüde ekip bunu panelde görür.')}return}
  const t=token();
  if(sepet.some(s=>s.reviewExtras)&&!pendingFor(t)){e.preventDefault();e.stopImmediatePropagation();tip.textContent=reviewText();return}
  if(!t)return;e.preventDefault();e.stopImmediatePropagation();if(busy||!sepet.length)return;if(!navigator.onLine){networkState(false);sync();return}
  const pending=pendingFor(t),fingerprint=JSON.stringify(bodyFor(t));
  if(pending&&pending.fingerprint!==fingerprint){sync();return}
  if(sepet.length>25||sepet.reduce((n,s)=>n+s.n,0)>99){tip.textContent=tr('Tek siparişte en fazla 25 farklı satır ve toplam 99 ürün gönderilebilir.','An order can contain at most 25 lines and 99 items.');return}
  const before=sepet.reduce((v,s)=>v+sTut(s)*s.n-indirim(s),0);
  setBusy(true);tip.textContent=tr('Güncel fiyatlar doğrulanıyor…','Checking current prices…');
  try {
   const ok=await refreshPricing();
   if(!ok){setBusy(false);tip.textContent=tr('Kampanya ve fiyat bilgisi doğrulanamadı. Tekrar deneyin.','Offer prices could not be verified. Try again.');return}
   if(!pending&&(!B.settings.orders_enabled||sepet.some(s=>!B.available(s.a!==undefined?'a'+s.a:'i'+s.i)))){setBusy(false);tip.textContent=msg(Error(B.settings.orders_enabled?'UNAVAILABLE':'ORDERS_DISABLED'));return}
   if(!pending&&sepet.some(s=>s.ekler?.length&&optionVersion(s)!==(B.products[optionId(s)]?.extras_version||null))){setBusy(false);tip.textContent=msg(Error('OPTIONS_CHANGED'));return}
   const after=sepet.reduce((v,s)=>v+sTut(s)*s.n-indirim(s),0);
   if(!pending&&before!==after){setBusy(false);tip.textContent=tr('Fiyat veya indirim değişti; güncel toplamı kontrol edip tekrar gönderin.','Price or discount changed; review the new total and send again.');return}
   if(fingerprint!==JSON.stringify(bodyFor(t))){setBusy(false);tip.textContent=tr('Sepet değişti. Tekrar kontrol edin.','Cart changed. Please review again.');return}
   const request=pending||{fingerprint,id:crypto.randomUUID()};const expected=Number.isInteger(request.expected)?request.expected:after;
   setPending({fingerprint,id:request.id,expected});
   const body={...bodyFor(t),p_expected_total:expected,p_request_id:request.id};
   tip.textContent=tr('Sipariş gönderiliyor…','Sending order…');
   const r=await B.rpc('bb_submit_order',body);if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(r?.tracking_token||''))throw Error('UNKNOWN');
   try{window.BB.session.setItem('bb-last',r.tracking_token);window.BB.session.setItem('bb-last-table',String(t.n))}catch{}
   setPending(null);window.sonKaydet?.(sepet);window.Gece?.icki(sepet);sepet=[];servisNot='';odemeTip='';sakla('bar-snot','');sakla('bar-odeme','');sepetYaz();location.href=B.link('takip.html')+'#'+r.tracking_token
  }catch(err){if(!definite.has(err.message))B.bildir('order',err.name==='AbortError'?'Sunucu zamanında cevap vermedi':err.message);if(definite.has(err.message))setPending(null);setBusy(false);tip.textContent=definite.has(err.message)?msg(err):tr('Sipariş sonucunu doğrulayamadık. Aynı sepetle tekrar deneyin; sipariş numarası korunuyor.','Order confirmation failed. Retry with the same cart; the order ID is retained.');return}
  finally{if(busy)setBusy(false)}
 },true);
})();
