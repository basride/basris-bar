'use strict';
window.setupQuote=({$,E,plans,date,canView})=>{
 const brand=window.MasavyaBrand,box=$('quote-box'),root=$('quote-content');
 if(!brand||!box)return;
 const levels=Object.keys(plans);
 const features=[
  ['QR menü ve ürün yönetimi',0],['Masa, sipariş ve adisyon',0],['Personel ve temel raporlar',0],
  ['Stok ve reçete yönetimi',1],['Ürün maliyeti takibi',1],['Akıllı satış analizi',2],['Ürün satış performansı',2]
 ];
 const taxes={none:'KDV durumu belirtilmedi',included:'KDV dahil',excluded:'KDV hariç'};
 const fmt=n=>(n/100).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})+' ₺';
 const percent=n=>'%'+(n/100).toLocaleString('tr-TR',{maximumFractionDigits:2});
 const day=s=>new Date(s+'T12:00:00Z');
 const options=(items,current)=>Object.entries(items).map(([k,v])=>'<option value="'+k+'"'+(current===k?' selected':'')+'>'+E(v)+'</option>').join('');
 const ttl=7;
 let active=null,apply=null,pdf=null,load=null;
 function reset(){
  if(box.open)box.close();
  active=apply=null;root.replaceChildren();$('quote-mode').textContent='';
 }
 box.onclose=()=>{if(!box.open)reset()};
 $('quote-exit').onclick=reset;
 function message(t){const s=$('qt-msg');if(s){s.textContent=t;s.hidden=!t}}
 function read(){
  const form=$('qt-form'),f=form.elements;
  if(!form.checkValidity()||!levels.includes(f.plan.value))return null;
  const cents=Math.round(Number(f.price.value)*100),bp=Math.round(Number(f.discount.value)*100);
  if(!Number.isSafeInteger(cents)||cents<0||cents>9999999999||!Number.isInteger(bp)||bp<0||bp>10000)return null;
  const cut=Math.floor((cents*bp+5000)/10000),net=cents-cut;
  const plan=f.plan.value;
  return {...active,cents,bp,taxKey:f.tax.value,plan,label:plans[plan],until:f.until.value,tax:taxes[f.tax.value],
   base:fmt(cents),discount:percent(bp),saving:fmt(cut),total:fmt(net),net:(net/100).toFixed(2)};
 }
 function preview(){
  const q=read(),f=$('qt-form').elements,p=f.plan.value;
  message('');
  $('qt-preview').innerHTML=q?
   '<div class="qt-hero"><div class="sl-line"><strong>'+E(q.label)+'</strong><span>'+E(q.code)+'</span></div><b>'+q.total+' <small>/ ay</small></b><small>'+q.tax+'</small></div>'+
   '<div class="qt-prices"><div class="sl-line"><span>Aylık bedel</span><strong>'+q.base+'</strong></div><div class="sl-line"><span>İndirim ('+q.discount+')</span><strong>'+q.saving+'</strong></div>'+
   '<div class="sl-line"><span>Son geçerlilik</span><strong>'+date(q.until)+'</strong></div></div>':
   '<p class="qt-invalid">Paket, aylık bedel, indirim ve geçerlilik tarihini kontrol edin.</p>';
  $('qt-compare').innerHTML='<table><caption>Paket karşılaştırması</caption><thead><tr><th scope="col">Özellik</th>'+
   levels.map(k=>'<th scope="col" class="'+(p===k?'qt-sel':'')+'">'+E(plans[k])+'</th>').join('')+'</tr></thead><tbody>'+
   features.map(([name,min])=>'<tr><th scope="row">'+name+'</th>'+levels.map((k,i)=>'<td class="'+(p===k?'qt-sel':'')+'"><span aria-hidden="true">'+(i>=min?'✓':'—')+'</span><span class="qt-access">'+(i>=min?'Dahil':'Dahil değil')+'</span></td>').join('')+'</tr>').join('')+'</tbody></table>';
  for(const b of root.querySelectorAll('[data-qt]'))b.disabled=!q||(b.dataset.qt==='file'||b.dataset.qt==='pdf')&&!pdf;
 }
 function open({business,plan,amount,today,sample,issue},callback){
  if(!canView()||box.open)return;
  const until=new Date(+day(today)+ttl*86400000).toISOString().slice(0,10);
  active={business,today,sample,issue,code:'T-'+crypto.randomUUID().slice(0,8).toUpperCase()};apply=callback;
  $('quote-mode').textContent=brand.name+(sample?' · ÖRNEK TEKLİF':' · SATIŞ');
  root.innerHTML='<h3>'+E(business)+'</h3><div class="qt-split"><div><form id="qt-form" autocomplete="off">'+
   '<label>Paket<select name="plan" required>'+options({'':'Paket seçin',...plans},plan)+'</select></label>'+
   '<label>İndirim öncesi aylık bedel (₺)<input type="number" name="price" required step="0.01" min="0" max="99999999.99" inputmode="decimal" value="'+E(amount)+'"></label>'+
   '<div class="qt-pair"><label>İndirim (%)<input type="number" name="discount" required min="0" max="100" step="0.01" value="0" inputmode="decimal"></label>'+
   '<label>Son geçerlilik<input name="until" type="date" min="'+today+'" max="2099-12-31" value="'+until+'" required></label></div>'+
   '<label>KDV bilgisi<select name="tax">'+options(taxes,'none')+'</select></label></form>'+
   '<p class="qt-tip">KDV seçimi yalnızca açıklamayı değiştirir. Vergi hesaplanmaz.</p></div>'+
   '<div><div id="qt-preview" aria-live="polite"></div><p class="qt-tip">Teklif tarihi '+date(today)+' · '+E(brand.email)+'</p></div></div>'+
   '<div id="qt-compare"></div><div class="qt-buttons"><button data-qt="pdf" class="primary">PDF indir</button><button data-qt="file" hidden>PDF paylaş</button>'+
   '<button data-qt="wa">WhatsApp</button><button data-qt="mail">E-posta</button><button data-qt="copy">Metni kopyala</button><button data-qt="apply">Karta aktar</button></div>'+
   '<p class="qt-tip">WhatsApp ve e-posta metin taslağı açar. Alıcıyı sen seçersin. PDF’yi ayrıca ekleyebilirsin. Karta aktarınca net tutar, paket ve özet forma yazılır. Satış aşaması değişmez.</p>'+
   (sample?'<a href="teklif.html#ornek" target="_blank" rel="noopener noreferrer">Sabit müşteri örneğini aç ↗</a>':issue?
    '<div class="dq-intro"><strong>Dijital teklif</strong><p class="qt-tip">Bağlantıyı alan herkes bu teklifi görebilir ve bir kez yanıtlayabilir. Oluşturduğunuzda önceki bağlantı kapanır ve kart “Teklif verildi” aşamasına geçer. Müşteriye otomatik gönderilmez.</p><button type="button" class="primary" data-qt="issue">Özel bağlantı oluştur</button></div>':
    '<p class="qt-tip">Bağlantı oluşturmak için açık bir aday kartını kaydedip teklifi yeniden açın.</p>')+
   '<p role="status" id="qt-msg" hidden></p>';
  const form=$('qt-form');form.onsubmit=e=>e.preventDefault();form.oninput=preview;form.onchange=preview;
  const share=root.querySelector('[data-qt=file]');
  try{share.hidden=!navigator.share||!navigator.canShare?.({files:[new File(['%PDF-1.4'],'teklif.pdf',{type:'application/pdf'})]})}catch{share.hidden=true}
  box.showModal();box.scrollTop=0;preview();
  const token=active;
  if(!pdf){
   load??=import('./teklif-pdf.js?v=401');
   load.then(mod=>{pdf=mod.build;if(active===token)preview()}).catch(()=>{load=null;if(active===token)message('PDF bileşeni yüklenemedi. Sayfayı yenileyin veya metni kopyalayın.')});
  }
 }
 function text(q){
  const list=features.filter(([,i])=>i<=levels.indexOf(q.plan)).map(([n])=>'• '+n).join('\n');
  return (q.sample?'ÖRNEK TEKLİF\n':'')+brand.name+' · '+q.code+'\n'+q.business+' için '+q.label+' paketi\n\n'+
   list+'\n\nAylık bedel '+q.base+'\nİndirim '+q.discount+' ('+q.saving+')\nAylık toplam '+q.total+' · '+q.tax+
   '\n\nTeklif tarihi '+date(q.today)+'\nSon geçerlilik '+date(q.until)+'\n'+brand.email;
 }
 root.onclick=async e=>{
  const b=e.target.closest('[data-qt]'),token=active;
  if(!b||b.disabled||!token||!canView()||!box.open)return;
  const q=read();if(!q)return;
  const act=b.dataset.qt,body=text(q),title=(q.sample?'Örnek · ':'')+brand.name+' · '+q.label+' paketi · '+q.code;
  message('');
  try{
   if(act==='issue'){
    if(!q.issue||q.sample||!confirm(q.business+' · '+q.label+' · '+q.total+' / ay · '+date(q.until)+' tarihine kadar geçerli. Önceki bağlantı kapatılsın ve bu teklif CRM kartına işlensin mi?'))return;
    reset();q.issue({code:q.code,today:q.today,until:q.until,cents:q.cents,bp:q.bp,plan:q.plan,tax:q.taxKey});return;
   }
   if(act==='apply'){
    const line=(q.sample?'Örnek · ':'')+q.code+' · '+date(q.today)+' – '+date(q.until)+' · '+q.label+' · '+q.base+' · '+q.discount+' indirim · '+q.total+' / ay · '+q.tax;
    if(apply(q.plan,q.net,line))reset();else message('Özet için görüşme notunda yeterli yer yok. Notu kısaltın.');
    return;
   }
   if(act==='copy'){
    await navigator.clipboard.writeText(body);
    if(active===token)message('Teklif metni kopyalandı.');return;
   }
   const a=document.createElement('a');a.rel='noopener noreferrer';
   if(act==='wa'||act==='mail'){
    if(act==='wa'){a.target='_blank';a.href='https://wa.me/?text='+encodeURIComponent(body)}
    else a.href='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(body.replaceAll('\n','\r\n'));
    a.click();return;
   }
   if(!pdf)return;
   const file=new File([pdf(q,brand,plans,features,date)],brand.name+'-'+q.code+'.pdf',{type:'application/pdf'});
   if(act==='file'){
    if(!navigator.canShare({files:[file]}))throw Error();
    await navigator.share({files:[file],title});return;
   }
   const url=URL.createObjectURL(file);a.href=url;a.download=file.name;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }catch(err){
   if(active===token&&err.name!=='AbortError')message(act==='file'?'PDF paylaşılamadı. Dosyayı indirip ekleyin.':act==='copy'?'Kopyalama iznini kontrol edin.':'Teklif hazırlanamadı. Bilgileri kontrol edip yeniden deneyin.');
  }
 };
 return {open,reset};
};
