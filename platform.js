'use strict';
window.setupPlatform=({$,rpc,epoch,E})=>{
 const panel=$('venues'),nav=$('venue-nav'),form=$('venue-create'),list=$('venue-list'),msg=$('venue-msg'),search=$('venue-search');
 let items=[],busy=false,rev=0,allowed=false;
 const address=(slug,file='./')=>{
  const url=new URL(file,location.href);
  if(slug!=='basris-bar')url.searchParams.set('isletme',slug);
  return url.href;
 };
 const links=[['Menü','./'],['Yönetim','yonetim.html'],['Personel','personel.html']];
 const info=(s,bad=false)=>{msg.textContent=s;msg.classList.toggle('bad',bad)};
 const fold=s=>s.toLocaleLowerCase('tr-TR');
 function render(){
  const count=items.filter(x=>x.active).length;
  $('venue-count').textContent=items.length+' işletme · '+count+' aktif · '+(items.length-count)+' askıda';
  const q=fold(search.value.trim());
  list.innerHTML=items.filter(x=>fold([x.name,x.email,x.slug].join(' ')).includes(q)).map(x=>
   '<article class="card venue-item" data-slug="'+E(x.slug)+'"><div class="venue-head"><div><h2>'+E(x.name)+'</h2><small>'+E(x.email)+' · '+E(x.slug)+'</small></div><span class="venue-pill '+(x.active?'on':'')+'">'+(x.original?'Ana işletme':x.active?'Aktif':'Askıda')+'</span></div>'+
   '<p>'+(!x.active?'Menü ve panel erişimi durduruldu.':x.orders?'Sipariş alımı açık':'Sipariş alımı kapalı')+'</p>'+
   '<div class="venue-actions">'+(x.active?links.map(([name,file],i)=>'<div><a href="'+E(address(x.slug,file))+'" target="_blank" rel="noopener">'+name+' ↗</a><button type="button" data-copy="'+i+'" aria-label="'+name+' bağlantısını kopyala">Kopyala</button></div>').join(''):'')+
   (x.original?'':'<button type="button" data-toggle class="'+(x.active?'venue-stop':'primary')+'">'+(x.active?'Askıya al':'Etkinleştir')+'</button>')+'</div></article>').join('')||'<p class="muted">Aramanızla eşleşen işletme yok.</p>';
 }
 function reset(){
  rev++;allowed=busy=false;nav.hidden=panel.hidden=form.hidden=true;list.replaceChildren();items=[];search.value='';form.reset();form.querySelector('fieldset').disabled=false;$('venue-count').textContent='';info('');$('venue-url').textContent='';$('venue-new').textContent='+ İşletme ekle';
 }
 async function run(op='list',data={},initial=false){
  if(busy||BB.tenant||(!allowed&&!initial))return;
  const seq=++rev,ep=epoch();busy=true;form.querySelector('fieldset').disabled=true;
  info(op==='list'?'İşletmeler yükleniyor…':'Kaydediliyor…');
  try{
   const r=await rpc('bb_platform',{op,data});
   if(ep!==epoch()||seq!==rev)return;
   if(!Array.isArray(r?.items)||!r.items.some(x=>x.original))throw Error('ACCESS');
   items=r.items;allowed=true;nav.hidden=false;
   if(op==='create'){form.reset();form.hidden=true;$('venue-new').textContent='+ İşletme ekle';search.value=''}
   render();info(({create:'İşletme oluşturuldu. Yönetim bağlantısını ilgili işletmeye iletebilirsin.',suspend:'Erişim askıya alındı.',activate:'İşletme yeniden etkinleştirildi.'})[op]||'');
  }catch(err){
   if(ep!==epoch()||seq!==rev)return;
   if(initial||err.message==='FORBIDDEN'){reset();return}
   info(({VENUE_TAKEN:'Bu bağlantı adı kullanımda.',VENUE_ACCOUNT:'Bu e-posta için doğrulanmış ve aktif bir giriş hesabı bulunamadı.',VENUE_ASSIGNED:'Bu hesap başka bir işletmeye veya personele bağlı.',VENUE_INVALID:'İşletme adı, bağlantı adı ve e-postayı kontrol edin.',VENUE_STALE:'Bu kayıt değişmiş. Listeyi yenileyin.'})[err.message]||'İşlem doğrulanamadı. Yeniden denemeden önce listeyi yenileyin.',true);
  }finally{if(seq===rev){busy=false;form.querySelector('fieldset').disabled=false}}
 }
 $('venue-new').onclick=()=>{if(busy)return;form.hidden=!form.hidden;$('venue-new').textContent=form.hidden?'+ İşletme ekle':'Formu kapat';if(!form.hidden){form.elements.business.focus();form.oninput()}};
 form.oninput=()=>{$('venue-url').textContent=address(form.elements.slug.value||'ornek-kafe')};
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const data={name:form.elements.business.value.trim(),slug:form.elements.slug.value.trim(),email:form.elements.email.value.trim()};
  if(!confirm(data.name+' için '+data.email+' hesabına işletme yöneticisi yetkisi verilsin mi?\n'+address(data.slug)))return;
  run('create',data);
 };
 $('venue-refresh').onclick=()=>run();search.oninput=render;
 list.onclick=async e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const x=items.find(i=>i.slug===b.closest('article').dataset.slug);if(!x)return;
  if(b.hasAttribute('data-copy')){
   const url=address(x.slug,links[+b.dataset.copy][1]),ep=epoch();
   try{await navigator.clipboard.writeText(url);if(ep===epoch())info(x.name+' bağlantısı kopyalandı.')}catch{if(ep===epoch())info(url)}
  }else if(!x.original&&confirm(x.name+(x.active?' için menü, yönetim, personel ve sipariş erişimi durdurulsun mu? Kayıtlar korunur.':' yeniden etkinleştirilsin mi? Önceki sipariş ayarı geçerli olacak.'))){
   run(x.active?'suspend':'activate',{slug:x.slug,revision:x.revision});
  }
 };
 return {reset,probe:()=>run('list',{},true),load:()=>run()};
};
