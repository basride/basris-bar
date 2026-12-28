'use strict';
(()=>{
 const $=id=>document.getElementById(id), B=window.BB;
 let token='',busy=false,objectURL='',edited=false;
 const reserved=new Set('admin yonetim personel destek basrisbar kurulum kayit support api platform demo system'.split(' '));
 const valid=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s)&&!s.includes('--');
 const address=(slug,path='./')=>{
  const u=new URL(path,location.href);
  if(slug!=='basris-bar')u.searchParams.set('isletme',slug);
  return u.href;
 };
 function status(s='',bad=false){
  $('status').classList.toggle('bad',bad);$('status').textContent=s;
  if(s)$('status').scrollIntoView({block:'nearest'});
 }
 function step(index){
  ['account','business','result'].forEach((id,i)=>{
   $(id).hidden=i!==index;
   const li=document.querySelectorAll('ol li')[i];
   li.classList.toggle('complete',i<index);
   if(i===index)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
  });
  status();document.querySelector('section:not([hidden]) h1').focus({preventScroll:true});window.scrollTo(0,0);
 }
 const lock=on=>{busy=on;document.querySelectorAll('fieldset').forEach(f=>f.disabled=on)};
 function endSession(){
  const auth=token;token='';
  if(auth)B.request('/auth/v1/logout?scope=local',{method:'POST',auth,timeout:5000}).catch(()=>{});
 }
 function preview(){
  if(objectURL)URL.revokeObjectURL(objectURL);
  const f=$('logo').files[0];
  const ok=f&&f.size>0&&f.size<=8388608&&['image/png','image/jpeg','image/webp'].includes(f.type);
  objectURL=ok?URL.createObjectURL(f):'';
  $('logo').setCustomValidity(f&&!ok?'En fazla 8 MB boyutunda JPG, PNG veya WebP seç.':'');
  $('remove').hidden=!f;$('preview').hidden=!ok;
  if(ok)$('preview').src=objectURL;
  else{$('preview').removeAttribute('src');if(f)$('logo').reportValidity()}
 }
 function account(message=''){
  endSession();$('setup').reset();edited=false;preview();update();
  step(0);status(message,!!message);
 }
 function result(res,warning=''){
  if(!valid(res.slug))throw Error('INVALID_RESULT');
  const fresh=res.state==='created';
  $('headline').textContent=fresh?'İşletmen hazır':'İşletmen zaten var';
  $('detail').textContent=fresh?'Premium denemen '+res.ends.split('-').reverse().join('.')+' günü sona erecek. Panelden örnek ürünleri düzenleyebilir ve ilk masanı ekleyebilirsin.':'Bu hesap için yeni kayıt açılmadı. Mevcut panelini ve menünü aşağıdan açabilirsin.';
  $('panel').href=address(res.slug,'yonetim.html');$('menu').href=address(res.slug);
  $('warning').hidden=!warning;$('warning').textContent=warning;
  endSession();$('login').reset();$('setup').reset();preview();step(2);
 }
 const rpc=(op,data={})=>B.rpc('bb_setup_venue',{op,data},token);
 function route(res){
  if(res?.state==='existing'){result(res);return}
  if(res?.state==='ready'){step(1);return}
  if(res?.state==='inactive')return account('İşletme erişimin kapalı. Platform yöneticisiyle iletişime geç.');
  if(res?.state==='assigned')return account('Bu hesap başka bir görev için tanımlı. Kurulum için ayrı bir yönetici hesabı gerekli.');
  throw Error('INVALID_RESULT');
 }
 $('login').onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  lock(true);status('Hesabın kontrol ediliyor…');
  try{
   const session=await B.login($('mail').value.trim(),$('password').value);
   if(!session?.access_token)throw Error('LOGIN');
   token=session.access_token;
   route(await rpc('status'));
  }catch(e){
   const failed=!!token;
   endSession();
   status(/not confirmed|SETUP_DENIED/i.test(e.message)?'Doğrulanmış ve aktif bir hesap kullan.':/invalid login|credentials|^LOGIN$/i.test(e.message)?'E-posta veya şifre hatalı.':failed?'Hesap durumu alınamadı. Lütfen yeniden giriş yap.':'Giriş yapılamadı. Bağlantını kontrol edip tekrar dene.',true);
  }finally{$('password').value='';lock(false)}
 };
 const slugify=s=>s.toLocaleLowerCase('tr-TR').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').slice(0,40).replace(/^-+|-+$/g,'');
 function update(){
  const s=$('slug').value;
  const ok=valid(s)&&!reserved.has(s);
  $('slug').setCustomValidity(!s||ok?'':'Farklı bir bağlantı adı seç. 3–40 karakter ve arada tek tire kullan.');
  $('link').textContent=ok?address(s):'3–40 karakter. Küçük İngilizce harf, rakam ve tire kullan.';
 }
 $('name').oninput=()=>{if(!edited)$('slug').value=slugify($('name').value);update()};
 $('slug').oninput=()=>{edited=!!$('slug').value;update()};
 $('logo').onchange=preview;
 $('remove').onclick=()=>{$('logo').value='';preview()};
 $('switch').onclick=()=>account();
 async function photo(file){
  if(!file)return null;
  const image=await createImageBitmap(file);
  const canvas=document.createElement('canvas'),scale=Math.min(1,768/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();
  const blob=await new Promise(done=>canvas.toBlob(done,'image/webp',.9));
  if(!blob||blob.type!=='image/webp'||blob.size>1048576)throw Error('BAD_FILE');
  return blob;
 }
 async function logo(res,blob){
  if(!/^[a-f0-9-]{36}$/.test(res.site))throw Error('INVALID_SITE');
  const key=res.site+'/'+crypto.randomUUID()+'.webp';
  const rev=await B.rpc('bb_brand',{},token);
  if(rev?.venue!==res.slug||!rev?.revision||!rev?.profile||rev.profile.logo)throw Error('CONFLICT');
  const uploaded=await fetch(BB_CONFIG.url+'/storage/v1/object/bb-menu/'+key,{method:'POST',headers:{apikey:BB_CONFIG.key,Authorization:'Bearer '+token,'Content-Type':'image/webp'},body:blob,signal:AbortSignal.timeout(25000)});
  if(!uploaded.ok)throw Error('UPLOAD');
  const doc=await B.rpc('bb_admin_brand',{p_revision:rev.revision,p_profile:{...rev.profile,logo:key}},token);
  if(doc?.profile?.logo!==key)throw Error('UPDATE');
 }
 $('setup').onsubmit=async e=>{
  e.preventDefault();if(!token||busy)return;
  const data={name:$('name').value.trim(),contact:$('contact').value.trim(),slug:$('slug').value,category:$('category').value};
  if([data.name,data.contact].some(s=>s.length<2||/[<>]/.test(s)))return status('Adını ve işletme adını kontrol et.',true);
  lock(true);status('İşletmen hazırlanıyor…');
  try{
   let blob;
   try{blob=await photo($('logo').files[0])}catch{return status('Logo okunamadı. Başka bir görsel seç veya logoyu kaldır.',true)}
   const res=await rpc('create',data);
   if(res?.state!=='created')return route(res);
   if(res.slug!==data.slug)throw Error('INVALID_RESULT');
   let warning='';
   if(blob){
    status('İşletmen oluşturuldu. Logon yükleniyor…');
    B.tenant=res.slug;
    try{await logo(res,blob)}catch{warning='İşletmen kaydedildi. Logo yüklemesi doğrulanamadı. Panelde Ayarlar bölümünden kontrol edebilirsin.'}
    finally{B.tenant=''}
   }
   result(res,warning);
  }catch(e){
   if(/SETUP_DENIED|JWT expired|invalid JWT/i.test(e.message))return account('Oturum doğrulanamadı. Yeniden giriş yap.');
   status(({SETUP_INVALID:'Bilgileri ve bağlantı adını kontrol et.',VENUE_TAKEN:'Bu bağlantı adı kullanımda. Farklı bir ad seç.'})[e.message]||'Sonuç doğrulanamadı. Bağlantını kontrol edip tekrar dene. İkinci işletme açılmaz.',true);
  }finally{lock(false)}
 };
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('panel').href);status('Panel bağlantısı kopyalandı.')}
  catch{$('manual').hidden=false;$('manual').textContent=$('panel').href;status('Bağlantıyı seçerek kopyalayabilirsin.')}
 };
 window.addEventListener('pagehide',()=>{if(token){endSession();$('setup').reset();$('login').reset()}});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 if(B&&!new URLSearchParams(location.search).has('isletme'))lock(false);
 else status('Kurulum için platform yöneticisinden aldığın genel bağlantıyı aç.',true);
})();
