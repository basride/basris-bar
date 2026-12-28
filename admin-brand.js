'use strict';
window.setupBrandEditor=({rpc,catalog,epoch,products})=>{
 const B=BBBrand,$=id=>document.getElementById(id),form=$('identity'),fields=$('brand-fields'),file=$('brand-file'),sample=$('brand-sample'),get=k=>form.elements.namedItem(k);
 const save=$('brand-save'),revert=$('brand-revert'),reload=$('brand-reload'),status=$('brand-status');
 const labels={showIntro:'Açılış animasyonu',showStory:'Hikâyemiz',showSuggestions:'Bana öner',showEvents:'Etkinlikler ve müzik',showMaterials:'Malzemeler',showFaq:'Sık sorulan sorular',showWifi:'Örnek Wi-Fi kutusu',showDemo:'Örnek site uyarısı'};
 let url='',photo='',rev=null,dirty=false,busy=false,attempt=0;
 const message=(t,error=false)=>{status.textContent=t;status.style.color=error?'var(--red)':'var(--green)'};
 for(const [key,[name,dark,paper,accent]] of Object.entries(B.themes)){
  const label=document.createElement('label');
  label.innerHTML='<input type="radio" name="theme" value="'+key+'"><i></i>'+name;
  label.querySelector('i').style.background='linear-gradient(120deg,'+dark+' 56%,'+paper+' 56% 78%,'+accent+' 78%)';
  $('brand-themes').append(label);
 }
 for(const [key,label] of Object.entries(labels)){
  const item=document.createElement('label');item.innerHTML='<input type="checkbox" name="'+key+'">'+label;$('brand-switches').append(item);
 }
 function release(){if(url)URL.revokeObjectURL(url);url='';file.value=''}
 function lock(v){busy=v;fields.disabled=v||!B.data;reload.disabled=v;save.disabled=revert.disabled=v||!dirty||!B.data}
 function read(){
  const p=B.defaults;
  for(const k of Object.keys(p)){
   if(k==='logo')p.logo=photo;
   else p[k]=typeof p[k]==='boolean'?get(k).checked:get(k).value.trim().replace(/[\r\n\t]+/g,' ');
  }
  for(const k of ['phone','whatsapp'])p[k]=p[k].replace(/[ ()-]/g,'').replace(/^\+/,'');
  for(const k of ['instagram','facebook','tiktok'])p[k]=p[k].replace(/^@/,'');
  return p;
 }
 function preview(){
  const p=read(),custom=p.name!==B.defaults.name;
  get('showWifi').disabled=custom;
  get('showWifi').parentElement.hidden=custom;
  const [,dark,paper]=B.themes[p.theme];
  sample.style.setProperty('--sample-dark',dark);sample.style.setProperty('--sample-paper',paper);
  sample.style.setProperty('--sample-accent',p.accent);sample.style.setProperty('--sample-ink',B.ink(p.accent));
  sample.querySelector('img').src=url||B.logo(p);
  sample.querySelector('.sample-bar b').textContent=p.name||'İşletme';
  sample.querySelector('strong').textContent=p.menuTitle||'Menü';
  sample.querySelector('span').textContent=p.slogan;
  const product=products().find(x=>!x.archived&&x.available&&x.kind==='drink')||products().find(x=>!x.archived&&x.available);
  sample.querySelector('.sample-main b').textContent=product?.name||'Örnek ürün';
  sample.querySelector('.sample-main small').textContent=product?product.price.toLocaleString('tr-TR')+' ₺':'';
  $('brand-code').textContent=p.accent.toUpperCase();
 }
 function fill(){
  release();dirty=false;lock(false);
  if(!B.data){message('Profil alınamadı. Bağlantıyı kontrol edip Yenile düğmesine basın.',true);return}
  const p=B.data.profile||B.defaults;rev=B.data.revision;photo=p.logo;
  for(const [k,v] of Object.entries(p)){
   if(k==='logo')continue;
   if(typeof v==='boolean')get(k).checked=v;else get(k).value=v;
  }
  preview();message(rev?'Yayımdaki profil yüklendi.':'Mevcut menü ayarları gösteriliyor.');
 }
 function edit(){dirty=true;lock(false);preview();message('Yayımlanmamış değişiklikler var.')}
 form.oninput=e=>{
  if(e.target===file||busy)return;
  if(e.target.name==='theme')get('accent').value=B.themes[e.target.value][3];
  edit();
 };
 file.onchange=()=>{
  const f=file.files[0];if(url)URL.revokeObjectURL(url);url='';
  if(f&&(!/^image\/(jpeg|png|webp)$/.test(f.type)||!f.size||f.size>8388608)){release();preview();message('En fazla 8 MB JPG, PNG veya WebP seçin.',true);return}
  if(f)url=URL.createObjectURL(f);edit();
 };
 $('brand-clear').onclick=()=>{release();photo='';edit()};
 revert.onclick=fill;
 reload.onclick=async()=>{
  if(busy||dirty&&!confirm('Kaydedilmemiş profil değişiklikleri bırakılsın mı?'))return;
  const n=++attempt;lock(true);message('Profil yükleniyor…');await B.load();
  if(n===attempt)fill();
 };
 function warn(k,t){const el=get(k);el.closest('details')?.setAttribute('open','');el.focus();message(t,true)}
 form.onsubmit=async e=>{
  e.preventDefault();if(!B.data||busy||!dirty)return;
  const p=read();
  for(const k of ['name','menuTitle','snackTitle'])if(!p[k])return warn(k,'Bu alan boş bırakılamaz.');
  for(const k of ['phone','whatsapp'])if(p[k]&&!/^[1-9]\d{7,14}$/.test(p[k]))return warn(k,'Telefonu ülke koduyla 8–15 rakam olarak girin.');
  for(const k of ['instagram','facebook','tiktok'])if(p[k]&&(!/^[a-zA-Z0-9_][a-zA-Z0-9_.]{0,39}$/.test(p[k])||p[k].includes('..')))return warn(k,'Bağlantı yerine hesabın kullanıcı adını girin.');
  for(const [k,v] of Object.entries(p))if(typeof v==='string'&&/[<>]/.test(v))return warn(k,'Metinde < veya > kullanmayın.');
  const number=p.whatsapp?'WhatsApp siparişleri +'+p.whatsapp+' numarasına yönlenecek.':'WhatsApp siparişleri kapalı olacak.';
  if(!confirm(p.name+' profili herkese açık menüde yayımlansın mı? '+number))return;
  const my=epoch(),n=++attempt;lock(true);message('Yayımlanıyor…');
  try{
   if(file.files[0])p.logo=await catalog.upload(file.files[0],my);
   if(n!==attempt||my!==epoch())return;
   const doc=await rpc('bb_admin_brand',{p_profile:p,p_revision:rev});
   if(n!==attempt||my!==epoch())return;
   B.publish(doc);fill();message('Profil yayımlandı. Açık menüleri yenileyerek değişiklikleri görebilirsiniz.');
  }catch(err){
   if(n!==attempt||my!==epoch())return;
   message(({BRAND_STALE:'Başka bir cihaz profili değiştirdi. Yenile ile son kaydı alın.',BRAND_INVALID:'Bilgileri kontrol edin. Profil yayımlanamadı.',INVALID_PHOTO:'Logo yüklenemedi. Görseli ve bağlantıyı kontrol edin.',BAD_FILE:'Logo okunamadı. Daha küçük bir JPG, PNG veya WebP seçin.',FORBIDDEN:'Yönetici oturumu gerekli.'})[err.message]||'Kayıt doğrulanamadı. Yenile ile son kaydı kontrol edin.',true);
  }finally{if(n===attempt)lock(false)}
 };
 const pick=document.querySelectorAll('.settings-pick button');
 function switchForm(id){
  for(const b of pick){
   const target=b.getAttribute('aria-controls'),selected=id===target;
   b.setAttribute('aria-pressed',String(selected));$(target).hidden=!selected;
  }
  if(id==='identity'&&!busy&&!dirty)fill();
 }
 for(const b of pick)b.onclick=()=>switchForm(b.getAttribute('aria-controls'));
 B.ready.then(fill);
 return {reset(){attempt++;switchForm('settings-form');fill()},open(){if(!busy&&!dirty)fill()}};
};
