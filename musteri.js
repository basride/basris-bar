'use strict';
window.setupCustomerHistory=({$,rpc,epoch,E,canView,plans,methods,labels,date,money})=>{
 const dialog=$('customer-history'),filter=$('ch-filter'),summary=$('ch-summary'),events=$('ch-events'),note=$('ch-note'),pages=$('ch-pages'),refresh=$('ch-refresh');
 let customer=null,seq=0,page=0;
 const clock=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 const stamp=at=>clock.format(new Date(at));
 const plan=k=>Object.hasOwn(plans,k)?plans[k]:'Paket belirtilmedi';
 const group=k=>['payment','plan','request'].includes(k)?k:'access';
 const requestStates={pending:'bekliyor',closed:'kapatıldı',withdrawn:'geri çekildi',completed:'onaylandı',reversed:'geri alındı'};
 const access={create:'Müşteri hesabı açıldı',self_setup:'İşletme kurulumunu tamamladı',activate:'Erişim açıldı',suspend:'Erişim askıya alındı'};
 function sample(){
  const day=n=>new Date(Date.now()+10800000+n*86400000).toISOString().slice(0,10);
  const at=n=>day(n)+'T10:30:00+03:00';
  const rows=[
   {kind:'request',at:at(-1),state:'pending',type:'renew',plan:'pro'},
   {kind:'payment',at:at(-4),paid:day(-4),cancelled:true,amount:250,voidAt:at(-3)},
   {kind:'plan',at:at(-9),prior:'basic',plan:'pro',trial:false,oldTrial:false,oldFee:650,fee:650,starts:day(-16),ends:day(13),oldEnd:day(13)},
   {kind:'request',at:at(-9),state:'completed',type:'switch',plan:'pro'},
   {kind:'payment',at:at(-16),paid:day(-16),amount:650,plan:'basic',until:day(13),method:'transfer'},
   {kind:'plan',at:at(-16),plan:'basic',prior:'premium',trial:false,oldTrial:true,oldFee:0,fee:650,starts:day(-16),ends:day(13),oldEnd:day(-17)},
   {kind:'plan',at:at(-30),plan:'premium',trial:true,fee:0,starts:day(-30),ends:day(-17)},
   {kind:'self_setup',at:at(-30)}];
  const selected=rows.filter(r=>filter.value==='all'||group(r.kind)===filter.value);
  return {slug:customer.slug,created:at(-30),plan:'pro',trial:false,fee:650,state:'paid',starts:day(-16),ends:day(13),remaining:14,paid:650,payments:1,last:day(-16),voids:1,count:selected.length,events:selected};
 }
 function line(x){
  const kind=x.kind,details=[];let title='',value='',tone=group(kind);
  if(kind==='payment'){
   title=x.cancelled?'İptal edilen tahsilat':x.until?'Tahsilat ve yenileme':'Tahsilat';
   value=money(x.amount);
   details.push('Ödeme günü '+date(x.paid));
   if(x.method&&Object.hasOwn(methods,x.method))details.push(methods[x.method]);
   if(x.until)details.push(plan(x.plan)+' · '+date(x.until)+' tarihine kadar');
   if(x.cancelled){tone='void';if(x.voidAt)details.push('İptal '+stamp(x.voidAt))}
  }else if(kind==='plan'){
   title=x.prior&&x.prior!==x.plan?plan(x.prior)+' → '+plan(x.plan):plan(x.plan);
   if(x.oldTrial===true&&!x.trial)title+=' · Ücretli abonelik';
   else if(x.trial)title+=' · Deneme';
   else if(x.oldEnd&&x.oldEnd!==x.ends)title+=' · Süre değişti';
   value=x.trial?'Ücretsiz':money(x.fee)+' / ay';
   details.push(date(x.starts)+' – '+date(x.ends));
   if(x.oldEnd&&x.oldEnd!==x.ends)details.push('Önceki bitiş '+date(x.oldEnd));
   if(x.oldFee!=null&&x.oldFee!==x.fee)details.push('Önceki ücret '+money(x.oldFee));
  }else if(kind==='request'){
   title=(x.type==='switch'?'Paket değişikliği':'Yenileme')+' talebi '+(requestStates[x.state]||'');
   details.push(plan(x.plan));
  }else{title=access[kind]||'Erişim değişti';if(kind==='suspend')tone='void'}
  return '<li class="ch-'+tone+'"><div><b>'+E(title)+'</b><strong>'+E(value)+'</strong></div>'+
   (details.length?'<p>'+E(details.join(' · '))+'</p>':'')+'<time>'+E(stamp(x.at))+'</time></li>';
 }
 function metric(label,value,desc){
  return '<div><small>'+E(label)+'</small><b>'+E(value)+'</b><span>'+E(desc)+'</span></div>';
 }
 function paint(r){
  const state=labels[r.state],active=['trial','paid'].includes(r.state);
  if(r.slug!==customer.slug||!state||!Array.isArray(r.events)||!Number.isInteger(r.count)||r.count<0||r.events.length>20||!Number.isFinite(r.paid))throw Error('INVALID_HISTORY');
  summary.innerHTML=metric('Abonelik',plan(r.plan),state+(active?' · '+(r.remaining===1?'Son gün':r.remaining+' gün kaldı'):''))+
   metric('Dönem ücreti',r.trial?'Ücretsiz':money(r.fee)+' / ay',date(r.starts)+' – '+date(r.ends))+
   metric('Toplam tahsilat',money(r.paid),r.payments+' geçerli · '+r.voids+' iptal')+
   metric('Son ödeme',r.last?date(r.last):'Ödeme yok','Kayıt '+stamp(r.created).slice(0,10));
  events.innerHTML=r.events.map(line).join('');
  note.textContent=r.count?r.count+' kayıt · En yeni işlem önce':'Bu filtrede kayıt yok.';
  pages.hidden=r.count<=20;$('ch-prev').disabled=page===0;$('ch-next').disabled=(page+1)*20>=r.count;
  $('ch-page').textContent=(page+1)+' / '+Math.ceil(r.count/20);
 }
 function clear(){summary.replaceChildren();events.replaceChildren();pages.hidden=true;$('ch-page').textContent='';note.textContent=''}
 function valid(id,ep){return seq===id&&epoch()===ep&&dialog.open&&customer&&canView()}
 async function load(n=0){
  if(!canView()||!customer||!dialog.open)return;
  const id=++seq,ep=epoch(),mode=filter.value;
  clear();note.textContent='Geçmiş yükleniyor…';refresh.disabled=true;dialog.scrollTop=0;
  try{
   const r=customer.demo?sample():await rpc('bb_customer_history',{p_slug:customer.slug,p_filter:mode,p_page:n});
   if(!valid(id,ep))return;
   if(n>0&&n*20>=r.count)return load(0);
   page=n;paint(r);
  }catch(err){
   if(!valid(id,ep))return;
   clear();note.textContent=err.message==='FORBIDDEN'?'Bu işlem için süper yönetici erişimi gerekiyor.':'Geçmiş alınamadı. Yenile ile tekrar deneyin.';
  }finally{if(id===seq)refresh.disabled=false}
 }
 function reset(){
  seq++;customer=null;page=0;clear();filter.value='all';refresh.disabled=false;
  $('ch-identity').textContent=$('ch-mode').textContent='';$('ch-title').textContent='Müşteri detayı';
  if(dialog.open)dialog.close();
 }
 function open(x){
  if(!canView()||x.original||dialog.open)return;
  customer={slug:x.slug,demo:x.demo===true};filter.value='all';
  $('ch-title').textContent=x.name;
  $('ch-mode').textContent=customer.demo?'ÖRNEK MÜŞTERİ · TEMSİLİ VERİLER':'MÜŞTERİ DETAYI';
  $('ch-identity').textContent=[x.category,x.contact,x.email,x.slug].filter(Boolean).join(' · ');
  refresh.hidden=customer.demo;dialog.showModal();load();
 }
 $('ch-sample').onclick=()=>open({name:'Kıyı Kafe',category:'Kafe',email:'demo@example.com',slug:'kiyi-kafe',demo:true});
 $('ch-close').onclick=reset;dialog.onclose=()=>{if(!dialog.open&&customer)reset()};
 filter.onchange=()=>load();refresh.onclick=()=>load();
 $('ch-next').onclick=()=>load(page+1);$('ch-prev').onclick=()=>load(Math.max(0,page-1));
 return {open,reset};
};
