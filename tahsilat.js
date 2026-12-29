'use strict';
window.setupCommercial=({$,rpc,epoch,E,money,date,plans,canView,customers,simulate,receipt})=>{
 const box=document.createElement('dialog');
 box.id='cm';box.className='bill-dialog';box.setAttribute('aria-labelledby','cm-title');
 box.innerHTML='<header class="ob-line"><div><small>MASAVYA · PLATFORM</small><h2 id="cm-title">Fatura ve pilot takibi</h2></div><button id="cm-close">Kapat</button></header><div class="ob-line"><button id="cm-demo">Örnekle dene</button><button id="cm-reload">Yenile ↻</button></div><p id="cm-info" role="status"></p><div id="cm-body"></div>';
 document.body.append(box);
 const body=$('cm-body'),stages={planned:'Planlandı',running:'Denemede',hold:'Düzeltme bekliyor',passed:'Başarılı',closed:'Sonlandırıldı'};
 const checks=['Menü ve fiyatlar kontrol edildi','QR siparişi ekibe ulaştı','Servis ve adisyon doğrulandı','İşletmeden geri bildirim alındı'];
 const errors={BAD_INPUT:'Tutarı, tarihleri ve gerekli alanları kontrol et.',DUPLICATE_ROW:'Bu belge numarası veya tahsilat zaten kullanılmış.',STALE:'Veri değişti. Yenile ve tekrar kontrol et.',HAS_MATCH:'Önce bağlı tahsilatları ayır.',OVERPAY:'Tahsilat kalan tutarı aşıyor.'};
 let model=null,slug='',filter='',pilot=false,demo=false,busy=false,seq=0;
 const cents=v=>Math.round(Number(v)*100),left=x=>x.cancelled?0:cents(x.amount)-cents(x.paid);
 const late=x=>left(x)>0&&x.due<model.today;
 const status=x=>x.cancelled?'İptal':!left(x)?'Kapandı':late(x)?'Gecikti':x.paid>0?'Kısmi ödeme':'Açık';
 const sample=[{name:'Örnek Kafe',slug:'ornek-kafe',plan:'pro',fee:900,ends:'2027-01-07'}];
 const venues=()=>demo?sample:customers();
 const name=s=>venues().find(v=>v.slug===s)?.name||s;
 const bySite=x=>!slug||x.slug===slug;
 const opt=(val,label,chosen)=>'<option value="'+E(val)+'"'+(val===chosen?' selected':'')+'>'+E(label)+'</option>';
 const line=html=>'<div class="ob-line">'+html+'</div>';
 const btn=(id,t,key='',cl='')=>'<button type="button" class="'+cl+'" data-cm="'+id+'" value="'+E(key)+'">'+E(t)+'</button>';
 const view=window.setupPilotView?.({rpc,E,date,money,stages,checks,btn,canView,epoch,reset});
 const pilotFor=s=>model.pilots.find(x=>x.slug===s);
 function note(s){$('cm-info').textContent=s;if(s)$('cm-info').scrollIntoView({block:'nearest'})}
 function sampleData(){
  return {today:'2026-12-29',invoices:[{id:'one',slug:sample[0].slug,reference:'MV-001',issued:'2026-12-01',due:'2026-12-20',amount:900,paid:300,cancelled:false,matches:[{id:'p1',amount:300,paid:'2026-12-15',slug:sample[0].slug}]}],receipts:[{id:'p2',slug:sample[0].slug,amount:600,paid:'2026-12-29'}],pilots:[]}
 }
 function mock(op,v){
  const x=model.invoices.find(i=>i.id===v.id);
  if(op==='add'){
   if(model.invoices.some(i=>i.reference===v.reference))throw Error('DUPLICATE_ROW');
   model.invoices.push({...v,id:crypto.randomUUID(),amount:+v.amount,paid:0,matches:[],cancelled:false});
  }
  if(op==='pilot')model.pilots.unshift({...v,rev:v.rev+1,created:model.today});
  if(op==='cancel')x.cancelled=true;
  if(op==='match'||op==='detach'){
   const [from,to]=op==='match'?[model.receipts,x.matches]:[x.matches,model.receipts];
   const i=from.findIndex(r=>r.id===v.receipt);if(i<0)throw Error('STALE');
   to.push(from.splice(i,1)[0]);x.paid=x.matches.reduce((a,r)=>a+cents(r.amount),0)/100
  }
  return model
 }
 function lock(on){busy=on;body.inert=on;$('cm-demo').disabled=$('cm-reload').disabled=on}
 async function run(op='list',data={}){
  if(!canView()||busy||!box.open)return;
  const s=++seq,ep=epoch();lock(true);note(op==='list'?'Yükleniyor…':'Kaydediliyor…');
  try{
   const r=demo?(op==='list'?sampleData():mock(op,data)):await rpc('bb_commercial',{op,data});
   if(s!==seq||ep!==epoch()||!canView())return;
   if(!Array.isArray(r?.invoices)||!Array.isArray(r.receipts)||!Array.isArray(r.pilots)||!r.today)throw Error();
   model=r;draw();note(op==='list'?'':demo?'Örnek güncellendi. Gerçek kayıt oluşmadı.':'Kayıt güncellendi.');
  }catch(e){if(s===seq){if(e.message==='FORBIDDEN')reset();else if(op==='list'){model=null;body.replaceChildren();note('Liste doğrulanamadı. Yeniden yükle.')}else note(errors[e.message]||'Sonuç doğrulanamadı. Tekrar denemeden önce yenile.')}}
  finally{if(s===seq)lock(false)}
 }
 function stats(rows){
  const current=rows.filter(x=>!x.cancelled),sum=fn=>money(current.reduce((a,x)=>a+fn(x),0)/100);
  return '<div class="cm-stats">'+[['Belge toplamı',sum(x=>cents(x.amount))],['Eşleşen',sum(x=>cents(x.paid))],['Kalan',sum(left)],['Geciken',sum(x=>late(x)?left(x):0)]].map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div>'
 }
 function invoice(x){
  const options=model.receipts.filter(r=>r.slug===x.slug&&cents(r.amount)<=left(x));
  return '<article class="cm-card">'+line('<div><b>'+E(name(x.slug))+' · '+E(x.reference)+'</b><small>'+date(x.issued)+' → Vade '+date(x.due)+'</small></div><strong class="'+(late(x)?'cm-late':'')+'">'+status(x)+'</strong>')+
   line('<span>'+money(x.amount)+' toplam · '+money(x.paid)+' eşleşti</span><b>'+money(left(x)/100)+' kalan</b>')+
   (slug?x.matches.map(r=>line('<span>'+date(r.paid)+' · '+money(r.amount)+' · #'+E(r.id.slice(0,8))+'</span>'+btn('detach','Ayır',x.id+'|'+r.id))).join('')+
    (left(x)&&options.length?'<form class="ob-line" data-invoice="'+E(x.id)+'"><label>Tahsilat seç<select name="receipt" required>'+opt('','Seç…')+options.map(r=>opt(r.id,date(r.paid)+' · '+money(r.amount)+' · #'+r.id.slice(0,8))).join('')+'</select></label><button class="primary">Eşleştir</button></form>':'')+
    (!x.cancelled&&!x.paid?btn('cancel','Takip kaydını iptal et',x.id):''):btn('select','İşletmeyi aç',x.slug))+'</article>'
 }
 const filtered=()=>model.invoices.filter(bySite).filter(x=>!filter||(filter==='open'?left(x)>0:filter==='late'?late(x):filter==='paid'?!x.cancelled&&!left(x):x.cancelled));
 function invoices(v){
  const rows=filtered(),free=model.receipts.filter(bySite);
  return stats(model.invoices.filter(bySite))+
   '<p>Tüm dönemler · Haricen kesilen faturaları izle. Burada resmî belge düzenlenmez ve abonelik değişmez.</p>'+
   (v?'<details class="cm-card"><summary>+ Fatura kaydı ekle</summary><form id="cm-add"><div class="cm-grid"><label>Belge no<input name="reference" placeholder="MV-001" maxlength="40" pattern="[A-Za-z0-9][A-Za-z0-9.\\/_\\-]{0,39}" required></label><label>Toplam (₺)<input name="amount" type="number" min="0.01" max="99999999.99" step="0.01" required value="'+E(v.fee||'')+'"></label><label>Düzenleme<input name="issued" type="date" min="2000-01-01" max="'+model.today+'" value="'+model.today+'" required></label><label>Vade<input name="due" type="date" min="2000-01-01" max="2099-12-31" value="'+model.today+'" required></label></div><button class="primary">Takibe ekle</button></form></details>'+
   line('<span>'+free.length+' eşleşmemiş tahsilat · '+money(free.reduce((s,r)=>s+cents(r.amount),0)/100)+'</span>'+(demo?'':btn('pay','Tahsilat gir'))+btn('test','Yenilemeyi simüle et'))+
   '<p>Bir tahsilat tek faturaya bağlanır. Kalanı aşan tutarlar listelenmez. Eşleşmeyi ayırmak tahsilatı silmez.</p>':'<p>Fatura eklemek veya tahsilat eşleştirmek için işletme seç.</p>')+
   line('<label>Belge durumu<select id="cm-filter">'+[['','Tümü'],['open','Açık ve kısmi'],['late','Geciken'],['paid','Kapandı'],['cancel','İptal']].map(([k,t])=>opt(k,t,filter)).join('')+'</select></label>'+(rows.length?btn('export','CSV indir'):''))+
   (rows.map(invoice).join('')||'<p>Bu seçimde kayıt yok.</p>')
 }
 function pilots(v){
  if(!v&&view)return "";
  if(!v)return '<p>Bir işletme seçerek pilot sürecini başlat. Durum kaydı aboneliği değiştirmez.</p>'+venues().map(x=>{
   const p=pilotFor(x.slug);
   return '<div class="cm-card">'+line('<div><b>'+E(x.name)+'</b><small>'+(p?stages[p.stage]+(p.day?' · '+date(p.day):''):'Henüz planlanmadı')+'</small></div>'+(p?.day&&p.day<=model.today?'<strong class="cm-late">Kontrol zamanı</strong>':'')+btn('select','Aç',x.slug))+'</div>'
  }).join('');
  const p=pilotFor(slug)||{rev:0,stage:'planned',checks:0};
  return '<form id="cm-pilot" class="cm-card"><h3>Pilot kontrolü · '+E(v.name)+'</h3><p>Her adımı işletmeyle doğruladıktan sonra işaretle. Başarılı sonuç için dört adım ve bir değerlendirme gerekiyor.</p>'+
   checks.map((t,i)=>'<label class="cm-check"><input type="checkbox" name="check" value="'+(1<<i)+'" '+(p.checks&(1<<i)?'checked':'')+'>'+t+'</label>').join('')+
   '<div class="cm-grid"><label>Durum<select name="stage">'+Object.entries(stages).map(([k,t])=>opt(k,t,p.stage)).join('')+'</select></label><label>Sonraki kontrol<input name="day" type="date" min="'+model.today+'" value="'+E(p.day>=model.today?p.day:model.today)+'"></label></div>'+
   '<label>Değerlendirme<textarea name="feedback" maxlength="480" rows="3" placeholder="Aksayan adım veya işletmenin yorumu"></textarea></label><button class="primary">Pilot durumunu kaydet</button></form><h3>Son değerlendirmeler</h3>'+
   (model.pilots.filter(bySite).slice(0,5).map(x=>'<div class="cm-card"><b>'+date(x.created)+' · '+stages[x.stage]+'</b><p>'+E(x.feedback||'Not eklenmedi')+'</p></div>').join('')||'<p>Henüz değerlendirme yok.</p>')
 }
 function draw(){
  const v=venues().find(x=>x.slug===slug);if(!v)slug='';
  body.innerHTML=(demo?'<p class="cm-late">ÖRNEK · Değişiklikler yalnızca bu pencerede kalır.</p>':'')+
   line(btn('ledger','Faturalar','',pilot?'':'primary')+btn('pilots','Pilot müşteriler','',pilot?'primary':''))+
   '<label>İşletme<select id="cm-site">'+opt('','Tüm işletmeler')+venues().map(x=>opt(x.slug,x.name+' · '+x.slug,slug)).join('')+'</select></label>'+
   (venues().length?(pilot?(view?'<div id="pv-panel"></div>':'')+pilots(v):invoices(v)):'<p>Henüz müşteri işletmesi yok. Örnekle dene seçeneğiyle başlayabilirsin.</p>');
  if($('pv-panel'))view.mount($('pv-panel'),venues(),model,slug,demo);
  $('cm-site').onchange=e=>{slug=e.target.value;filter='';draw()};
  if($('cm-filter'))$('cm-filter').onchange=e=>{filter=e.target.value;draw()};
  if($('cm-pilot')){
   const f=$('cm-pilot'),change=()=>{const off=['passed','closed'].includes(f.elements.stage.value);f.elements.day.disabled=off;f.elements.day.required=!off};
   f.elements.stage.onchange=change;change()
  }
 }
 function download(){
  const rows=[['İşletme','Belge','Düzenleme','Vade','Tutar','Eşleşen','Kalan','Durum'],...filtered().map(x=>[name(x.slug),x.reference,x.issued,x.due,...[x.amount,x.paid,left(x)/100].map(n=>Number(n).toFixed(2).replace('.',',')),status(x)])];
  const cell=t=>'"'+String(t).replace(/[\r\n\t]/g,' ').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='Masavya-'+(demo?'ORNEK-':'')+'Fatura-Takip-'+model.today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 body.onsubmit=e=>{
  e.preventDefault();if(busy||!canView()||!slug)return;
  const f=e.target,form=new FormData(f),v=Object.fromEntries(form);
  if(f.id==='cm-add'){
   v.reference=v.reference.trim().toUpperCase();
   if(!/^[A-Z0-9][A-Z0-9./_-]{0,39}$/.test(v.reference)||v.due<v.issued)return note('Belge numarasını ve vade tarihini kontrol et.');
   if(confirm(name(slug)+' · '+v.reference+' · '+money(v.amount)+' takibe eklensin mi?')){filter='';run('add',{...v,slug})}
  }else if(f.id==='cm-pilot'){
   const bits=form.getAll('check').reduce((a,b)=>a+Number(b),0);
   if(v.stage==='passed'&&(bits!==15||!v.feedback.trim()))return note('Başarılı saymak için dört adımı doğrula ve değerlendirme yaz.');
   run('pilot',{slug,stage:v.stage,day:v.day||null,feedback:v.feedback.trim(),checks:bits,rev:pilotFor(slug)?.rev||0})
  }else{
   const x=model.invoices.find(x=>x.id===f.dataset.invoice),r=model.receipts.find(x=>x.id===v.receipt);
   if(x&&r&&confirm(name(slug)+' · '+money(r.amount)+' tutarındaki tahsilat '+x.reference+' ile eşleşsin mi?'))run('match',{slug,id:x.id,paid:x.paid,receipt:r.id})
  }
 };
 body.onclick=e=>{
  const b=e.target.closest('[data-cm]');if(!b||busy||!canView())return;
  const op=b.dataset.cm,v=venues().find(x=>x.slug===slug);
  if(op==='select'){note('');slug=b.value;draw();box.scrollTop=0;return}
  if(op==='ledger'||op==='pilots'){view?.clear();pilot=op==='pilots';filter='';note('');draw();return}
  if(op==='export')return download();
  if(!v)return;
  if(op==='test'){simulate(v);return}
  if(op==='pay'&&!demo){if(receipt(v))box.close();else note('Önce bekleyen abonelik talebini kontrol et.');return}
  const [id,r]=b.value.split('|'),x=model.invoices.find(x=>x.id===id);
  if(x&&['cancel','detach'].includes(op)&&confirm(x.reference+(op==='cancel'?' takip kaydı iptal edilsin mi?':' için bu tahsilat ayrılsın mı?')+' Tahsilat kayıtları değişmez.'))run(op,{slug,id,paid:x.paid,receipt:r})
 };
 function clear(){view?.clear();seq++;model=null;slug=filter='';pilot=demo=false;lock(false);note('');body.replaceChildren();$('cm-demo').textContent='Örnekle dene';$('cm-reload').hidden=false}
 function reset(){if(box.open)box.close();clear();$('cm-entry').hidden=true}
 function openPanel(isPilot){
  if(!canView()||box.open)return;
  clear();pilot=isPilot;box.showModal();run()
 }
 $('cm-open').onclick=()=>openPanel(false);
 $('pv-open').hidden=false;$('pv-open').onclick=()=>openPanel(true);
 $('cm-close').onclick=()=>box.close();box.onclose=()=>{if(!box.open)clear()};
 $('cm-reload').onclick=()=>{view?.clear();run()};
 $('cm-demo').onclick=()=>{if(busy||!canView())return;const next=!demo,keep=pilot;clear();pilot=keep;demo=next;slug=demo?sample[0].slug:'';$('cm-demo').textContent=demo?'Gerçek listeye dön':'Örnekle dene';$('cm-reload').hidden=demo;run()};
 return {reset}
};
