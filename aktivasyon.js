'use strict';
window.setupOnboarding=({$,rpc,epoch,E,plans,money,date,errors,address,canView,refresh})=>{
 const box=$('ob-box'),body=$('ob-content'),msg=$('ob-msg'),mode=$('ob-mode'),reload=$('ob-reload'),note=$('ob-note');
 let doc=null,example=false,busy=false,generation=0,filter='all',selected='',offer='',query='';
 const mistakes={SETUP_MENU:'Menü değişti. Yenileyip ürün ve fiyatları tekrar kontrol et.',SETUP_MATCH:'İşletme adı teklifle eşleşmiyor. Listeyi yenile.',SETUP_CHANGED:'Teklif değişti veya zaten bağlandı. Listeyi yenile.'};
 const sample=()=>({today:'2026-12-29',offers:[{name:'Defne Kafe',code:'T-ÖRNEK',plan:'pro',net:95000,day:'2026-12-29'}],
  items:[{name:'Liman Bistro',slug:'liman-bistro',plan:'premium',state:'trial',remaining:2,ends:'2026-12-30',products:18,tables:6,staff:0,orders:false,admin:true},
  {name:'Ada Kahve',slug:'ada-kahve',plan:'pro',state:'paid',ends:'2027-01-25',products:32,tables:8,staff:3,orders:true,reviewed:true,admin:true}]});
 const urgent=x=>x.state==='trial'&&x.remaining<=3;
 function period(x){
  const end=x.ends?date(x.ends):'';
  return ({suspended:'Askıda',expired:'Süre doldu · '+end,scheduled:'Başlangıç · '+(x.starts?date(x.starts):''),missing:'Abonelik yok',
   trial:'Deneme · '+(x.remaining===1?'Bugün son gün':x.remaining+' gün kaldı')+' · '+end,paid:'Aktif · '+end})[x.state];
 }
 function steps(x){
  return [[x.admin,'Yönetici',x.admin?'Hesap doğrulandı':'Yönetici hesabını doğrula.'],
   [['trial','paid'].includes(x.state),'Abonelik',plans[x.plan]?plans[x.plan]+' · '+period(x):period(x)],
   [x.products>0&&x.reviewed,'Menü',x.products?x.products+' ürün satışta'+(x.reviewed?' · Kontrol edildi':' · Ürünleri ve fiyatları kontrol et.'):'Satışa açık ürün ekle.'],
   [x.tables>0,'Masalar',x.tables?x.tables+' aktif masa':'En az bir masa aç.'],
   [x.staff>0,'Personel',x.staff?x.staff+' aktif personel':'Doğrulanmış bir çalışan ekle. Garson için aktif masa ata.'],
   [x.orders,'Sipariş alımı',x.orders?'Açık':'İşletme hazır olduğunda Ayarlar’dan sipariş alımını aç.']];
 }
 function progress(x){
  const list=steps(x),done=list.filter(s=>s[0]).length,total=list.length;
  return {done,total,ready:done===total,next:list.find(s=>!s[0])?.[1],rate:Math.round(done*100/total)};
 }
 const meter=({done,total,ready,next,rate})=>'<span class="ob-line"><b class="'+(ready?'ob-ok':'')+'">'+(ready?'Kullanıma hazır':'Sırada · '+E(next))+'</b><small>'+done+'/'+total+' · %'+rate+'</small></span><progress aria-label="Kurulum ilerlemesi" value="'+done+'" max="'+total+'"></progress>';
 const button=(id,label,key='',primary=false)=>'<button type="button" data-ob="'+id+'" data-key="'+E(key)+'" class="'+(primary?'primary':'')+'">'+E(label)+'</button>';
 function drawOffers(){
  return '<h3>Kurulum bekleyen teklifler · '+doc.offers.length+'</h3>'+(doc.offers.map(x=>'<div class="ob-row ob-line"><div><strong>'+E(x.name)+'</strong><p>'+E(x.code)+' · '+E(plans[x.plan])+' · '+money(x.net/100)+'</p><small>Kabul edildi · '+date(x.day)+'</small></div>'+button('offer','Kuruluma geç',x.code,true)+'</div>').join('')||'<p>Kabul edilen yeni dijital teklifler burada görünür.</p>');
 }
 function drawList(){
  const items=doc.items.filter(x=>(x.name+' '+x.slug+' '+(x.code||'')).toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'))&&
   (filter==='all'||(filter==='urgent'?urgent(x):progress(x).ready===(filter==='ready'))));
  $('ob-list').innerHTML=items.map(x=>'<button type="button" class="ob-row" data-ob="detail" data-key="'+E(x.slug)+'"><span class="ob-line"><strong>'+E(x.name||x.slug)+'</strong><span aria-hidden="true">↗</span></span><small class="'+(urgent(x)?'ob-warn':'')+'">'+E(period(x))+'</small>'+meter(progress(x))+'</button>').join('')||
    '<p>'+(doc.items.length?'Bu seçimle eşleşen işletme yok.':'Henüz müşteri işletmesi yok. Örnekle dene seçeneğiyle adımları inceleyebilirsin.')+'</p>';
 }
 function dashboard(){
  const count=doc.items.length,ready=doc.items.filter(x=>progress(x).ready).length,soon=doc.items.filter(urgent).length;
  body.innerHTML='<div class="ob-grid">'+[['all','İşletme',count],['pending','Hazırlanıyor',count-ready],['ready','Hazır',ready],['urgent','Son 3 gün',soon]].map(([id,name,n])=>'<button type="button" data-ob="filter" data-key="'+id+'" aria-pressed="'+(filter===id)+'"><b>'+n+'</b>'+name+'</button>').join('')+'</div>'+
   (filter==='all'?drawOffers():'')+'<h3>'+({all:'Tüm işletmeler',pending:'Kurulumu sürenler',ready:'Kullanıma hazır',urgent:'Denemesi bitmek üzere'})[filter]+'</h3><input id="ob-search" type="search" placeholder="İşletme veya teklif ara" aria-label="İşletme veya teklif ara" value="'+E(query)+'"><div id="ob-list"></div><p>Durumlar '+date(doc.today)+' itibarıyla gösterilir. Değişiklikleri görmek için Yenile’ye bas.</p>';
  $('ob-search').oninput=e=>{query=e.target.value;drawList()};drawList();
 }
 function detail(x){
  body.innerHTML=button('back','← Liste')+'<section class="ob-row"><h3>'+E(x.name)+'</h3><p>'+E(x.slug)+(x.code?' · '+E(x.code)+' · Teklif paketi '+E(plans[x.offerPlan]):'')+'</p>'+meter(progress(x))+'</section>'+
   steps(x).map(([ok,title,info],i)=>'<div class="ob-step"><span class="'+(ok?'ob-ok':'ob-warn')+'">'+(ok?'✓':'○')+'</span><div><b>'+title+'</b><p>'+E(info)+'</p>'+
   (i===2&&x.products?'<div class="ob-line">'+(example?'':'<a target="_blank" rel="noopener noreferrer" href="'+E(address(x.slug))+'">Menüyü incele ↗</a>')+button(x.reviewed?'undo':'review',x.reviewed?'Onayı geri al':'Menüyü onayla')+'</div>':'')+'</div></div>').join('')+
   '<p>Hazırlık göstergesi erişimi veya sipariş ayarını değiştirmez. Satıştaki ürünler değişirse menü tekrar kontrol edilir.</p>';
 }
 function setup(x){
  const matches=doc.items.filter(v=>!v.code&&v.name===x.name);
  body.innerHTML=button('back','← Liste')+'<h3>'+E(x.name)+'</h3><p>'+E(x.code)+' · '+E(plans[x.plan])+' · '+money(x.net/100)+'</p>'+
   (matches.length?'<section class="ob-row"><b>Aynı isimde işletme bulundu</b><p>Doğru bağlantı adını kontrol et. Eşleştirme mevcut hesabı ve deneme süresini korur.</p>'+matches.map(v=>button('link',v.slug+' ile eşleştir',v.slug)).join(' ')+'</section>':'')+
   '<form id="ob-create" class="ob-row"><b>Yeni işletme aç</b><p>Doğrulanmış, başka işletmeye bağlı olmayan bir hesap gerekir. 14 gün Premium denemesi başlar. Teklif paketi otomatik uygulanmaz, ödeme alınmaz.</p>'+
   '<label>Bağlantı adı<input name="slug" required minlength="3" maxlength="40" pattern="[a-z0-9](?:[a-z0-9]|-(?!-)){1,38}[a-z0-9]" placeholder="ornek-kafe" autocapitalize="none" title="3–40 karakter, küçük İngilizce harf, rakam veya tek tire" value="'+(example?'defne-kafe':'')+'"></label>'+
   '<label>Yönetici e-postası<input type="email" required name="email" maxlength="254" autocomplete="off" placeholder="yonetici@example.com" value="'+(example?'demo@example.test':'')+'" '+(example?'readonly':'')+'></label><button class="primary" type="submit">Denemeyi başlat</button></form>';
  $('ob-create').onsubmit=e=>{
   e.preventDefault();if(busy||!canView())return;
   const f=e.target.elements,slug=f.slug.value,email=f.email.value.trim();
   if(example){
    if(doc.items.some(v=>v.slug===slug))return status('Örnek bağlantı adı kullanımda.');
    doc.items.unshift({slug,name:x.name,code:x.code,offerPlan:x.plan,plan:'premium',state:'trial',ends:'2027-01-11',remaining:14,admin:true,products:24,tables:0,staff:0,orders:false});
    doc.offers=[];offer='';selected=slug;render();return;
   }
   if(confirm(x.name+' için '+email+' hesabına yönetici yetkisi verilip 14 günlük deneme başlatılsın mı?\n'+address(slug)))load('create',{code:x.code,slug,email});
  };
 }
 // Müşteri takibi
 let hub=false;
 const hubSample=()=>({today:'2026-12-29',sales:{leads:24,won:8,lost:4,due:3,pipeline:8200,linked:6,paid:4,quotes:15,accepted:7,declined:3},
  items:[{slug:'liman',name:'Liman Bistro',age:22,state:'trial',plan:'premium',remaining:2,ends:'2026-12-30',first:'2026-12-09',last:'2026-12-21',activity:'2026-12-26',idle:8,prior:35,week:0,days:0,now:0,served:0,waiting:1,log:[]},
   {slug:'ada',name:'Ada Kahve',age:45,state:'paid',plan:'pro',remaining:28,ends:'2027-01-25',first:'2026-11-15',last:'2026-12-29',activity:'2026-12-29',idle:0,prior:80,week:98,days:7,now:12,served:23200,waiting:0,log:[]}]});
 const pct=(n,d)=>d?'%'+Math.round(n*100/d):'—';
 function assess(x){
  const alerts=[],due=x.log[0]?.due,live=['trial','paid'].includes(x.state);
  if(due&&due<=doc.today)alerts.push('Takip · '+date(due));
  if(x.waiting)alerts.push(x.waiting+' destek talebi bekliyor');
  if(x.state==='expired')alerts.push('Süre doldu');
  if(live&&x.remaining<=3)alerts.push(period(x));
  if(live&&!x.first&&x.age>=3)alerts.push('İlk sipariş bekleniyor');
  if(live&&x.idle>=7)alerts.push(x.idle+' gündür sipariş yok');
  const drop=x.age>=14&&x.prior>=5&&x.week*2<=x.prior;
  if(live&&drop)alerts.push('Siparişler en az %50 azaldı');
  const score=!live||x.age<14||!x.first?null:Math.max(0,100-(x.idle>=7?55:x.idle>=3?25:0)-(drop?30:0)-(x.days<3?15:0));
  const label=score===null?(!live?'Pasif':x.first?'Veri birikiyor':'İlk sipariş yok'):score<50?'Riskli':score<80?'İzle':'Sağlıklı';
  return {alerts,score,label};
 }
 function hubView(){
  const s=doc.sales,x=doc.items.find(t=>t.slug===selected),fmt=d=>d?date(d):'—';
  if(x){
   const a=assess(x),last=x.log[0];
   body.innerHTML=button('back','← Liste')+'<section class="ob-row"><h3>'+E(x.name)+'</h3><p>'+E(x.slug)+' · '+E(plans[x.plan])+' · '+E(period(x))+'</p><b>'+a.label+' · '+(a.score??'—')+'/100</b><p class="ob-warn">'+E(a.alerts.join(' · '))+'</p>'+
    '<p>İlk sipariş · '+fmt(x.first)+'<br>Son sipariş · '+fmt(x.last)+'<br>Son sipariş veya personel işlemi · '+fmt(x.activity)+'</p><p>Bugün '+x.now+' sipariş. Son 7 tam günde '+x.week+' sipariş, '+x.days+' aktif gün. Önceki hafta '+x.prior+' sipariş.</p><b>Servis tutarı · '+money(x.served)+'</b><p>Son 7 tam günde açılıp servis edilen siparişler.</p></section>'+
    '<form id="gr-form" class="ob-row"><b>Takip planı</b><label>Görüşme notu<textarea required maxlength="480" rows="3" style="width:100%;min-width:0;resize:vertical"></textarea></label><label>Sonraki takip<input type="date" min="'+doc.today+'" value="'+(last?.due>=doc.today?last.due:'')+'"></label><p>Boş tarih mevcut hatırlatmayı kapatır. Notu sadece platform sahibi görür.</p><button class="primary">Kaydet</button></form><h3>Son 5 kayıt</h3>'+
    (x.log.map(t=>'<div class="ob-row"><small>'+fmt(t.date)+(t.due?' · Takip '+date(t.due):'')+'</small>'+E(t.note)+'</div>').join('')||'<p>Henüz not yok.</p>');
   $('gr-form').onsubmit=e=>{
    e.preventDefault();if(busy||!canView())return;
    const [n,d]=e.target.elements,value=n.value.trim(),due=d.value||null;
    if(!value){n.focus();return}
    const rev=last?.rev||0;
    if(!example)return load('save',{slug:x.slug,rev,note:value,due});
    x.log=[{rev:rev+1,note:value,date:doc.today,due},...x.log].slice(0,5);render();
   };
   return;
  }
  const rows=doc.items.map(t=>({...t,...assess(t)})).sort((a,b)=>b.alerts.length-a.alerts.length||(a.score??101)-(b.score??101));
  const match=(t,id)=>id==='all'||(id==='alerts'&&t.alerts.length)||(id==='risk'&&t.score!==null&&t.score<80)||(id==='first'&&!t.first);
  body.innerHTML='<div class="ob-grid">'+[['all','İşletme'],['alerts','Hatırlatma'],['risk','İzle / riskli'],['first','İlk sipariş yok']].map(([id,label])=>'<button data-ob="filter" data-key="'+id+'" aria-pressed="'+(filter===id)+'"><b>'+rows.filter(t=>match(t,id)).length+'</b>'+label+'</button>').join('')+'</div>'+
   '<details class="ob-row"><summary><strong>Satış dönüşümü · '+pct(s.won,s.won+s.lost)+'</strong></summary><p>Tüm dönem · '+s.leads+' aday, '+s.won+' kazanıldı, '+s.lost+' kaybedildi. Oran kapanan adaylar üzerinden hesaplanır.</p><p>Açık teklif tutarı · '+money(s.pipeline)+'</p><p>'+s.quotes+' dijital teklif · '+s.accepted+' kabul, '+s.declined+' ret. Yanıtlar içinde kabul oranı '+pct(s.accepted,s.accepted+s.declined)+'.</p><p>Teklife bağlı '+s.linked+' işletmeden '+s.paid+' tanesinde eşleştirme sonrası geçerli tahsilat var · '+pct(s.paid,s.linked)+'</p></details>'+
   (s.due?'<p class="ob-warn">Takip tarihi gelen satış adayı · '+s.due+'</p>':'')+
   (example?'':button('sales','Satış takibini aç'))+'<h3>İşletmeler · '+date(doc.today)+'</h3><input id="gr-search" placeholder="İşletme ara" aria-label="İşletme ara" value="'+E(query)+'"><div id="ob-list"></div>'+
   '<details><summary>Puan nasıl hesaplanıyor?</summary><p>Aktif abonelik veya denemede, ilk siparişten ve 14 günlük işletme geçmişinden sonra 100 puanla başlanır. 3–6 gün sipariş alınmadıysa 25, 7 gün ve üzerinde 55 puan düşülür. Son 7 tam günde 3 günden az sipariş varsa 15, önceki 7 günde en az 5 sipariş varken hacim en az yarıya düştüyse 30 puan düşülür. İptaller sayılmaz. 50 altı riskli, 50–79 izle, 80 ve üzeri sağlıklı. Puan abonelik iptali olasılığını göstermez.</p></details>';
  function list(){
   $('ob-list').innerHTML=rows.filter(t=>match(t,filter)&&(t.name+' '+t.slug).toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'))).map(t=>
    '<button class="ob-row" data-ob="detail" data-key="'+E(t.slug)+'"><span class="ob-line"><strong>'+E(t.name)+'</strong><span class="sl-chip '+(t.score>=80?'won':t.score===null?'':'offer')+'">'+t.label+(t.score===null?'':' · '+t.score)+'</span></span><small>7 gün · '+t.week+' sipariş · '+t.days+' aktif gün</small><small>Önceki hafta · '+t.prior+' sipariş</small><small class="ob-warn">'+E(t.alerts.join(' · '))+'</small>'+(t.log[0]?.due>doc.today?'<small>Takip · '+date(t.log[0].due)+'</small>':'')+'</button>').join('')||'<p>Bu listede işletme yok.</p>';
  }
  $('gr-search').oninput=e=>{query=e.target.value;list()};list();
 }
 function status(s=''){msg.textContent=s;msg.hidden=!s}
 function render(){
  mode.textContent=example?'Gerçek verilere dön':'Örnekle dene';note.hidden=!example;reload.hidden=example;
  note.textContent=example?'Örnek ekran · Değişiklikler kaydedilmez.':'';
  if(hub){hubView();box.scrollTop=0;return}
  const x=doc.items.find(i=>i.slug===selected),q=doc.offers.find(i=>i.code===offer);
  if(x)detail(x);else if(q)setup(q);else{selected=offer='';dashboard()}
  box.scrollTop=0;
 }
 function lock(b){busy=b;body.inert=b;mode.disabled=reload.disabled=b}
 async function load(op='list',data={}){
  if(!canView()||busy||example||!box.open)return;
  const seq=++generation,ep=epoch();lock(true);status(op==='list'?'Kontrol ediliyor…':'Kaydediliyor…');
  try{
   const result=await rpc(hub?'bb_customer_insights':'bb_onboarding',{op,data});
   if(seq!==generation||ep!==epoch()||!canView()||!box.open)return;
   if(!Array.isArray(result?.items)||(hub?!result.sales:!Array.isArray(result.offers))||!result.today)throw Error('INVALID');
   doc=result;
   if(op==='create'||op==='link'){selected=data.slug;offer='';filter='all';query=''}
   status(({save:'Takip kaydedildi.',create:'İşletme açıldı. 14 günlük deneme başladı.',link:'Teklif bağlandı. Abonelik değişmedi.',review:'Menü kontrolü kaydedildi.',undo:'Menü onayı geri alındı.'})[op]);
   render();if(op==='create')refresh();
  }catch(e){
   if(seq!==generation||ep!==epoch())return;
   if(e.message==='FORBIDDEN'){reset();return}
   status(({FOLLOW_STALE:'Kayıt değişti. Notunu kopyalayıp yenile.',FOLLOW_INVALID:'Not ve tarihi kontrol et. En fazla 730 gün sonrasını seçebilirsin.'})[e.message]||mistakes[e.message]||errors[e.message]||'İşlem doğrulanamadı. Tekrar denemeden önce yenile.');box.scrollTop=0;
  }finally{if(seq===generation)lock(false)}
 }
 body.onclick=e=>{
  const b=e.target.closest('button[data-ob]');if(!b||busy||!canView()||!doc)return;
  const {ob,key}=b.dataset;status();
  if(ob==='sales'&&hub&&!example){box.close();$('sales-open').click();return}
  if(ob==='filter'){filter=key;query=''}
  if(ob==='back')selected=offer='';
  if(ob==='detail')selected=key;
  if(ob==='offer')offer=key;
  if(ob==='link'){
   if(!example&&confirm(offer+' teklifi '+key+' işletmesine bağlansın mı? Bu eşleştirme panelden geri alınamaz.'))load('link',{code:offer,slug:key});
   return;
  }
  if(ob==='review'||ob==='undo'){
   const x=doc.items.find(i=>i.slug===selected);
   if(example)x.reviewed=ob==='review';
   else{
    if(ob==='undo'||confirm(x.name+' için örnek ürünler dahil satıştaki ürünleri ve fiyatlarını kontrol ettin mi?'))load(ob,{slug:selected,version:x.version});
    return;
   }
  }
  render();
 };
 function clear(){generation++;doc=null;example=false;selected=offer=query='';filter='all';status();lock(false);body.replaceChildren();note.hidden=true;reload.hidden=false;mode.textContent='Örnekle dene'}
 function reset(){clear();$('ob-link').hidden=true;if(box.open)box.close()}
 mode.onclick=()=>{if(busy||!canView())return;const demo=!example;clear();if(demo){example=true;doc=hub?hubSample():sample();render()}else load()};
 reload.onclick=()=>load();
 function show(track){if(!canView()||box.open)return;clear();hub=track;$('ob-title').textContent=hub?'Müşteri takibi':'Kurulum merkezi';box.showModal();load()}
 $('ob-open').onclick=()=>show(false);
 if($('gr-open'))$('gr-open').onclick=()=>show(true);
 $('ob-close').onclick=()=>{clear();box.close()};
 box.onclose=()=>{if(!box.open)clear()};
 return {reset};
};
