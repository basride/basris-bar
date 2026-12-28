'use strict';
window.setupSupport=({$,rpc,epoch,E})=>{
 const owner=!BB.tenant,trigger=$('help-open'),badge=$('help-count'),box=$('help-box'),main=$('help-main'),msg=$('help-msg');
 const cats={menu:'Menü ve ürünler',orders:'Sipariş ve adisyon',plan:'Abonelik',technical:'Teknik sorun',idea:'Öneri',other:'Diğer'};
 const states={waiting:'Yanıt bekliyor',answered:'Yanıtlandı',closed:'Kapalı'};
 const filters={all:'Tüm talepler',unread:'Okunmamış',...states};
 const errors={FORBIDDEN:'Erişim doğrulanamadı. Paneli yenileyin.',INVALID_SUPPORT:'Konu ve mesaj alanlarını kontrol edin.',
  SUPPORT_LIMIT:'En fazla 10 açık talebiniz olabilir. Çözülmüş bir talebi kapatın.',
  SUPPORT_CHANGED:'Talep değişti. Son mesajları görmek için yenileyin.',
  SUPPORT_FULL:'Görüşme sınırına ulaşıldı. Yeni bir talep açın.'};
 const date=t=>new Date(t).toLocaleString('tr-TR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});
 const state=s=>'<span class="hp-state '+E(s)+'">'+E(states[s])+'</span>';
 const options=(dict,value)=>Object.entries(dict).map(([k,v])=>'<option value="'+k+'"'+(k===value?' selected':'')+'>'+v+'</option>').join('');
 const button=(action,label,css='')=>'<button type="button" class="'+css+'" data-hp="'+action+'">'+label+'</button>';
 const back=button('back','‹ Talepler');
 const privacy='<small>Şifre, kart bilgisi veya müşteri verisi paylaşmayın.</small>';
 const api=(op,data={})=>rpc('bb_support',{op,data});
 let timer=null,gen=0,serial=0,busy=false,filter='all',page=0,current=null,sample=false,nonce='';
 function notice(text=''){msg.textContent=text;msg.hidden=!text;if(text)msg.scrollIntoView({block:'nearest'})}
 function count(n){
  badge.hidden=!n;badge.textContent=n>99?'99+':n||'';
  trigger.setAttribute('aria-label','Destek talepleri'+(n?', '+n+' okunmamış':''));
 }
 async function poll(){
  if(!timer||document.hidden)return;
  const id=++serial,ep=epoch();
  try{
   const r=await api('badge');
   if(id===serial&&ep===epoch()&&Number.isInteger(r?.unread))count(r.unread);
  }catch{/* Talep listesi bağlantı hatalarını ayrıca gösterir. */}
 }
 function start(){
  if(timer)return;
  trigger.hidden=false;timer=setInterval(poll,60000);poll();
 }
 function clear(){
  gen++;busy=false;main.inert=false;main.replaceChildren();notice();
  current=null;nonce='';sample=false;filter='all';page=0;
 }
 function reset(){
  clearInterval(timer);timer=null;serial++;count(0);trigger.hidden=true;
  if(box.open)box.close();clear();
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
 box.onclose=()=>{if(!box.open)clear()};
 $('help-exit').onclick=()=>box.close();
 trigger.onclick=()=>{if(timer&&!box.open){clear();box.showModal();list()}};
 function render(html){
  main.innerHTML=html;box.scrollTop=0;
 }
 async function request(op,data,draw){
  if(busy||!timer||!box.open)return;
  const id=++gen,ep=epoch(),valid=()=>id===gen&&ep===epoch()&&box.open;
  busy=true;main.inert=true;notice('Yükleniyor…');
  try{
   const r=await api(op,data);
   if(!valid())return;
   notice();draw(r);poll();
  }catch(e){
   if(!valid())return;
   if($('help-filter'))$('help-filter').value=filter;
   if(!main.childElementCount)render(button('back','Tekrar dene'));
   notice(errors[e.message]||'İşlem doğrulanamadı. Tekrar göndermeden önce talepleri kontrol edin.');
  }finally{if(valid()){busy=false;main.inert=false}}
 }
 function list(f=filter,p=page){
  request('list',{filter:f,page:p},r=>{
   if(!Array.isArray(r?.items))throw Error();
   current=null;sample=false;filter=f;page=p;
   const rows=r.items.map(t=>'<button class="hp-row" data-ticket="'+E(t.id)+'" type="button"><span><small>'+
    E(owner?t.name+' · '+t.slug+' · '+cats[t.category]:cats[t.category])+'</small>'+state(t.status)+'</span><strong>'+E(t.subject)+
    '</strong><span><time>'+E(date(t.updated))+'</time>'+(t.unread?'<b>● Okunmamış</b>':'')+'</span></button>').join('');
   render('<div class="hp-line"><select id="help-filter" aria-label="Talep durumu">'+options(filters,f)+'</select>'+
    (owner?button('demo','Örnek talep'):button('new','+ Yeni talep','primary'))+'</div>'+
    '<div class="hp-line"><strong>'+(owner?'İşletme talepleri':'Taleplerim')+'</strong>'+button('refresh','Yenile ↻')+'</div>'+
    '<div>'+(rows||'<div class="hp-empty"><strong>'+(p||f!=='all'?'Bu görünümde talep yok':'Henüz talep yok')+'</strong><small>'+
     (owner?'İşletmelerin gönderdiği mesajlar burada görünür.':'Sorun veya önerilerinizi yeni bir taleple iletebilirsiniz.')+'</small></div>')+'</div>'+
    (p||r.more?'<div class="hp-line">'+(p?button('prev','‹ Önceki'):'')+'<small>Sayfa '+(p+1)+'</small>'+(r.more?button('next','Sonraki ›'):'')+'</div>':''));
   $('help-filter').onchange=e=>list(e.target.value,0);
  });
 }
 function compose(){
  nonce=crypto.randomUUID();current=null;sample=false;
  render('<div class="hp-line">'+back+'<strong>Yeni talep</strong></div><form id="help-form">'+
   '<label>Kategori<select name="category">'+options(cats,'technical')+'</select></label>'+
   '<label>Konu<input name="subject" required minlength="3" maxlength="100" placeholder="Sorunu kısaca anlatın"></label>'+
   '<label>Mesaj<textarea name="body" required rows="5" maxlength="2000" placeholder="Hangi adımda ne oldu?"></textarea></label>'+privacy+
   '<div class="hp-actions"><button class="primary" type="submit">Talep oluştur</button></div></form>');
  $('help-form').elements.subject.focus();
 }
 function thread(t,draft=''){
  if(!t?.events?.length)throw Error();
  current=t;
  const closed=t.status==='closed',full=t.revision>=100;
  const events=t.events.map(x=>{
   const who=x.owner===owner?'Siz':x.owner?'Masavya Destek':t.name;
   if(x.op==='close'||x.op==='reopen')return '<small>'+E(who)+' · '+(x.op==='close'?'Talep kapatıldı':'Talep yeniden açıldı')+' · '+E(date(x.at))+'</small>';
   return '<article class="'+(owner===x.owner?'hp-mine':'')+'"><div class="hp-line"><strong>'+E(who)+'</strong><time>'+E(date(x.at))+'</time></div><p>'+E(x.body)+'</p></article>';
  }).join('');
  render('<div class="hp-line">'+back+(sample?button('demo','Örneği sıfırla'):button('sync','Yenile ↻'))+'</div>'+
   (sample?'<p class="hp-demo">Örnek talep · Mesajlar kaydedilmez veya gönderilmez.</p>':'')+
   '<div><div class="hp-line"><small>'+E(owner?t.name+' · '+t.slug+' · '+cats[t.category]:cats[t.category])+'</small>'+state(t.status)+'</div><h3>'+E(t.subject)+'</h3></div>'+
   '<div id="help-log" tabindex="0" aria-label="Görüşme">'+events+'</div>'+
   (full?'<p class="hp-hint">Görüşme sınırına ulaşıldı. Devam etmek için yeni talep gerekir.</p>':'')+
   (closed||full?'<div class="hp-actions">'+(closed?(full?'':button('reopen','Yeniden aç','primary')):button('close','Talebi kapat'))+'</div>':
    '<form id="help-form"><label>Yanıt<textarea name="body" maxlength="2000" required rows="3" placeholder="Yanıtınızı yazın…"></textarea></label>'+privacy+
    '<div class="hp-line">'+button('close','Talebi kapat')+'<button class="primary" type="submit">'+(sample?'Yanıtı dene':'Yanıt gönder')+'</button></div></form>'));
  if($('help-form'))$('help-form').elements.body.value=draft;
  $('help-log').scrollTop=$('help-log').scrollHeight;
 }
 function change(op,body){
  if(!current)return;
  if(sample){
   const events=[...current.events,{op,body,owner,at:new Date()}];
   thread({...current,events,revision:events.length,status:op==='close'?'closed':'answered'});
  }else request(op,{id:current.id,revision:current.revision,...(body?{body}:{})},t=>thread(t));
 }
 main.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const d=Object.fromEntries(new FormData(e.target));d.body=d.body.trim();
  if(!d.body)return notice('Boş mesaj gönderilemez.');
  if(current)return change('reply',d.body);
  if(owner||!nonce)return;
  d.subject=d.subject.trim();
  if(d.subject.length<3)return notice('En az üç karakterlik bir konu yazın.');
  request('create',{...d,nonce},t=>{filter='all';page=0;thread(t)});
 };
 main.onclick=e=>{
  const b=e.target.closest('button[type="button"]');
  if(!b||busy)return;
  notice();
  if(b.dataset.ticket)return request('view',{id:b.dataset.ticket},t=>thread(t));
  switch(b.dataset.hp){
   case 'back':case 'refresh':list();break;
   case 'next':list(filter,page+1);break;
   case 'prev':list(filter,page-1);break;
   case 'new':if(!owner)compose();break;
   case 'demo':
    if(!owner)return;
    sample=true;
    thread({name:'Kıyı Kafe',slug:'kiyi-kafe',subject:'Yeni masanın QR kodu',category:'orders',status:'waiting',revision:1,
     events:[{op:'create',owner:false,at:new Date(Date.now()-300000),body:'Merhaba, terasa yeni bir masa ekledik. Bu masanın QR kodunu nereden alabilirim?'}]});break;
   case 'sync':{
    const draft=$('help-form')?.elements.body.value;
    request('view',{id:current.id},t=>thread(t,draft));break;
   }
   case 'close':if(confirm('Talep kapatılsın mı? Gönderilmemiş yanıtlar silinir.'))change('close');break;
   case 'reopen':change('reopen');break;
  }
 };
 return {start,reset};
};
