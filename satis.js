'use strict';
window.setupSales=({$,rpc,epoch,E,plans,money,date,canView,prepare})=>{
 const box=$('sales-box'),root=$('sales-content'),status=$('sales-status');
 const quote=window.setupQuote?.({$,E,plans,date,canView});
 const stages={new:'Yeni',contact:'Görüşülüyor',demo:'Demo',offer:'Teklif verildi',won:'Kazanıldı',lost:'Kaybedildi'};
 const filters={all:'Tüm aşamalar',active:'Açık adaylar',due:'Takip zamanı gelenler',...stages};
 const kinds={note:'Not',call:'Telefon',meeting:'Toplantı',email:'E-posta',visit:'Ziyaret'};
 const packages={'':'Paket seçilmedi',...plans};
 const stamp=s=>new Date(s).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
 const options=(d,v)=>Object.entries(d).map(([k,n])=>'<option value="'+k+'"'+(v===k?' selected':'')+'>'+E(n)+'</option>').join('');
 const btn=(act,label,cls='')=>'<button type="button" class="'+cls+'" data-sales="'+act+'">'+label+'</button>';
 const chip=s=>'<span class="sl-chip '+E(s)+'">'+E(stages[s])+'</span>';
 const end=s=>s==='won'||s==='lost';
 const term=x=>E(packages[x.plan])+(x.amount==null?'':' · '+money(x.amount)+' / ay');
 const initial=()=>({filter:'all',query:'',page:0});
 let params=initial(),busy=false,seq=0,dirty=false,record=null,today='',demo=null;
 function tell(s=''){status.hidden=!s;status.textContent=s}
 function render(html){
  dirty=false;box.scrollTop=0;
  root.innerHTML=(demo?'<div class="sl-line sl-demo"><span>Örnek veriler · Değişiklikler kaydedilmez.</span>'+btn('live','Gerçek listeye dön')+'</div>':'')+html;
 }
 function clear(){
  quote?.reset();seq++;busy=dirty=false;record=demo=null;today='';params=initial();root.inert=false;root.replaceChildren();tell();
 }
 function reset(){
  $('sales-link').hidden=true;if(box.open)box.close();clear();
 }
 const leave=()=>!dirty||confirm('Kaydedilmemiş değişiklikler silinsin mi?');
 box.oncancel=e=>{if(!leave())e.preventDefault()};
 box.onclose=()=>{if(!box.open)clear()};
 $('sales-exit').onclick=()=>{if(leave())box.close()};
 $('sales-open').onclick=()=>{if(canView()&&!box.open){clear();box.showModal();list()}};

 // All sample operations stay in this dialog. The real API never receives sample data.
 function sample(){
  demo=new Map();const now=new Date(today+'T12:00:00Z');
  const day=i=>new Date(+now+i*86400000).toISOString().slice(0,10);
  for(const [business,stage,plan,amount,n,kind,note] of [
   ['Kıyı Kafe','offer','pro',850,-1,'call','İşletme sahibi menü örneğini görmek istiyor.'],
   ['Limon Bistro','demo','premium',null,0,'meeting','Masa siparişleri ve stok ekranını göster.'],
   ['Avlu Kahve','contact','basic',null,2,'visit','QR menü için fiyat istedi.'],
   ['Çınar Lokantası','won','premium',1450,null,'note','Teklif kabul edildi. Kurulum tarihi belirlenecek.']
  ]){
   const id=crypto.randomUUID(),follow=n===null?null:day(n);
   const lead={id,business,stage,plan,amount,follow,revision:1,contact:''};
   demo.set(id,{lead,history:[{...lead,kind,note,logged:day(-2)+'T11:30:00Z'}]});
  }
  list(initial());
 }
 function simulate(op,data){
  if(op==='list'){
   const all=Array.from(demo.values(),v=>v.lead),open=all.filter(x=>!end(x.stage)),due=open.filter(x=>x.follow&&x.follow<=today);
   const items=all.filter(x=>(data.filter==='all'||x.stage===data.filter||data.filter==='active'&&open.includes(x)||data.filter==='due'&&due.includes(x))&&
    (x.business+' '+x.contact).toLocaleLowerCase('tr-TR').includes(data.query.toLocaleLowerCase('tr-TR')))
    .sort((a,b)=>(a.follow||'z').localeCompare(b.follow||'z'));
   return {today,active:open.length,due:due.length,won:all.filter(x=>x.stage==='won').length,
    offers:all.reduce((s,x)=>s+(x.stage==='offer'?Number(x.amount):0),0),total:items.length,items:items.slice(data.page*12,data.page*12+12)};
  }
  if(op==='save'){
   const {kind,note,...lead}=data;lead.revision++;
   const h=demo.get(data.id)?.history||[];
   demo.set(lead.id,{lead,history:[{...lead,kind,note,logged:new Date()},...h]});
  }
  const doc=demo.get(data.id);
  return {today,lead:doc.lead,history:doc.history.filter(x=>!data.before||x.revision<data.before).slice(0,15)};
 }
 async function call(op,data,show){
  if(busy||!box.open||!canView())return;
  const n=++seq,ep=epoch(),valid=()=>n===seq&&ep===epoch()&&canView()&&box.open;
  busy=true;root.inert=true;tell(op==='save'?'Kaydediliyor…':'Yükleniyor…');
  try{
   const r=demo?simulate(op,data):await rpc('bb_sales',{op,data});
   if(!valid())return;
   if(!r?.today)throw Error('INVALID');
   today=r.today;tell();show(r);
  }catch(err){
   if(!valid())return;
   if(!root.childElementCount)render(btn('list','Tekrar dene'));
   tell(({FORBIDDEN:'Yetki doğrulanamadı. Paneli yenileyin.',INVALID_SALE:'İşletme adını, tutarı ve tarihi kontrol edin.',
    SALE_CHANGED:'Kayıt değişti. Notunuzu kopyalayıp listeden kartı yeniden açın.',SALE_MISSING:'Kart bulunamadı. Listeyi yenileyin.'})[err.message]||
    'İşlem doğrulanamadı. Tekrar kaydetmeden önce listeyi kontrol edin.');
  }finally{if(valid()){root.inert=false;busy=false}}
 }
 function follow(x){
  const d=x.follow;
  if(!d)return end(x.stage)?'Süreç kapandı':'Takip tarihi yok';
  return d<today?'<span class="sl-late">Gecikti · '+date(d)+'</span>':d===today?'<span class="sl-gold">Bugün</span>':date(d);
 }
 function list(p=params){
  call('list',p,r=>{
   if(!Array.isArray(r.items))throw Error();
   params=p;record=null;
   const stat=(k,label,v,color='')=>'<button type="button" data-stage="'+k+'" aria-pressed="'+(p.filter===k)+'"><small>'+label+'</small><strong class="'+color+'">'+v+'</strong></button>';
   const rows=r.items.map(x=>'<button type="button" data-lead="'+E(x.id)+'"><span class="sl-line"><strong>'+E(x.business)+'</strong>'+chip(x.stage)+'</span>'+
    '<small>'+term(x)+'</small><span class="sl-line"><span>'+follow(x)+'</span><span class="sl-gold">Kartı aç ›</span></span></button>').join('');
   render('<div class="sl-line"><h3>Aday işletmeler</h3><div class="sl-actions">'+(!demo?btn('sample','Örnekle dene'):'')+btn('new','+ Aday ekle','primary')+'</div></div>'+
    '<div class="sl-stats">'+stat('active','Açık aday',r.active)+stat('due','Bugün ve gecikenler',r.due,'sl-gold')+stat('offer','Açık teklifler / ay',money(r.offers))+stat('won','Kazanılan',r.won,'sl-green')+'</div>'+
    '<p class="sl-hint">Özet tüm adayları kapsar. Teklifler tahsilatlara eklenmez.</p>'+
    '<form id="sales-find"><input name="query" type="search" maxlength="100" placeholder="İşletme veya iletişim ara" aria-label="Aday ara" value="'+E(p.query)+'">'+
    '<select name="filter" aria-label="Satış aşaması">'+options(filters,p.filter)+'</select><button type="submit">Ara</button>'+btn('clear','Sıfırla')+'</form>'+
    (rows?'<div class="sl-grid">'+rows+'</div>':'<div class="sl-empty"><strong>'+(p.query||p.filter!=='all'?'Eşleşen aday yok':'Henüz aday yok')+'</strong><small>Yeni bir görüşmeyi kaydetmek için “Aday ekle”yi seçin.</small></div>')+
    '<div class="sl-line"><small>'+r.total+' kayıt · '+date(today)+'</small><div class="sl-actions">'+(p.page?btn('prev','‹ Önceki'):'')+((p.page+1)*12<r.total?btn('next','Sonraki ›'):'')+'</div></div>');
   const find=$('sales-find');find.elements.filter.onchange=()=>find.requestSubmit();
  });
 }
 function events(h,append=false){
  const log=$('sales-events');
  if(!append)log.replaceChildren();
  log.insertAdjacentHTML('beforeend',h.map(x=>'<li><div class="sl-line"><strong>'+E(kinds[x.kind])+'</strong>'+chip(x.stage)+'</div>'+
   '<time>'+stamp(x.logged)+'</time><small>'+term(x)+(x.follow?' · Takip '+date(x.follow):'')+'</small>'+(x.note?'<p>'+E(x.note)+'</p>':'')+'</li>').join(''));
  const last=h.at(-1)?.revision;
  $('sales-more').hidden=!(last>1);$('sales-more').dataset.before=last||0;
 }
 function shareLink(key){
  if(!/^[a-f0-9]{64}$/.test(key))return;
  const u=new URL('teklif.html',location.href);u.hash=key;
  const field=$('dq-url');field.value=u.href;$('dq-share').hidden=false;
  field.focus();field.select();
 }
 function showLinks(r,page=0){
  const area=$('dq-list');if(!area||!Array.isArray(r.items))return;
  const rows=r.items.slice(0,5).map(q=>{
   const expired=q.valid_until<r.today,off=!!q.revoked;
   const status=q.decision==='accepted'?'Kabul edildi':q.decision==='declined'?'Reddedildi':off?'İptal edildi':expired?'Süresi doldu':q.views?'Görüntülendi':'Yanıt bekleniyor';
   const active=!expired&&!off;
   return '<article><div class="sl-line"><strong>'+E(q.code)+'</strong><b class="'+(q.decision==='accepted'?'sl-green':'sl-gold')+'">'+status+'</b></div>'+
    '<small>'+E(plans[q.plan])+' · '+money(q.net/100)+' / ay · Son gün '+date(q.valid_until)+'</small>'+
    '<small>'+q.views+' görüntüleme'+(q.last_view?' · Son açılış '+stamp(q.last_view):'')+'</small>'+
    (q.decided?'<small>Yanıt '+stamp(q.decided)+(off?' · Bağlantı kapalı':expired?' · Süre doldu':'')+'</small>':'')+
    (active?'<div class="sl-actions" data-dqid="'+E(q.id)+'">'+(!q.decision?btn('dq-link','Bağlantıyı göster'):'')+btn('dq-revoke','Bağlantıyı kapat')+'</div>':'')+'</article>';
  }).join('');
  area.innerHTML=(rows||'<small>Henüz bağlantı oluşturulmadı.</small>')+
   '<div class="sl-actions" data-page="'+page+'">'+(page?btn('dq-prev','‹ Önceki'):'')+(r.items.length>5?btn('dq-next','Sonraki ›'):'')+'</div>';
  $('dq-share').hidden=true;$('dq-url').value='';
  if(r.token)shareLink(r.token);
  if(r.revision!==record.revision)tell('Kart değişti. Güncel aşamayı görmek için kartı yeniden yükleyin.');
 }
 async function digital(op,extra={}){
  if(!record?.revision||demo||busy||!canView()||!box.open)return;
  const ep=epoch(),id=++seq,lead=record.id;
  const valid=()=>id===seq&&ep===epoch()&&canView()&&box.open&&record?.id===lead;
  busy=true;root.inert=true;tell('Teklif kontrol ediliyor…');
  try{
   const r=await rpc('bb_quote_admin',{op,data:{lead,revision:record.revision,...extra}});
   if(!valid())return;
   root.inert=false;tell('');
   if(op==='link'){shareLink(r.token);return}
   if(r.card){today=r.today;edit(r.card);tell(op==='issue'?'Bağlantı hazır. Yalnızca yetkili alıcıyla paylaşın.':'Bağlantı kapatıldı.')}
   showLinks(r,extra.page);
  }catch(err){
   if(valid())tell(({SALE_CHANGED:'Kart değişti. Kartı yeniden yükleyin.',QUOTE_MISSING:'Bağlantı artık geçerli değil. Teklifleri yenileyin.',INVALID_QUOTE:'Teklif tarihi veya tutarı geçersiz. Kartı yenileyip tekrar deneyin.'})[err.message]||'İşlem doğrulanamadı. Tekrar denemeden önce kartı yeniden yükleyin.');
  }finally{if(valid()){root.inert=false;busy=false}}
 }
 function edit(doc){
  const x=record=doc?.lead||{id:crypto.randomUUID(),revision:0,business:'',contact:'',plan:'',stage:'new'};
  const won=x.stage==='won'&&!demo;
  render('<div class="sl-line">'+btn('list','‹ Adaylar')+'<strong>'+E(x.business||'Yeni aday')+'</strong>'+(quote?btn('quote','Teklif hazırla','sl-gold'):'')+'</div>'+
   '<div class="sl-split"><form id="sales-edit" autocomplete="off"><div class="sl-fields">'+
    '<label>İşletme adı<input required name="business" minlength="2" maxlength="48" value="'+E(x.business)+'"></label>'+
    '<label>İletişim (isteğe bağlı)<input name="contact" maxlength="160" placeholder="Telefon veya e-posta" value="'+E(x.contact)+'"></label>'+
    '<label>Aşama<select name="stage">'+options(stages,x.stage)+'</select></label>'+
    '<label>Paket<select name="plan">'+options(packages,x.plan)+'</select></label>'+
    '<label>Aylık teklif (₺)<input type="number" name="amount" min="0" max="99999999.99" step="0.01" inputmode="decimal" value="'+E(x.amount??'')+'"></label>'+
    '<label>Sonraki takip<input type="date" name="follow" min="2000-01-01" max="2099-12-31" value="'+E(x.follow||'')+'"></label>'+
    '<label class="sl-wide">Görüşme türü<select name="kind">'+options(kinds,'note')+'</select></label>'+
    '<label class="sl-wide">Yeni görüşme notu<textarea rows="3" name="note" maxlength="1500" placeholder="Neler konuşuldu? Sonraki adım ne?"></textarea></label>'+
    '<small class="sl-wide" id="sales-tip"></small><div class="sl-actions sl-wide"><button class="primary" type="submit">'+(demo?'Örneği güncelle':'Kaydet')+'</button></div></div></form>'+
   '<div>'+(won?'<div class="sl-demo">İşletme adı kurulum formuna aktarılır. Hesap açılmaz ve ödeme alınmaz.<br>'+btn('prepare','İşletme formunu hazırla')+'</div>':'')+
    (x.revision&&!demo?'<div class="dq-intro"><div class="sl-line"><strong>Dijital teklifler</strong>'+btn('dq-list','Bağlantıları gör')+'</div>'+
     '<div id="dq-share" hidden><label>Yalnızca yetkili alıcıyla paylaşın<input id="dq-url" type="text" readonly></label>'+btn('dq-copy','Bağlantıyı kopyala','primary')+'</div>'+
     '<div id="dq-list"></div>'+btn('dq-reload','Kartı yeniden yükle')+'</div>':'')+
    '<h4>Görüşme geçmişi</h4>'+(doc?'':'<p class="sl-hint">Kaydettiğiniz notlar ve teklifler burada tarih sırasıyla görünür. Şifre veya kart bilgisi eklemeyin.</p>')+
    '<ol id="sales-events"></ol><button type="button" id="sales-more" hidden data-sales="more">Önceki kayıtlar</button></div></div>');
  const form=$('sales-edit'),el=form.elements;
  function adjust(){
   const closed=end(el.stage.value);
   el.follow.disabled=closed;el.amount.required=el.stage.value==='offer';
   $('sales-tip').textContent=closed?'Kaydedince takip tarihi kaldırılır. Hesap açılmaz ve ödeme alınmaz.':'Takipler panelde gösterilir. Müşteriye mesaj gönderilmez.';
  }
  el.stage.onchange=adjust;adjust();form.oninput=()=>{dirty=true;tell()};
  if(doc)events(doc.history);
 }
 root.onsubmit=e=>{
  e.preventDefault();if(busy||!canView())return;
  const data=Object.fromEntries(new FormData(e.target));
  if(e.target.id==='sales-find')return list({...data,page:0});
  data.business=data.business.trim();
  if(data.business.length<2)return tell('İşletme adı en az iki karakter olmalı.');
  data.amount=data.amount===''?null:Number(data.amount);data.follow=data.follow||null;
  call('save',{...data,id:record.id,revision:record.revision},r=>{
   params=initial();edit(r);tell(demo?'Örnek güncellendi.':'Kaydedildi. Görüşme geçmişi güncellendi.');
  });
 };
 root.onclick=e=>{
  const b=e.target.closest('button[type="button"]');
  if(!b||busy||!canView())return;
  if(b.dataset.stage)return list({...initial(),filter:b.dataset.stage});
  if(b.dataset.lead)return call('view',{id:b.dataset.lead},edit);
  switch(b.dataset.sales){
   case 'clear':list(initial());break;
   case 'list':if(leave())list();break;
   case 'next':list({...params,page:params.page+1});break;
   case 'prev':list({...params,page:params.page-1});break;
   case 'new':tell();edit();break;
   case 'more':call('view',{id:record.id,before:Number(b.dataset.before)},r=>events(r.history,true));break;
   case 'sample':sample();break;
   case 'live':if(leave()){demo=null;params=initial();root.replaceChildren();record=null;dirty=false;list()}break;
   case 'quote':{
    const form=$('sales-edit'),el=form.elements;
    const business=el.business.value.trim();
    if(business.length<2){tell('Önce işletme adını girin.');el.business.focus();return}
    const issue=record.revision&&!demo&&!dirty&&!end(record.stage)?data=>digital('issue',data):null;
    quote.open({business,issue,plan:el.plan.value,amount:el.amount.value,today,sample:!!demo},(plan,net,line)=>{
     if(!canView()||!box.open||!form.isConnected)return false;
     const notes=[el.note.value.trim(),line].filter(Boolean).join('\n');
     if(notes.length>el.note.maxLength)return false;
     el.plan.value=plan;el.amount.value=net;el.note.value=notes;
     dirty=true;tell('Paket, net tutar ve teklif özeti karta aktarıldı. Kalıcı olması için kartı kaydedin.');
     return true;
    });break;
   }
   case 'dq-list':digital('list');break;
   case 'dq-prev':case 'dq-next':digital('list',{page:Number(b.parentElement.dataset.page)+(b.dataset.sales==='dq-prev'?-1:1)});break;
   case 'dq-reload':if(!demo&&leave())call('view',{id:record.id},r=>{edit(r);queueMicrotask(()=>digital('list'))});break;
   case 'dq-link':digital('link',{id:b.parentElement.dataset.dqid});break;
   case 'dq-revoke':
    if(dirty){tell('Önce karttaki değişiklikleri kaydedin.');return}
    if(confirm('Bu bağlantı kapatılsın mı? Yanıt bekleyen kart Görüşülüyor aşamasına döner. Önceki yanıtlar korunur.'))digital('revoke',{id:b.parentElement.dataset.dqid});
    break;
   case 'dq-copy':{
    const input=$('dq-url');input.select();
    const later=t=>{if(input.isConnected&&box.open)tell(t)};
    if(navigator.clipboard)navigator.clipboard.writeText(input.value).then(()=>later('Bağlantı kopyalandı.'),()=>later('Seçili bağlantıyı elle kopyalayın.'));
    else later('Seçili bağlantıyı elle kopyalayın.');break;
   }
   case 'prepare':
    if(demo||record?.stage!=='won')return;
    if(dirty)return tell('Önce değişiklikleri kaydedin.');
    if(prepare(record.business)){box.close();$('venue-create').scrollIntoView({block:'center'});$('venue-create').elements.slug.focus({preventScroll:true})}
    break;
  }
 };
 return {reset};
};
