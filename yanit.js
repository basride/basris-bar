'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=$('content'),modal=document.querySelector('dialog');
 const brand=window.MasavyaBrand;
 const plans={basic:'Başlangıç',pro:'Profesyonel',premium:'Premium'};
 const features=[['QR menü ve ürün yönetimi',0],['Masa, sipariş ve adisyon',0],['Personel ve temel raporlar',0],['Stok ve reçete yönetimi',1],['Ürün maliyeti takibi',1],['Akıllı satış analizi',2],['Ürün satış performansı',2]];
 const taxes={none:'KDV durumu belirtilmedi',included:'KDV dahil',excluded:'KDV hariç'};
 const money=n=>(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₺';
 const date=s=>s.split('-').reverse().join('.');
 const stamp=s=>new Date(s).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
 const key=location.hash.slice(1),demo=key==='ornek';
 let data=null,action='',busy=false;
 function sample(op){
  const iso=n=>new Date(Date.now()+10800000+n*86400000).toISOString().slice(0,10);
  return {business:'Kıyı Kafe',code:'T-ÖRNEK',issued:iso(0),until:iso(7),plan:'pro',cents:85000,bp:1500,net:72250,tax:'included',
   status:op==='view'?'pending':op==='accept'?'accepted':'declined',decided:op==='view'?null:new Date()};
 }
 function draw(r){
  data=null;
  if(!r||r.status==='expired'){
   root.innerHTML='<h1>'+(r?'Teklifin süresi doldu':'Teklif kullanılamıyor')+'</h1><p>Bağlantı geçersiz veya iptal edilmiş olabilir. Güncel teklif için bizimle iletişime geçebilirsiniz.</p>';
   return;
  }
  const level=Object.keys(plans).indexOf(r.plan);
  if(level<0||!['pending','accepted','declined'].includes(r.status))throw Error();
  const q={business:r.business,code:r.code,plan:r.plan,label:plans[r.plan],today:r.issued,until:r.until,base:money(r.cents),
   saving:money(r.cents-r.net),discount:'%'+(r.bp/100).toLocaleString('tr-TR'),total:money(r.net),tax:taxes[r.tax],sample:demo};
  const pending=r.status==='pending';
  root.innerHTML='<div class="line"><span class="tag">FİYAT TEKLİFİ</span><small id="code"></small></div><h1 id="name"></h1>'+
   '<div class="line"><small>Düzenleme '+date(q.today)+'</small><small>Son geçerlilik '+date(q.until)+'</small></div>'+
   '<div class="hero"><div><small>Seçilen paket</small><strong>'+q.label+'</strong></div><div class="amount"><small>Aylık toplam</small><b>'+q.total+'</b><small>'+q.tax+'</small></div></div>'+
   '<div class="line price">Aylık bedel<strong>'+q.base+'</strong></div><div class="line price">İndirim ('+q.discount+')<strong>'+q.saving+'</strong></div>'+
   '<section><h2>Pakete dahil özellikler</h2><ul class="grid">'+features.filter(([,min])=>level>=min).map(([s])=>'<li>'+s+'</li>').join('')+'</ul></section>'+
   '<div class="notice">'+(pending?'<p>Bu teklif bir işletme için geçerlidir. Yanıtınız satış ekibine iletilir. Kabul ettiğinizde otomatik ödeme alınmaz ve abonelik başlamaz.</p>':
   '<h2>'+(r.status==='accepted'?'Teklif kabul edildi':'Teklif reddedildi')+'</h2><p>'+stamp(r.decided)+' · '+(demo?'Örnek yanıt.':'Yanıt kaydedildi.')+'</p>')+'</div>'+
   '<div class="actions"><button data-op="pdf">PDF indir</button>'+(pending?'<button data-op="decline">Reddet</button><button class="primary" data-op="accept">Kabul et</button>':demo?'<button data-op="view">Yeniden dene</button>':'')+'</div>';
  $('name').textContent=r.business;$('code').textContent=r.code;
  data=q;
 }
 async function run(op){
  if(busy)return;
  busy=true;$('alert').textContent='';root.inert=true;
  try{
   if(op==='pdf'){
    if(!data)return;
    const {build}=await import('./teklif-pdf.js?v=401');
    const file=new Blob([build(data,brand,plans,features,date)],{type:'application/pdf'});
    const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=brand.name+'-'+data.code+'.pdf';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   }else{
    root.innerHTML='<p role="status">'+(op==='view'?'Teklif açılıyor…':'Yanıt kaydediliyor…')+'</p>';
    draw(demo?sample(op):await BB.rpc('bb_quote_reply',{p_key:key,p_action:op}));
   }
  }catch{
   if(op==='pdf')$('alert').textContent='PDF indirilemedi. Tekrar deneyin.';
   else root.innerHTML='<h1>Bağlantı kurulamadı</h1><p>Son durumu doğrulamak için teklifi yeniden açın.</p><div class="actions"><button data-op="view">Tekrar dene</button></div>';
  }finally{busy=false;root.inert=false}
 }
 root.onclick=e=>{
  const op=e.target.closest('[data-op]')?.dataset.op;
  if(!op||busy)return;
  if(op==='view'||op==='pdf')return run(op);
  if(!data)return;
  action=op;
  $('confirm-title').textContent=op==='accept'?'Teklifi kabul ediyor musunuz?':'Teklifi reddediyor musunuz?';
  $('summary').textContent=data.business+' · '+data.label+' · '+data.total+' / ay · '+data.tax;
  $('decide').textContent=op==='accept'?'Kabul ediyorum':'Reddediyorum';modal.showModal();
 };
 $('cancel').onclick=()=>modal.close();
 $('decide').onclick=()=>{if(!modal.open||busy)return;modal.close();run(action)};
 window.addEventListener('hashchange',()=>location.reload());
 window.addEventListener('pageshow',e=>{if(e.persisted&&!demo)location.reload()});
 if(demo){$('demo').textContent='Örnek teklif · Yanıtınız kaydedilmez ve kimseye gönderilmez.';run('view')}
 else if(/^[a-f0-9]{64}$/.test(key)){
  root.innerHTML='<h1>Size özel teklif</h1><p>Paketinizi, indirimli fiyatı ve son geçerlilik tarihini inceleyebilirsiniz. Teklifi açtığınızda görüntüleme zamanı ve sayısı kaydedilir. Bu bağlantıyı yalnızca yetkili kişilerle paylaşın.</p><div class="actions"><button class="primary" data-op="view">Teklifi görüntüle</button></div>';
 }else draw(null);
})();
