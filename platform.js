'use strict';
window.setupPlatform=({$,rpc,epoch,E})=>{
 const panel=$('venues'),nav=$('venue-nav'),form=$('venue-create'),list=$('venue-list'),msg=$('venue-msg'),search=$('venue-search'),filter=$('venue-filter');
 const dialog=$('license-dialog'),editor=$('license-form'),month=$('ledger-month'),ledger=$('ledger-lines'),plan=$('license-plan'),trial=$('license-trial'),fee=$('license-fee'),start=$('license-start'),end=$('license-end');
 const plans={basic:'Başlangıç',pro:'Profesyonel',premium:'Premium'};
 const methods={transfer:'Havale / EFT',cash:'Nakit',other:'Diğer'};
 const descriptions={basic:'Menü, masalar, personel, siparişler ve temel raporlar. Stok takibi durur.',pro:'Başlangıç özelliklerine ek olarak stok ve maliyet yönetimi.',premium:'Profesyonel özelliklerine ek olarak akıllı satış analizi.'};
 const labels={trial:'Deneme',paid:'Aktif abonelik',expired:'Süresi doldu',scheduled:'Başlamadı',suspended:'Askıda',root:'Ana işletme'};
 const errors={REQUEST_STALE:'Talep değişti. Açık formu kapatıp işletme listesini yenileyin.',RENEW_BLOCKED:'Önce askıyı kaldırın veya başlangıç tarihini kontrol edin.',VENUE_TAKEN:'Bu bağlantı adı kullanımda.',VENUE_ACCOUNT:'Doğrulanmış ve aktif bir giriş hesabı bulunamadı.',VENUE_ASSIGNED:'Bu hesap başka bir işletmeye veya personele bağlı.',VENUE_INVALID:'İşletme adı, bağlantı adı ve e-postayı kontrol edin.',VENUE_STALE:'Bu kayıt değişmiş. Listeyi yenileyin.',LICENSE_INVALID:'Paket, tarih ve ücret bilgilerini kontrol edin.',LICENSE_STALE:'Bu kayıt değişmiş. Listeyi yenileyin.',RECEIPT_INVALID:'Ödeme tarihi ve tutarını kontrol edin.'};
 const links=[['Menü','./'],['Yönetim','yonetim.html'],['Personel','personel.html']];
 const money=n=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:0,maximumFractionDigits:2})+' ₺';
 const sum=(rows,key)=>money(rows.reduce((n,x)=>n+Math.round(Number(x[key])*100),0)/100);
 const date=s=>s.split('-').reverse().join('.');
 const fold=s=>s.toLocaleLowerCase('tr-TR');
 const active=x=>['trial','paid','root'].includes(x.state),soon=x=>!x.original&&active(x)&&x.remaining<=7;
 const address=(slug,file='./')=>{const url=new URL(file,location.href);if(slug!=='basris-bar')url.searchParams.set('isletme',slug);return url.href};
 let items=[],receipts=[],busy=false,rev=0,allowed=false,today='',editing=null,period='',level=BB.tenant?1:3;
 const commercial=window.setupCommercial?.({$,rpc,epoch,E,money,date,plans,canView:()=>allowed&&!BB.tenant,customers:()=>items.filter(x=>!x.original),
  simulate:x=>{if(!allowed||busy||BB.tenant)return;$('cycle-open').click();$('cycle-plan').value=x.plan;$('cycle-amount').value=x.fee||'';$('cycle-date').value=x.ends&&x.ends>=today?plusDays(x.ends,1):today},
  receipt:x=>{if(!allowed||busy||BB.tenant||pending(x))return false;edit(x,'receipt');return true}});
 const launch=window.setupOnboarding?.({$,rpc,epoch,E,plans,money,date,errors,address,canView:()=>allowed&&!BB.tenant,refresh:()=>run()});
 const sales=window.setupSales?.({$,rpc,epoch,E,plans,money,date,canView:()=>allowed&&!BB.tenant,
  prepare:business=>{
   if(!allowed||busy||BB.tenant)return false;
   const fields=form.elements;
   if((fields.business.value||fields.slug.value||fields.email.value)&&!confirm('Yeni işletme formundaki taslak değiştirilsin mi?'))return false;
   form.reset();fields.business.value=business;form.hidden=false;$('venue-new').textContent='Formu kapat';form.oninput();
   return true;
  }});
 const support=window.setupSupport?.({$,rpc,epoch,E});
 const historyPanel=window.setupCustomerHistory?.({$,rpc,epoch,E,canView:()=>allowed&&!BB.tenant,plans,methods,labels,date,money});
 if(!historyPanel)$('ch-sample').parentElement.hidden=true;
 const finance=window.setupFinance?.({$,rpc,epoch,canView:()=>allowed&&!BB.tenant,getDay:()=>today,plans,money,date,E});
 if(!finance)$('fin-open').hidden=true;
 const info=(s,bad=false)=>{msg.textContent=s;msg.classList.toggle('bad',bad)};
 const required={inventory:2,analytics:3};
 const canOpen=id=>!(id in required)||level>=required[id];
 function lockTabs(){
  for(const [id,min] of Object.entries(required)){
   const b=document.querySelector('button[data-tab="'+id+'"]');
   b.disabled=level<min;b.title=b.disabled?(min===2?'Profesyonel veya Premium paketi gerekir':'Premium paketi gerekir'):'';
  }
 }
 // Only call the scoped inbox endpoint after a successful role check.
 const bell=$('sub-bell'),inbox=$('sub-inbox'),badge=$('sub-badge'),feed=$('sub-list'),
       note=$('sub-note'),mark=$('sub-mark'),sync=$('sub-sync'),unread=$('sub-filter'),demo=$('sub-demo');
 let pendingReads=new Set(),feedHTML='',notices=[],pollTimer=0,inFlight=false,queued=false,onlyNew=false,preview=false,
     feedEpoch=0,feedDay='',sample=[],failText='',destination='',pollTime=0;
 function resetInbox(){
  ++feedEpoch;pendingReads.clear();feedHTML='';clearInterval(pollTimer);pollTimer=pollTime=0;notices=[];sample=[];destination=failText=feedDay='';
  inFlight=queued=onlyNew=preview=false;bell.hidden=badge.hidden=true;bell.setAttribute('aria-label','Abonelik bildirimleri');
  badge.textContent=note.textContent='';feed.replaceChildren();if(inbox.open)inbox.close();
 }
 function noticeTitle(n){
  if(n.kind==='term'){
   const term=n.trial?'Deneme süresi':'Abonelik';
   return term+(n.days<0?' sona erdi':n.days===0?' bugün bitiyor':n.days===1?' yarın bitiyor':' '+n.days+' gün sonra bitiyor');
  }
  const task=n.kind==='switch'?'Paket değişikliği':'Yenileme';
  return ({pending:task+(BB.tenant?' talebin incelemede':' talebi geldi'),withdrawn:task+' talebi geri çekildi',
   closed:task+' talebi kapatıldı',completed:task+' tamamlandı',reversed:'Yenileme geri alındı',
   extended:'Abonelik 30 gün uzatıldı',voided:'Yenileme kaydı iptal edildi'})[n.state]||'Abonelik güncellendi';
 }
 function paintFeed(){
  const count=notices.filter(n=>!n.read).length;
  bell.setAttribute('aria-label','Abonelik bildirimleri'+(count?', '+count+' okunmamış':''));
  badge.hidden=!count;badge.textContent=count>99?'99+':String(count);
  if(!inbox.open)return;
  const rows=preview?sample:notices,visible=onlyNew?rows.filter(n=>!n.read):rows;
  unread.setAttribute('aria-pressed',String(onlyNew));
  mark.disabled=!rows.some(n=>!n.read)||(!preview&&inFlight);sync.hidden=preview;sync.disabled=inFlight;
  demo.textContent=preview?'Bildirimlere dön':'Örnekleri gör';
  note.textContent=preview?'Örnek ekran · Gerçek kayıtların değişmez.':failText||(inFlight?'Güncelleniyor…':count?count+' okunmamış bildirim':'Tüm bildirimler okundu.');
  note.classList.toggle('warn',!!failText&&!preview);
  const body=visible.map(n=>{
   const due=n.kind==='term',tone=due?'term':n.state==='pending'?'fresh':'history';
   const extra=n.state==='closed'?' · İşlem yapılmadı':'';
   const detail=(BB.tenant?'':n.name+' · ')+plans[n.plan]+extra;
   const link=BB.tenant?'Aboneliğime git':'İşletmeyi aç';
   return '<article class="sub-row '+tone+(n.read?' seen':'')+'" data-key="'+E(n.id)+'"><small>'+
    (n.read?'Okundu':'● Yeni')+' · '+(due?'Son gün ':'')+E(date(n.day))+'</small><h3>'+E(noticeTitle(n))+'</h3><p>'+E(detail)+'</p><div>'+
    (preview?'':'<button type="button" data-jump>'+link+'</button>')+(n.read?'':'<button type="button" data-seen>Okudum</button>')+'</div></article>';
  }).join('')||'<div class="sub-empty"><b>'+(failText&&!preview?'Bildirimlere ulaşılamadı':onlyNew?'Okunmamış bildirim yok':'Henüz bildirim yok')+'</b><p>'+
   (failText&&!preview?'Bağlantını kontrol edip yenile.':onlyNew?'Tümünü görmek için filtreyi kapat.':'Paket talepleri ve yaklaşan bitiş tarihleri burada görünecek.')+'</p></div>';
  if(feedHTML!==body){feed.innerHTML=body;feedHTML=body}
 }
 async function updateFeed(ids=[]){
  if(!pollTimer)return;
  if(inFlight){queued=true;for(const id of ids)pendingReads.add(id);return}
  inFlight=true;const token=feedEpoch,ep=epoch();pollTime=Date.now();
  const current=()=>token===feedEpoch&&ep===epoch();
  paintFeed();
  try{
   let r;
   do{
    r=await rpc('bb_subscription_notices',{seen:ids.splice(0,500)});
    if(!current())return;
    if(!Array.isArray(r?.items)||!r.today)throw Error('NO_FEED');
   }while(ids.length);
   notices=r.items;feedDay=r.today;failText='';
   if(!BB.tenant){
    const n=notices.filter(x=>x.state==='pending').length;
    $('rq-badge').textContent=n;$('rq-badge').hidden=!n;
   }
  }catch(err){
   if(!current())return;
   if(err.message==='FORBIDDEN'){resetInbox();return}
   failText=notices.length?'Güncellenemedi. Son alınan liste gösteriliyor.':'Bildirimler alınamadı.';
  }finally{
   if(current()){
    inFlight=false;paintFeed();
    if(queued){queued=false;const next=Array.from(pendingReads);pendingReads.clear();updateFeed(next)}
   }
  }
 }
 function startInbox(){
  support?.start();
  bell.hidden=false;
  if(!pollTimer)pollTimer=setInterval(()=>{if(!document.hidden)updateFeed()},60000);
  updateFeed();
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pollTimer&&Date.now()-pollTime>15000)updateFeed()});
 bell.onclick=()=>{
  if(!pollTimer)return;
  preview=onlyNew=false;inbox.showModal();paintFeed();feed.scrollTop=0;
  if(failText||Date.now()-pollTime>5000)updateFeed();
 };
 $('sub-close').onclick=()=>inbox.close();
 inbox.onclose=()=>{sample=[];preview=false;feed.replaceChildren();feedHTML=''};
 unread.onclick=()=>{onlyNew=!onlyNew;paintFeed();feed.scrollTop=0};
 sync.onclick=()=>updateFeed();
 function seeRows(rows){
  if(preview){rows.forEach(n=>n.read=true);paintFeed();return}
  if(rows.length)updateFeed(rows.map(n=>n.id));
 }
 mark.onclick=()=>seeRows((preview?sample:notices).filter(n=>!n.read));
 demo.onclick=()=>{
  preview=!preview;onlyNew=false;
  const d=feedDay||today||new Date().toISOString().slice(0,10);
  sample=[
   {id:'sample1',day:d,plan:'pro',name:'Örnek Kafe',state:'pending',kind:'switch'},
   {id:'sample2',day:plusDays(d,3),plan:'premium',name:'Örnek Kafe',state:'due',kind:'term',days:3,trial:true},
   {id:'sample3',day:plusDays(d,-3),plan:'premium',name:'Örnek Kafe',state:'completed',kind:'renew',read:true}
  ];
  paintFeed();feed.scrollTop=0;
 };
 feed.onclick=async e=>{
  const b=e.target.closest('button'),row=b?.closest('[data-key]');
  if(!row)return;
  const n=(preview?sample:notices).find(x=>x.id===row.dataset.key);if(!n)return;
  if(b.hasAttribute('data-seen')){seeRows([n]);return}
  if(preview||!b.hasAttribute('data-jump'))return;
  if(busy||sending){note.textContent='İşlem tamamlanınca tekrar dene.';return}
  if(!n.read)seeRows([n]);
  inbox.close();
  if(BB.tenant){
   const ep=epoch();document.querySelector('button[data-tab="overview"]').click();await myPlan();
   if(ep!==epoch()||$('my-receipts').hidden)return;
   $('my-receipts').open=true;$('my-receipts').scrollIntoView({block:'center'});
  }else if(allowed){
   destination=n.slug;search.value=n.slug;filter.value='';renderCards();nav.click();
  }
 };
 function focusDestination(){
  if(!destination)return;
  const target=Array.from(list.children).find(el=>el.dataset.slug===destination);
  destination='';
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'})}
 }
 const pending=x=>x?.request?.state==='pending',switching=x=>pending(x)&&x.request.kind==='switch';
 const reqPanel=$('customer-request'),rqKind=$('request-kind'),rqPlan=$('request-plan'),rqAction=$('request-action');
 const reqTitle=q=>plans[q.plan]+(q.kind==='switch'?' · Paket değişikliği':' · 30 günlük yenileme');
 let lastPlan=null,sending=false;
 function explainRequest(){
  if(!lastPlan)return;
  const change=rqKind.value==='switch',open=pending(lastPlan);
  for(const o of rqPlan.options)o.disabled=change&&o.value===lastPlan.plan;
  if(change&&rqPlan.value===lastPlan.plan)rqPlan.value=Array.from(rqPlan.options).find(o=>!o.disabled).value;
  $('rq-explain').textContent=open?'Talep sonuçlanana kadar mevcut paketin geçerli. Değiştirmek istersen önce talebi geri çek.':
   descriptions[rqPlan.value]+(change?' Onaylanırsa paket hemen değişir. Ücret ve son gün korunur.':' Ödeme onaylandığında seçtiğin paket başlar ve 30 gün eklenir.')+' Talep gönderirken ödeme alınmaz.';
  rqAction.textContent=open?'Talebi geri çek':change?'Paket değişikliği iste':'Yenileme talebi gönder';
 }
 rqKind.onchange=rqPlan.onchange=explainRequest;
 function showRequest(r){
  lastPlan=r;
  const q=r.request,open=pending(r);
  const notes={withdrawn:'Geri çekildi',closed:'İşlem yapılmadan kapatıldı',completed:'Tamamlandı',reversed:'Geri alındı',pending:'İncelemede'};
  $('rq-state').hidden=!q;$('rq-state').textContent=notes[q?.state]||'';
  $('request-note').textContent=q?date(q.day)+' · '+reqTitle(q):'Mevcut paketin '+plans[r.plan]+'.';
  rqKind.value=switching(r)?'switch':'ask';rqPlan.value=open?q.plan:r.plan;
  $('request-select').hidden=open;rqAction.classList.toggle('primary',!open);
  rqKind.disabled=rqPlan.disabled=rqAction.disabled=sending;
  reqPanel.hidden=false;explainRequest();
 }
 rqAction.onclick=async()=>{
  if(!BB.tenant||!lastPlan||sending)return;
  const q=lastPlan.request,open=pending(lastPlan),p=rqPlan.value,op=open?'withdraw':rqKind.value;
  if(!confirm(open?'Talebini geri çekmek istiyor musun?':reqTitle({plan:p,kind:op})+' talebin yönetime iletilsin mi? Ödeme alınmaz.'))return;
  const ep=epoch();sending=true;rev++;rqAction.disabled=rqPlan.disabled=rqKind.disabled=true;
  $('request-note').textContent='Talep güncelleniyor…';
  try{
   const r=await rpc('bb_request_renewal',{op,data:open?{id:q.id}:{plan:p,previous:q?.id||null}});
   if(ep!==epoch())return;
   if(!r?.request?.id)throw Error('REQUEST');
   displayPlan(r);
  }catch{
   if(ep===epoch()){
    lastPlan=null;$('request-note').textContent='Talebin durumu doğrulanamadı. Paneli yenileyerek kontrol et.';
    $('rq-state').hidden=true;$('rq-explain').textContent='';
   }
  }finally{
   if(ep===epoch()){sending=false;rqAction.disabled=rqKind.disabled=rqPlan.disabled=!lastPlan}
  }
 };
 function requestLabel(x){
  if(!pending(x))return '';
  const change=switching(x),ready=change&&active(x)&&x.request.plan!==x.plan;
  const note=change?(ready?'Onaylandığında ücret ve son gün korunur.':'Paket değişikliği için işletmenin etkin, aboneliğin geçerli ve paketlerin farklı olması gerekir.'):'Ödemeyi aldıktan sonra “Tahsil et ve uzat” ile tamamla.';
  return '<div class="pending-row"><div><b>'+reqTitle(x.request)+'</b><small>'+date(x.request.day)+' · '+note+'</small></div>'+
   (ready?'<button class="primary" data-approve-switch>Paketi değiştir</button>':'')+
   '<button type="button" data-dismiss-renewal>Talebi kapat</button></div>';
 }
 async function myPlan(){
  if(sending)return;
  const ep=epoch(),seq=++rev;
  try{
   const r=await rpc('bb_my_license',{});
   if(ep!==epoch()||seq!==rev)return;
   displayPlan(r);
  }catch{
   if(ep!==epoch()||seq!==rev)return;
   lastPlan=null;reqPanel.hidden=true;$('my-receipts').hidden=true;$('my-receipts-list').replaceChildren();level=1;lockTabs();$('license-summary').textContent='Paket doğrulanamadı. Paneli yenileyin.';
  }
  $('license-summary').hidden=false;
 }
 function displayPlan(r){
   if(!Object.hasOwn(plans,r?.plan)||![1,2,3].includes(r.level))throw Error('PLAN');
   level=r.level;lockTabs();
   const history=Array.isArray(r.recent)?r.recent:[];
   $('my-receipts-list').innerHTML='<p>'+(r.trial?'Deneme süresi boyunca ücret alınmaz.':'Aylık ücret '+money(r.fee||0))+' Otomatik kart tahsilatı yok.</p>'+
    (history.length?'<small>Son beş geçerli ödeme</small>'+history.map(h=>'<div><span>'+E(date(h.paid))+(h.renewed?' · '+E(date(h.renewed))+' tarihine kadar':'')+'</span><b>'+money(h.amount)+'</b></div>').join(''):'<p>Henüz geçerli tahsilat yok.</p>');
   startInbox();showRequest(r);$('my-receipts').hidden=false;
   $('license-summary').textContent=plans[r.plan]+(r.trial?' · Ücretsiz deneme':'')+' · Son gün '+date(r.ends)+' · '+r.remaining+' gün kaldı';
 }
 function renderCards(){
  const q=fold(search.value.trim()),f=filter.value;
  list.innerHTML=items.filter(x=>fold([x.name,x.email,x.slug,x.contact,x.category,plans[x.plan]].join(' ')).includes(q)&&(!f||(f==='requests'?pending(x):f==='soon'?soon(x):x.state===f))).map(x=>{
   const badge=labels[x.state]+(soon(x)?' · '+(x.remaining===1?'Son gün':x.remaining+' gün'):'');
   const buttons=active(x)?links.map(([name,file],i)=>'<div><a href="'+E(address(x.slug,file))+'" target="_blank" rel="noopener">'+name+' ↗</a><button type="button" data-copy="'+i+'" aria-label="'+name+' bağlantısını kopyala">Kopyala</button></div>').join(''):'';
   const details=x.original?'Süresiz':date(x.starts)+' – '+date(x.ends)+' · '+(x.trial?'Ücretsiz':money(x.fee)+' / ay');
   return '<article class="card venue-item" data-slug="'+E(x.slug)+'"><div class="venue-head"><div><h2>'+E(x.name)+'</h2><small>'+E(x.email)+' · '+E(x.slug)+'</small></div><span class="venue-pill '+(soon(x)?'soon':active(x)?'on':'')+'">'+badge+'</span></div>'+
    (x.contact?'<p>'+E(x.category)+' · '+E(x.contact)+'</p>':'')+
    '<div class="license-line"><b>'+plans[x.plan]+'</b><small>'+details+'</small></div>'+
    '<p>'+(!active(x)?'Menü ve panel erişimi kapalı.':x.orders?'Sipariş alımı açık':'Sipariş alımı kapalı')+'</p>'+
    requestLabel(x)+(x.original?'':'<div class="license-actions">'+(historyPanel?'<button type="button" data-history>Detay ve geçmiş</button>':'')+(!switching(x)&&x.active&&x.state!=='scheduled'?'<button class="primary" data-edit="renew">Tahsil et ve uzat</button>':'')+ (pending(x)?'':'<button data-edit="save">'+(x.state==='expired'?'Aboneliği yenile':'Aboneliği düzenle')+'</button><button data-edit="receipt">Tahsilat gir</button>')+'<button data-toggle class="'+(x.active?'venue-stop':'primary')+'">'+(x.active?'Askıya al':'Etkinleştir')+'</button></div>')+
    (buttons?'<div class="venue-actions">'+buttons+'</div>':'')+'</article>';
  }).join('')||'<p class="muted">Aramanızla eşleşen işletme yok.</p>';
 }
 function render(){
  const customers=items.filter(x=>!x.original),paid=items.filter(x=>x.state==='paid'),n=customers.filter(active).length;
  const collected=sum(receipts.filter(x=>!x.void),'amount');
  $('venue-count').textContent=customers.length+' müşteri · '+n+' erişime açık · '+(customers.length-n)+' erişime kapalı';
  const count=customers.filter(pending).length;
  $('renewal-pending-count').hidden=$('rq-badge').hidden=!count;$('rq-badge').textContent=count;
  $('renewal-pending-count').textContent=count+' abonelik talebi bekliyor · Göster';
  const rows=[['Aktif abonelik',paid.length,customers.filter(x=>x.state==='trial').length+' ücretsiz deneme'],['Aylık beklenen',sum(paid,'fee'),'Aktif sözleşmeler'],['Tahsil edilen',collected,period.split('-').reverse().join(' / ')],['7 gün içinde bitecek',customers.filter(soon).length,customers.filter(x=>x.state==='expired').length+' süresi dolan']];
  $('license-metrics').innerHTML=rows.map(([k,v,h])=>'<div><small>'+k+'</small><b>'+v+'</b><span>'+h+'</span></div>').join('');
  month.value=period;$('ledger-total').textContent=collected;
  const bySlug=new Map(items.map(x=>[x.slug,x.name]));
  ledger.innerHTML=receipts.map((r,i)=>'<div><span>'+E(bySlug.get(r.slug)||r.slug)+'<small>'+date(r.paid)+(r.renewal?' · '+E(methods[r.renewal.method])+' · '+E(plans[r.renewal.plan])+' · '+date(r.renewal.until)+' tarihine kadar':' · Sadece tahsilat')+'</small></span><strong>'+money(r.amount)+'</strong>'+(r.void?'<small>İptal edildi</small>':'<button type="button" data-void="'+i+'">Kaydı iptal et</button>')+'</div>').join('')||'<p>Bu ay için tahsilat kaydı yok.</p>';
  renderCards();
 }
 $('renewal-pending-count').onclick=()=>{filter.value='requests';search.value='';renderCards();filter.focus();filter.scrollIntoView({block:'center'})};
 function reset(){
  commercial?.reset();launch?.reset();sales?.reset();support?.reset();
  historyPanel?.reset();finance?.reset();
  resetInbox();
  lastPlan=null;sending=false;reqPanel.hidden=true;$('request-note').textContent=$('rq-explain').textContent=$('rq-state').textContent='';$('renewal-pending-count').hidden=$('rq-badge').hidden=true;$('renewal-pending-count').textContent=$('rq-badge').textContent='';
  if(cycle.open)cycle.close();clearCycle();cycleForm.reset();
  $('my-receipts').open=false;$('my-receipts').hidden=true;$('my-receipts-list').replaceChildren();$('renew-preview').replaceChildren();
  rev++;allowed=busy=false;nav.hidden=panel.hidden=form.hidden=true;list.replaceChildren();items=[];receipts=[];search.value=filter.value=month.value=period=today='';form.reset();form.querySelector('fieldset').disabled=false;$('venue-count').textContent='';info('');$('venue-url').textContent='';$('venue-new').textContent='+ İşletme ekle';
  if(dialog.open)dialog.close();editing=null;editor.reset();month.disabled=false;$('ledger').open=false;ledger.replaceChildren();$('license-metrics').replaceChildren();$('ledger-total').textContent=$('license-venue').textContent=$('license-summary').textContent='';$('license-summary').hidden=true;level=BB.tenant?1:3;lockTabs();
 }
 async function run(op='list',data={},initial=false){
  if(busy||BB.tenant||(!allowed&&!initial))return;
  const seq=++rev,ep=epoch();busy=true;form.querySelector('fieldset').disabled=month.disabled=$('license-save').disabled=true;
  info(op==='list'?'İşletmeler yükleniyor…':'Kaydediliyor…');$('license-error').textContent='';
  try{
   const r=await rpc('bb_subscriptions',{op,data:{...(period?{month:period}:{}),...data}});
   if(ep!==epoch()||seq!==rev)return;
   if(!Array.isArray(r?.items)||!r.items.some(x=>x.original)||!Array.isArray(r.receipts)||!r.today)throw Error('ACCESS');
   items=r.items;allowed=true;nav.hidden=false;$('cm-entry').hidden=!commercial;$('ob-link').hidden=!launch;$('sales-link').hidden=!sales;receipts=r.receipts;today=r.today;period=r.month;
   if(op==='create'){form.reset();form.hidden=true;$('venue-new').textContent='+ İşletme ekle';search.value=filter.value=''}
   if(op==='receipt'||op==='renew')$('ledger').open=true;
   if(dialog.open)dialog.close();
   if(filter.value==='requests'&&!items.some(pending))filter.value='';
   render();focusDestination();startInbox();info(({switch:'Paket değiştirildi. Ücret ve son gün korundu.',dismiss:'Talep kapatıldı. Tahsilat veya yenileme yapılmadı.',create:'İşletme oluşturuldu. 14 günlük deneme başladı.',suspend:'Erişim askıya alındı.',activate:'Askı kaldırıldı. Erişim abonelik tarihlerine göre belirlenir.',save:'Abonelik güncellendi.',receipt:'Tahsilat kaydedildi.',renew:'Tahsilat kaydedildi. Abonelik '+(data.until?date(data.until):'')+' tarihine kadar uzatıldı.',void:data.restore?'Tahsilat iptal edildi ve önceki aboneliğe dönüldü.':'Tahsilat iptal edildi. Abonelik değişmedi.'})[op]||'');
  }catch(err){
   if(ep!==epoch()||seq!==rev)return;
   if(initial||err.message==='FORBIDDEN'){reset();return}
   destination='';month.value=period;
   const message=errors[err.message]||'İşlem doğrulanamadı. Tekrar denemeden önce listeyi yenileyin.';
   info(message,true);if(dialog.open)$('license-error').textContent=message;
  }finally{if(seq===rev){busy=false;form.querySelector('fieldset').disabled=month.disabled=$('license-save').disabled=false}}
 }
 $('venue-new').onclick=()=>{if(busy)return;form.hidden=!form.hidden;$('venue-new').textContent=form.hidden?'+ İşletme ekle':'Formu kapat';if(!form.hidden){form.elements.business.focus();form.oninput()}};
 form.oninput=()=>{$('venue-url').textContent=address(form.elements.slug.value||'ornek-kafe')};
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const data={name:form.elements.business.value.trim(),slug:form.elements.slug.value.trim(),email:form.elements.email.value.trim()};
  if(!confirm(data.name+' için '+data.email+' hesabına işletme yöneticisi yetkisi verilsin mi?\n'+address(data.slug)))return;
  run('create',data);
 };
 function trialMode(){fee.disabled=trial.checked;if(trial.checked)fee.value='0'}
 function plusDays(s,n){
  const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
 }
 const renewPlan=$('renew-plan'),method=$('renew-method'),received=$('renew-received'),amountField=$('receipt-amount');
 // Isolated example. No session, storage, billing RPC or provider calls.
 const cycle=$('cycle-demo'),cycleForm=$('cycle-form'),output=$('cycle-output'),retry=$('cycle-retry'),change=$('cycle-change'),amountBox=$('cycle-amount');
 function clearCycle(){
  output.replaceChildren();retry.hidden=change.hidden=true;cycleForm.hidden=false;
  $('cycle-hint').hidden=false;amountBox.setCustomValidity('');
 }
 function runCycle(recover=false){
  const value=amountBox.value.trim().replace(',','.');
  if(!/^[0-9]{1,8}(?:[.][0-9]{1,2})?$/.test(value)||Number(value)<=0){
   amountBox.setCustomValidity('0,01 ile 99999999,99 arasında bir tutar gir. Binlik ayracı kullanma.');
   amountBox.reportValidity();return;
  }
  if(!cycleForm.checkValidity())return;
  const amount=Math.round(Number(value)*100),startDay=$('cycle-date').value;
  const mode=$('cycle-case').value,lines=[],settled=new Set();
  let paid=0,until='',state='Aktif',failed=false;
  function row(day,status,caption,tone){
   lines.push('<li class="'+tone+'"><div><b>'+status+'</b><small>'+date(day)+'</small></div><span>'+caption+'</span></li>');
  }
  function applyPayment(day,caption){
   if(settled.has(day)){
    row(day,'Tekrar bildirim yok sayıldı','Bu dönem zaten ödendi.','off');return;
   }
   settled.add(day);until=plusDays(day,29);paid+=amount;
   row(day,caption,money(amount/100)+' · Son gün '+date(until),'ok');
  }
  for(let i=0;i<3;i++){
   let day=plusDays(startDay,i*30+(mode==='late'&&i===2?3:0));
   if(i===1&&mode==='late'){
    row(day,'Ödeme bekleniyor','Örnek erişim üç gün kapalı kalır.','bad');
    day=plusDays(day,3);
   }
   if(i===1&&mode==='stop'){
    state='Sona erdi';row(day,'Yenileme iptal edildi','Yeni dönem ücreti alınmadı.','off');break;
   }
   if((i===1&&mode==='decline')||(i===0&&mode==='first')){
    row(day,'Ödeme reddedildi',i?'Süre uzatılmadı.':'Abonelik başlamadı.','bad');
    if(!recover){failed=true;state='Ödeme bekliyor';break}
    applyPayment(day,'Tekrar deneme başarılı');
   }else applyPayment(day,i?'Otomatik yenileme':'İlk ödeme');
   if(mode==='refund'&&i===1){
    paid-=amount;settled.delete(day);until=plusDays(day,-1);state='İade edildi';
    row(day,'Tam iade',money(amount/100)+' geri verildi. İkinci dönem geri alındı.','off');break;
   }
   if(mode==='duplicate'&&i===1)applyPayment(day,'Otomatik yenileme');
  }
  cycleForm.hidden=$('cycle-hint').hidden=true;
  output.innerHTML='<div class="cycle-stats"><small>'+plans[$('cycle-plan').value]+' · '+state+'</small><strong>'+money(paid/100)+'</strong><small>Örnek toplam · '+settled.size+' dönem</small></div><ol>'+lines.join('')+'</ol>'+
   '<p>'+(failed?'Aynı gün başarılı bir ödeme olursa ne değişeceğini görebilirsin.':state==='Aktif'?'Sıradaki örnek ödeme '+date(plusDays(until,1)):'Erişim '+date(until)+' gününün sonunda biter.')+'</p>';
  retry.hidden=!failed;change.hidden=false;cycle.scrollTop=0;
  output.focus({preventScroll:true});
 }
 $('cycle-open').onclick=()=>{
  if(!allowed||busy||BB.tenant)return;
  clearCycle();cycleForm.reset();$('cycle-date').value=today;cycle.showModal();cycle.scrollTop=0;
 };
 $('cycle-close').onclick=()=>cycle.close();
 cycle.onclose=()=>{clearCycle();cycleForm.reset()};
 amountBox.oninput=()=>amountBox.setCustomValidity('');
 cycleForm.onsubmit=e=>{e.preventDefault();if(!cycleForm.hidden)runCycle()};
 retry.onclick=()=>{if(!retry.hidden)runCycle(true)};
 change.onclick=()=>{clearCycle();cycle.scrollTop=0;$('cycle-case').focus({preventScroll:true})};
 function previewRenewal(){
  if(!editing?.renew)return;
  const x=editing.source;
  const note=x.trial&&x.ends>=today?'Deneme bugün ücretli pakete dönüşür. Kalan günler korunur.':x.ends<today?'Yeni dönem bugün başlar.':'Mevcut son güne 30 gün eklenir.';
  $('renew-preview').innerHTML='<small>'+(editing.test?'DENEME · KAYIT OLUŞMAZ':'YENİ SON GÜN')+'</small><strong>'+date(editing.until)+'</strong><p>'+note+' Seçilen paket hemen uygulanır. Girilen tutar yeni aylık ücret olur.</p><b>'+plans[renewPlan.value]+' · '+money(amountField.value||0)+' / ay</b>';
 }
 renewPlan.onchange=amountField.oninput=previewRenewal;
 $('renew-test').onclick=()=>{
  if(busy||!allowed||BB.tenant)return;
  edit({name:'Örnek Kafe',slug:'örnek kayıt',plan:'pro',trial:false,fee:0,starts:today,ends:plusDays(today,6)},'test');
 };
 function edit(x,op){
  const test=op==='test',renew=op==='renew'||test,pay=op==='receipt'||renew;
  editing={slug:x.slug,revision:x.version,op,id:pay&&!test?crypto.randomUUID():null,test,renew,source:x,until:renew?plusDays(x.ends<today?today:x.ends,x.ends<today?29:30):null};
  $('renew-fields').hidden=$('renew-fields').disabled=!renew;
  $('renew-ack').hidden=received.disabled=test;received.checked=false;
  $('receipt-help').textContent=test?'Bu örnekte istediğin tutarı dene. Veriler kaydedilmez ve ödeme alınmaz.':renew?'Sadece aldığın tam dönem ücretini yaz. Bu işlem banka veya kart ödemesi başlatmaz.':'Yalnızca aldığınız ödemeyi kaydedin. Kayıt, abonelik süresini değiştirmez.';
  $('license-save').textContent=test?'Sonucu göster':renew?'Tahsilatı kaydet ve 30 gün uzat':'Kaydet';
  const linked=op==='renew'&&pending(x);
  method.value=test?'transfer':'';renewPlan.value=linked?x.request.plan:x.plan;renewPlan.disabled=linked;
  if(linked)$('receipt-help').textContent='Talep edilen paket seçildi. Yalnızca tam ödemeyi aldıktan sonra onayla. Bu işlem karttan para çekmez.';
  $('license-error').textContent='';$('license-venue').textContent=x.name+' · '+x.slug;
  $('license-title').textContent=test?'Örnek yenileme':renew?'Tahsil et ve uzat':pay?'Tahsilat gir':'Aboneliği düzenle';
  $('receipt-fields').hidden=$('receipt-fields').disabled=!pay;$('plan-fields').hidden=$('plan-fields').disabled=pay;
  plan.value=x.plan;trial.checked=x.trial;fee.value=x.fee;start.value=x.starts;end.value=x.ends;
  $('receipt-amount').value=linked&&x.plan!==x.request.plan?'':x.fee||'';$('receipt-day').value=$('receipt-day').max=today;
  trialMode();plan.onchange();previewRenewal();dialog.showModal();dialog.scrollTop=0;
 }
 plan.onchange=()=>{$('plan-explain').textContent=descriptions[plan.value]};
 trial.onchange=trialMode;
 $('license-extend').onclick=()=>{
  const expired=!end.value||end.value<today;
  if(expired)start.value=today;
  const d=new Date((expired?today:end.value)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+(expired?29:30));end.value=d.toISOString().slice(0,10);
 };
 $('license-close').onclick=()=>dialog.close();
 editor.onsubmit=e=>{
  e.preventDefault();if(!editing||busy)return;
  const {slug,op,id,revision}=editing;
  if(op==='save'){
   if(end.value<start.value){$('license-error').textContent='Son gün başlangıçtan önce olamaz.';return}
   if(!confirm(slug+' için abonelik değiştirilsin mi? '+(start.value>today||end.value<today?'Bu tarihler mevcut erişimi kapatır.':'')+(trial.checked?' Bu dönemde ücret alınmayacak.':'')))return;
   run(op,{slug,revision,plan:plan.value,trial:trial.checked,fee:trial.checked?'0':fee.value,starts:start.value,ends:end.value});
  }else{
   const amount=$('receipt-amount').value,paid=$('receipt-day').value;
   if(editing.test){
    $('renew-preview').innerHTML='<small>ÖRNEK TAMAMLANDI</small><strong>'+money(amount)+'</strong><p>'+plans[renewPlan.value]+' paketi için '+methods[method.value]+' ile tahsilat kaydedilseydi son gün '+date(editing.until)+' olurdu. Hiçbir kayıt oluşturulmadı.</p>';
    $('renew-preview').scrollIntoView({block:'nearest'});return;
   }
   if(op==='renew'){
    const until=editing.until;
    const change=editing.source.plan!==renewPlan.value?' Paket bugün değişir.':'';
    if(confirm(slug+' · '+date(paid)+' · '+methods[method.value]+' ile alınan '+money(amount)+' kaydedilsin mi? '+plans[renewPlan.value]+' paketi '+date(until)+' tarihine kadar geçerli olacak.'+change+' Karttan para çekilmez.'))run(op,{slug,revision,id,paid,amount,month:paid.slice(0,7),today,until,request:pending(editing.source)?editing.source.request.id:null,plan:renewPlan.value,received:received.checked,method:method.value});
    return;
   }
   if(confirm(slug+' · '+date(paid)+' tarihinde alınan '+money(amount)+' kaydedilsin mi?'))run(op,{slug,revision,id,paid,amount,month:paid.slice(0,7)});
  }
 };
 $('venue-refresh').onclick=()=>run();search.oninput=filter.onchange=renderCards;
 month.onchange=()=>{if(month.value&&month.validity.valid)run('list',{month:month.value});else month.value=period};
 ledger.onclick=e=>{
  const b=e.target.closest('[data-void]');if(!b||busy)return;
  const r=receipts[+b.dataset.void],x=items.find(v=>v.slug===r.slug);
  if(!x)return;
  const restore=!!r.renewal&&r.renewal.revision===x.version;
  const notice=restore?' Önceki aboneliğe dönülecek. Erişim süresi kısalabilir veya sona erebilir.':r.renewal?' Sonraki işlemler nedeniyle abonelik süresi korunacak. Gerekirse ayrıca düzenleyin.':' Abonelik süresi değişmez.';
  if(confirm(x.name+' · '+date(r.paid)+' tarihli '+money(r.amount)+' kaydı iptal edilsin mi?'+notice+' Bankadan iade yapılmaz.'))run('void',{id:r.id,slug:r.slug,revision:x.version,restore});
 };
 list.onclick=async e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const x=items.find(i=>i.slug===b.closest('article').dataset.slug);if(!x)return;
  if(!x.original&&b.hasAttribute('data-history'))return historyPanel?.open(x);
  if(b.hasAttribute('data-copy')){
   const url=address(x.slug,links[+b.dataset.copy][1]),ep=epoch();
   try{await navigator.clipboard.writeText(url);if(ep===epoch())info(x.name+' bağlantısı kopyalandı.')}catch{if(ep===epoch())info(url)}
  }else if(!x.original&&b.hasAttribute('data-dismiss-renewal')&&pending(x)){
   if(confirm(x.name+' için '+reqTitle(x.request)+' talebi kapatılsın mı? Ödeme ve abonelik değişmez.'))run('dismiss',{slug:x.slug,revision:x.version,request:x.request.id});
  }else if(!x.original&&b.hasAttribute('data-approve-switch')&&switching(x)&&active(x)){
   if(confirm(x.name+' için '+plans[x.plan]+' yerine '+plans[x.request.plan]+' hemen etkinleştirilsin mi? '+descriptions[x.request.plan]+' Ücret ve son gün korunur. Ödeme alınmaz.'))run('switch',{slug:x.slug,revision:x.version,request:x.request.id,plan:x.request.plan,today});
  }else if(!x.original&&b.dataset.edit)edit(x,b.dataset.edit);
  else if(!x.original&&b.hasAttribute('data-toggle')&&confirm(x.name+(x.active?' için menü, yönetim, personel ve sipariş erişimi durdurulsun mu? Kayıtlar korunur.':' yeniden etkinleştirilsin mi? Abonelik geçerliyse önceki sipariş ayarı kullanılacak.'))){
   run(x.active?'suspend':'activate',{slug:x.slug,revision:x.revision});
  }
 };
 $('setup-link').hidden=!!BB.tenant;
 $('setup-copy').onclick=async()=>{
  if(!allowed||BB.tenant)return;
  const url=new URL('kurulum.html',location.href).href,ep=epoch();
  try{await navigator.clipboard.writeText(url);if(ep===epoch())info('Kurulum bağlantısı kopyalandı.')}
  catch{if(ep===epoch())info(url)}
 };
 lockTabs();
 return {reset,canOpen,probe:()=>BB.tenant?myPlan():run('list',{},true),load:()=>run()};
};
