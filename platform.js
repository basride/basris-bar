'use strict';
window.setupPlatform=({$,rpc,epoch,E})=>{
 const panel=$('venues'),nav=$('venue-nav'),form=$('venue-create'),list=$('venue-list'),msg=$('venue-msg'),search=$('venue-search'),filter=$('venue-filter');
 const dialog=$('license-dialog'),editor=$('license-form'),month=$('ledger-month'),ledger=$('ledger-lines'),plan=$('license-plan'),trial=$('license-trial'),fee=$('license-fee'),start=$('license-start'),end=$('license-end');
 const plans={basic:'Başlangıç',pro:'Profesyonel',premium:'Premium'};
 const descriptions={basic:'Menü, masalar, personel, siparişler ve temel raporlar. Stok takibi durur.',pro:'Başlangıç özelliklerine ek olarak stok ve maliyet yönetimi.',premium:'Profesyonel özelliklerine ek olarak akıllı satış analizi.'};
 const labels={trial:'Deneme',paid:'Aktif abonelik',expired:'Süresi doldu',scheduled:'Başlamadı',suspended:'Askıda',root:'Ana işletme'};
 const errors={VENUE_TAKEN:'Bu bağlantı adı kullanımda.',VENUE_ACCOUNT:'Doğrulanmış ve aktif bir giriş hesabı bulunamadı.',VENUE_ASSIGNED:'Bu hesap başka bir işletmeye veya personele bağlı.',VENUE_INVALID:'İşletme adı, bağlantı adı ve e-postayı kontrol edin.',VENUE_STALE:'Bu kayıt değişmiş. Listeyi yenileyin.',LICENSE_INVALID:'Paket, tarih ve ücret bilgilerini kontrol edin.',LICENSE_STALE:'Bu kayıt değişmiş. Listeyi yenileyin.',RECEIPT_INVALID:'Ödeme tarihi ve tutarını kontrol edin.'};
 const links=[['Menü','./'],['Yönetim','yonetim.html'],['Personel','personel.html']];
 const money=n=>Number(n).toLocaleString('tr-TR',{minimumFractionDigits:0,maximumFractionDigits:2})+' ₺';
 const sum=(rows,key)=>money(rows.reduce((n,x)=>n+Math.round(Number(x[key])*100),0)/100);
 const date=s=>s.split('-').reverse().join('.');
 const fold=s=>s.toLocaleLowerCase('tr-TR');
 const active=x=>['trial','paid','root'].includes(x.state),soon=x=>!x.original&&active(x)&&x.remaining<=7;
 const address=(slug,file='./')=>{const url=new URL(file,location.href);if(slug!=='basris-bar')url.searchParams.set('isletme',slug);return url.href};
 let items=[],receipts=[],busy=false,rev=0,allowed=false,today='',editing=null,period='',level=BB.tenant?1:3;
 const info=(s,bad=false)=>{msg.textContent=s;msg.classList.toggle('bad',bad)};
 const required={inventory:2,analytics:3};
 const canOpen=id=>!(id in required)||level>=required[id];
 function lockTabs(){
  for(const [id,min] of Object.entries(required)){
   const b=document.querySelector('button[data-tab="'+id+'"]');
   b.disabled=level<min;b.title=b.disabled?(min===2?'Profesyonel veya Premium paketi gerekir':'Premium paketi gerekir'):'';
  }
 }
 async function myPlan(){
  const ep=epoch(),seq=++rev;
  try{
   const r=await rpc('bb_my_license',{});
   if(ep!==epoch()||seq!==rev)return;
   if(!Object.hasOwn(plans,r?.plan)||![1,2,3].includes(r.level))throw Error('PLAN');
   level=r.level;lockTabs();
   $('license-summary').textContent=plans[r.plan]+(r.trial?' · Ücretsiz deneme':'')+' · Son gün '+date(r.ends)+' · '+r.remaining+' gün kaldı';
  }catch{
   if(ep!==epoch()||seq!==rev)return;
   level=1;lockTabs();$('license-summary').textContent='Paket doğrulanamadı. Paneli yenileyin.';
  }
  $('license-summary').hidden=false;
 }
 function renderCards(){
  const q=fold(search.value.trim()),f=filter.value;
  list.innerHTML=items.filter(x=>fold([x.name,x.email,x.slug,x.contact,x.category,plans[x.plan]].join(' ')).includes(q)&&(!f||(f==='soon'?soon(x):x.state===f))).map(x=>{
   const badge=labels[x.state]+(soon(x)?' · '+(x.remaining===1?'Son gün':x.remaining+' gün'):'');
   const buttons=active(x)?links.map(([name,file],i)=>'<div><a href="'+E(address(x.slug,file))+'" target="_blank" rel="noopener">'+name+' ↗</a><button type="button" data-copy="'+i+'" aria-label="'+name+' bağlantısını kopyala">Kopyala</button></div>').join(''):'';
   const details=x.original?'Süresiz':date(x.starts)+' – '+date(x.ends)+' · '+(x.trial?'Ücretsiz':money(x.fee)+' / ay');
   return '<article class="card venue-item" data-slug="'+E(x.slug)+'"><div class="venue-head"><div><h2>'+E(x.name)+'</h2><small>'+E(x.email)+' · '+E(x.slug)+'</small></div><span class="venue-pill '+(soon(x)?'soon':active(x)?'on':'')+'">'+badge+'</span></div>'+
    (x.contact?'<p>'+E(x.category)+' · '+E(x.contact)+'</p>':'')+
    '<div class="license-line"><b>'+plans[x.plan]+'</b><small>'+details+'</small></div>'+
    '<p>'+(!active(x)?'Menü ve panel erişimi kapalı.':x.orders?'Sipariş alımı açık':'Sipariş alımı kapalı')+'</p>'+
    (x.original?'':'<div class="license-actions"><button data-edit="save">'+(x.state==='expired'?'Aboneliği yenile':'Aboneliği düzenle')+'</button><button data-edit="receipt">Tahsilat gir</button><button data-toggle class="'+(x.active?'venue-stop':'primary')+'">'+(x.active?'Askıya al':'Etkinleştir')+'</button></div>')+
    (buttons?'<div class="venue-actions">'+buttons+'</div>':'')+'</article>';
  }).join('')||'<p class="muted">Aramanızla eşleşen işletme yok.</p>';
 }
 function render(){
  const customers=items.filter(x=>!x.original),paid=items.filter(x=>x.state==='paid'),n=customers.filter(active).length;
  const collected=sum(receipts.filter(x=>!x.void),'amount');
  $('venue-count').textContent=customers.length+' müşteri · '+n+' erişime açık · '+(customers.length-n)+' erişime kapalı';
  const rows=[['Aktif abonelik',paid.length,customers.filter(x=>x.state==='trial').length+' ücretsiz deneme'],['Aylık beklenen',sum(paid,'fee'),'Aktif sözleşmeler'],['Tahsil edilen',collected,period.split('-').reverse().join(' / ')],['7 gün içinde bitecek',customers.filter(soon).length,customers.filter(x=>x.state==='expired').length+' süresi dolan']];
  $('license-metrics').innerHTML=rows.map(([k,v,h])=>'<div><small>'+k+'</small><b>'+v+'</b><span>'+h+'</span></div>').join('');
  month.value=period;$('ledger-total').textContent=collected;
  const bySlug=new Map(items.map(x=>[x.slug,x.name]));
  ledger.innerHTML=receipts.map((r,i)=>'<div><span>'+E(bySlug.get(r.slug)||r.slug)+'<small>'+date(r.paid)+'</small></span><strong>'+money(r.amount)+'</strong>'+(r.void?'<small>İptal edildi</small>':'<button type="button" data-void="'+i+'">Kaydı iptal et</button>')+'</div>').join('')||'<p>Bu ay için tahsilat kaydı yok.</p>';
  renderCards();
 }
 function reset(){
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
   items=r.items;allowed=true;nav.hidden=false;receipts=r.receipts;today=r.today;period=r.month;
   if(op==='create'){form.reset();form.hidden=true;$('venue-new').textContent='+ İşletme ekle';search.value=filter.value=''}
   if(op==='receipt')$('ledger').open=true;
   if(dialog.open)dialog.close();
   render();info(({create:'İşletme oluşturuldu. 14 günlük deneme başladı.',suspend:'Erişim askıya alındı.',activate:'Askı kaldırıldı. Erişim abonelik tarihlerine göre belirlenir.',save:'Abonelik güncellendi.',receipt:'Tahsilat kaydedildi.',void:'Tahsilat kaydı iptal edildi.'})[op]||'');
  }catch(err){
   if(ep!==epoch()||seq!==rev)return;
   if(initial||err.message==='FORBIDDEN'){reset();return}
   month.value=period;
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
 function edit(x,op){
  const pay=op==='receipt';
  editing={slug:x.slug,revision:x.version,op,id:pay?crypto.randomUUID():null};
  $('license-error').textContent='';$('license-venue').textContent=x.name+' · '+x.slug;
  $('license-title').textContent=pay?'Tahsilat gir':'Aboneliği düzenle';
  $('receipt-fields').hidden=$('receipt-fields').disabled=!pay;$('plan-fields').hidden=$('plan-fields').disabled=pay;
  plan.value=x.plan;trial.checked=x.trial;fee.value=x.fee;start.value=x.starts;end.value=x.ends;
  $('receipt-amount').value=x.fee||'';$('receipt-day').value=$('receipt-day').max=today;
  trialMode();plan.onchange();dialog.showModal();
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
   if(confirm(slug+' · '+date(paid)+' tarihinde alınan '+money(amount)+' kaydedilsin mi?'))run(op,{slug,revision,id,paid,amount,month:paid.slice(0,7)});
  }
 };
 $('venue-refresh').onclick=()=>run();search.oninput=filter.onchange=renderCards;
 month.onchange=()=>{if(month.value&&month.validity.valid)run('list',{month:month.value});else month.value=period};
 ledger.onclick=e=>{
  const b=e.target.closest('[data-void]');if(!b||busy)return;
  const r=receipts[+b.dataset.void],x=items.find(v=>v.slug===r.slug);
  if(x&&confirm(x.name+' · '+date(r.paid)+' tarihli '+money(r.amount)+' kaydı iptal edilsin mi? Bankadan iade yapılmaz.'))run('void',{id:r.id,slug:r.slug,revision:x.version});
 };
 list.onclick=async e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const x=items.find(i=>i.slug===b.closest('article').dataset.slug);if(!x)return;
  if(b.hasAttribute('data-copy')){
   const url=address(x.slug,links[+b.dataset.copy][1]),ep=epoch();
   try{await navigator.clipboard.writeText(url);if(ep===epoch())info(x.name+' bağlantısı kopyalandı.')}catch{if(ep===epoch())info(url)}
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
