'use strict';
(()=>{
const $=s=>document.querySelector(s),brand=window.MasavyaBrand;
const add=(el,pos,html)=>el.insertAdjacentHTML(pos,html);
const action=(s,fn)=>$(s).addEventListener('click',fn);
const samples=[
 ['Kafe','Yeşil Bahçe','kucuk0','MATCHA','Matcha ve soğuk süt',350,'Kahve molasında siparişleri sıraya al, gün sonunda süt tüketimini ve ürün maliyetini kontrol et.'],
 ['Restoran','Çıtır tavuk','a-tavuk','MUTFAK','Ballı hardal soslu',400,'Rezervasyonları planla, mutfağa iletilen siparişleri izle ve hesabı kişi başına böl.'],
 ['Bar','Mojito','k-mojito','KOKTEYLLER','Taze nane ve lime',850,'Bar ve mutfak siparişlerini ayır, ekip vardiyalarını planla ve gecenin satışlarını incele.']
];
const money=n=>n.toLocaleString('tr-TR',{maximumFractionDigits:2})+' ₺';
const pic=x=>'img/'+x[2]+'.webp';
if($('#paketler')){
 add($('.copy p'),'beforebegin','<div class="mv-tabs" role="group" aria-label="İşletme örneği">'+samples.map(x=>'<button aria-pressed="false">'+x[0]+'</button>').join('')+'</div>');
 $('.copy p').setAttribute('aria-live','polite');
 document.querySelectorAll('.mv-tabs button').forEach((b,i)=>b.onclick=()=>{
  const x=samples[i];
  document.querySelectorAll('.mv-tabs button').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
  $('.copy p').textContent=x[6];$('.drink img').src=pic(x);$('.pinfo b').textContent=x[1];$('.pinfo span').textContent=x[3];$('.pinfo small').textContent=x[4];$('.pinfo div').firstChild.nodeValue=money(x[5])+' ';
  $('.recent div').lastChild.nodeValue=money(x[5]+250);$('.cta .hot').href='yonetim-demo.html?tur='+i;
 });
 add($('.plans'),'beforebegin','<div id="mv-find"><label>En çok neye ihtiyacın var?<select><option value="">Paketleri karşılaştır</option><option value="0">Masa ve sipariş yönetimi</option><option value="1">Stok, reçete ve maliyet</option><option value="2">Ayrıntılı satış analizi</option></select></label><div role="status">Tüm paketlerde QR menü, adisyon ve ekip yönetimi bulunur.</div></div>');
 $('#mv-find select').onchange=e=>{
  const v=e.target.value,a=[...document.querySelectorAll('.plans article')],box=$('#mv-find div');
  a.forEach((el,i)=>el.classList.toggle('mv-match',v===String(i)));
  if(!v){box.textContent='Tüm paketlerde QR menü, adisyon ve ekip yönetimi bulunur.';return}
  const link=a[v].querySelector('a').cloneNode(true);
  link.removeAttribute('data-offer');link.textContent='Teklif iste ↗';link.className='textlink';
  box.replaceChildren(a[v].querySelector('h3').textContent+' · '+a[v].querySelector('p').textContent+' ',link)
 };
 $('.flow .textlink').href='yonetim-demo.html?tur=2';
}
if($('#screen')&&$('#reset')){
 const key=new URLSearchParams(location.search).get('tur');
 add($('.notice'),'afterend','<div class="mv-strip"><div><b>Bir masayı sen yönet</b><p>Siparişi hazırla, servis et ve hesabı böl.</p></div><button class="mv-btn" id="mv-start">Tura başla →</button></div><dialog id="mv-tour" aria-labelledby="mv-title"></dialog>');
 const d=$('#mv-tour');
 let phase=0,n=2,idx=0;
 function render(){
  const x=samples[idx],sum=x[5]+250,cents=sum*100,share=Math.floor(cents/n),extra=cents%n;
  const steps=['Siparişi oluştur','Hazırlamaya başla','Servis et','Hesabı böl','Ödemeyi kaydet','Tekrar dene'];
  const titles=['Misafir menüsü','Yeni sipariş','Mutfak ve bar','Servis edildi','Paylı ödeme','Adisyon kapandı'];
  const item=(url,title,price)=>'<div class="mv-item"><img alt="" src="'+url+'"><b>'+title+'</b><span>'+money(price)+'</span></div>';
  const msg=['İki ürün seçili. Örnek siparişi panele gönder.','Masa 07 siparişi ekibin ekranında.','Ürünler hazır. Masaya götürdüğünde servisi tamamla.','İki misafir hesabı paylaşmak istiyor.','Kişi sayısını değiştirerek payları incele.','Masa 07 yeniden boş. Gerçek ödeme alınmadı.'][phase];
  d.innerHTML='<div class="mv-row"><b>MASA 07 · DEMO</b><button id="mv-close">Kapat ×</button></div><progress max="6" value="'+(phase+1)+'"></progress><h2 id="mv-title" tabindex="-1">'+titles[phase]+'</h2><p>'+msg+'</p>'+
  (phase<4?item(pic(x),x[1],x[5])+item('img/a-patates.webp','Patates kızartması',250):phase===4?'<label>Kişi sayısı<select id="mv-count">'+[2,3,4,5,6,7,8,9,10,11,12].map(k=>'<option'+(k===n?' selected':'')+'>'+k+'</option>').join('')+'</select></label><div role="status" id="mv-shares">'+(extra?extra+' × '+money((share+1)/100)+' + ':'')+(n-extra)+' × '+money(share/100)+'</div>':'<div class="mv-receipt">'+n+' pay kaydedildi · '+Math.floor(sum/100)+' puan kazanılabilir</div>')+
  '<div class="mv-row"><b>Toplam</b><strong>'+money(sum)+'</strong></div><button class="mv-btn" id="mv-next">'+steps[phase]+'</button><a href="kurulum.html">İşletmeni kur →</a>';
  $('#mv-close').onclick=()=>d.close();
  $('#mv-next').onclick=()=>{phase=(phase+1)%6;render()};
  if(phase===4)$('#mv-count').onchange=e=>{n=+e.target.value;render();$('#mv-count').focus()};
  $('#mv-title').focus();d.scrollTop=0
 }
 function start(i){idx=i;phase=0;n=2;d.showModal();render()}
 action('#mv-start',()=>start(idx));
 if(key&&/^[012]$/.test(key))start(+key)
}
if(!$('#account')||!brand||!window.BB||new URLSearchParams(location.search).has('isletme'))return;
add($('#login'),'afterend','<details class="mv-help"><summary>Hesabımı nasıl doğrularım?</summary><p>Hesabının tanımlandığı e-postayı kullan. Gelen kutunu ve spam klasörünü kontrol et. Erişim için destek isterken şifreni veya doğrulama kodunu paylaşma.</p><a href="mailto:'+brand.email+'?subject=Hesap%20deste%C4%9Fi">'+brand.email+'</a></details>');
add($('#link'),'afterend','<div class="mv-receipt"><small>MENÜ ÖNİZLEMESİ</small><b id="mv-label"></b><span>24 örnek ürün · Sipariş kapalı</span></div>');
const summary=()=>{$('#mv-label').textContent=[$('#name').value.trim()||'İşletme adı',$('#category').value].filter(Boolean).join(' · ')};
$('#setup').addEventListener('input',summary);action('#switch',summary);summary();
add($('#panel'),'beforebegin','<p class="mv-receipt">İlk servisten önce ürün fiyatlarını kontrol et, masaları ekle ve QR kodları dene. Sipariş alımını Ayarlar’dan açabilirsin.</p>');
if(!document.currentScript.hasAttribute('data-signup'))return;
// Enable only after SMTP, email confirmation and the numeric OTP template are configured.
add($('#login'),'afterend','<details class="mv-help"><summary>Yeni hesap oluştur</summary><form id="mv-register"><fieldset><label>E-posta<input name="email" autocomplete="email" type="email" maxlength="254" required></label><label>Yeni şifre<input name="pass" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label><button class="primary">Kod iste</button></fieldset></form><form id="mv-verify" hidden><fieldset><label>E-postadaki kod<input name="pin" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required></label><button class="primary">Doğrula</button><button class="minor" type="button" id="mv-back">Başa dön</button></fieldset></form><p id="mv-status" role="status"></p></details>');
const reg=$('#mv-register'),verify=$('#mv-verify'),out=$('#mv-status');
let address='',pending=false;
function reset(){reg.reset();verify.reset();reg.hidden=false;verify.hidden=true;address='';out.textContent=''}
action('#mv-back',reset);
for(const f of [reg,verify])f.onsubmit=async e=>{
 e.preventDefault();if(pending)return;
 pending=true;const first=f===reg;
 const body=first?{email:reg.elements.email.value.trim(),password:reg.elements.pass.value}:{email:address,token:verify.elements.pin.value,type:'email'};
 f.querySelector('fieldset').disabled=true;out.textContent='Kontrol ediliyor…';
 try{
  const r=await BB.request('/auth/v1/'+(first?'signup':'verify'),{method:'POST',body});
  if(r?.access_token)await BB.request('/auth/v1/logout?scope=local',{method:'POST',auth:r.access_token}).catch(()=>{});
  if(first&&!r?.access_token&&r?.id){address=body.email;reg.hidden=true;verify.hidden=false;out.textContent='E-postana gelen kodu gir. Kayıtlı hesabın varsa giriş yap.';verify.elements.pin.focus()}
  else if(!first&&r?.user?.email_confirmed_at){$('#mail').value=address;reset();out.textContent='E-posta doğrulandı. Şifrenle giriş yap.';$('#password').focus()}
  else throw Error()
 }catch{out.textContent=first?'Kayıt doğrulanamadı. Mevcut hesabınla giriş yap veya destek iste.':'Kod doğrulanamadı. Kodu ve süresini kontrol et.'}
 finally{reg.elements.pass.value='';verify.elements.pin.value='';f.querySelector('fieldset').disabled=false;pending=false}
}
window.addEventListener('pagehide',reset)
})();
