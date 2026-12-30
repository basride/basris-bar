/* Müşteriye kolaylıklar: "Geçen seferkinin aynısı", başka gruptaki arama sonuçları, büyük yazı ve menüyü sesli okuma.
   Son sipariş yalnız müşterinin kendi telefonunda durur; sunucuya ya da panele kimlik gitmez. */
(()=>{
 'use strict';
 Object.assign(EN,{'Geçen seferkinin aynısı':'Same as last time','Geçen sefer: {}':'Last time: {}','Sepete eklendi.':'Added to your cart.','Büyük yazı':'Large text','Normal yazı':'Normal text','Menüyü sesli oku':'Read the menu aloud','Okumayı durdur':'Stop reading','Cihazınızda bu dil için ses yok.':'Your device has no voice for this language.','{} sonuç daha: {}':'{} more in {}','Bazı ürünler şu an yok.':'Some items are unavailable right now.'});
 const kok2=document.documentElement,menu=$('#menu'),kartlar=$('.kartlar');
 /* ---- son sipariş ---- */
 const kutu=document.createElement('div');kutu.className='gecen';kutu.hidden=true;kartlar.before(kutu);
 const bosta=document.createElement('button');bosta.type='button';bosta.className='dg gecen-bos';bosta.hidden=true;$('#cart-menu').after(bosta);
 const gecerli=s=>s.a!==undefined?S.atistirma?.[s.a]&&BB.available('a'+s.a):U[s.i]&&BB.available('i'+s.i);
 const son=()=>{const k=oku('bar-son',null);return k&&Array.isArray(k.s)?k.s.filter(s=>s&&(s.a!==undefined?S.atistirma?.[s.a]:U[s.i])):[]};
 window.sonKaydet=l=>{const s=l.map(({n,i,a,boy,sut,buz,tat,tarif,cik,ekler,extras_version})=>JSON.parse(JSON.stringify({n,i,a,boy,sut,buz,tat,tarif,cik,ekler,extras_version})));if(s.length)sakla('bar-son',{t:Date.now(),s})};
 function gecenYaz(){
  const l=son(),v=l.filter(gecerli);kutu.hidden=!v.length;bosta.hidden=!v.length;if(!v.length)return;
  bosta.textContent=T('Geçen seferkinin aynısı');
  kutu.innerHTML=`<div class="gecen-r" aria-hidden="true">${v.slice(0,4).map(s=>`<img class="${s.a!==undefined?'yiy':''}" src="${kac(s.a!==undefined?S.atistirma[s.a][5]:U[s.i].kucuk||U[s.i].resim)}" alt="">`).join('')}</div><div class="gecen-y"><p>${kac(T('Geçen sefer: {}').replace('{}',v.map(s=>s.n+' × '+sAd(s)).join(', ')))}</p>${v.length<l.length?`<small>${kac(T('Bazı ürünler şu an yok.'))}</small>`:''}</div><button type="button" class="dg">${kac(T('Geçen seferkinin aynısı'))}</button>`;
  $('button',kutu).onclick=ekle;
 }
 function ekle(){
  const v=son().filter(gecerli);if(!v.length)return;
  for(const {n,...s} of v){const x=cleanCartLine({...s});delete x.reviewExtras;const k=JSON.stringify(x),e=sepet.find(y=>JSON.stringify({...y,n:undefined})===k);e?e.n=Math.min(99,e.n+n):sepet.push({...x,n:Math.max(1,Math.min(99,n||1))})}
  sepetYaz();bildirim(T('Sepete eklendi.'));
 }
 bosta.onclick=ekle;
 $('#onay').addEventListener('click',e=>{if(!BB.token&&!e.defaultPrevented&&sepet.length&&masaGecerli()&&S.whatsapp&&navigator.onLine)window.sonKaydet(sepet)});
 $('.sepet').addEventListener('close',gecenYaz);gecenYaz();
 /* ---- aranan şey öbür grupta varsa söyle ---- */
 const diger=document.createElement('button');diger.type='button';diger.className='dg bos arama-diger';diger.hidden=true;$('#menu-bos').after(diger);
 window.aramaDiger=q=>{
  diger.hidden=true;kutu.classList.toggle('gizli',!!q);if(!q||!S.gruplar)return;
  for(const [k,ad] of S.gruplar){if(k===G)continue;const say=U.filter((u,i)=>(u.grup||ilkGrup)===k&&!BB.products['i'+i]?.archived&&ARAMA.uygun(q,SO.urunler[i],aramaMetin(i))).length;
   if(say){const p=T('{} sonuç daha: {}').split('{}');diger.textContent=p[0]+say+p[1]+ad+(p[2]||'');diger.onclick=()=>{grupAc(k);setTimeout(()=>menu.scrollIntoView(),60)};diger.hidden=false;return}}
 };
 suz(filtre);
 /* ---- büyük yazı ve sesli okuma ---- */
 const kutu2=$('.mv-tools')||$('.mt'),dugme=c=>{const b=document.createElement('button');b.type='button';b.className=c;kutu2.append(b);return b};
 const bB=dugme('mv-buyuk');let buyuk=oku('bar-buyuk',false);
 const bYaz=()=>{kok2.classList.toggle('buyukyazi',buyuk);bB.setAttribute('aria-pressed',buyuk);bB.innerHTML=`<b aria-hidden="true">Aa</b> ${kac(T(buyuk?'Normal yazı':'Büyük yazı'))}`};
 bB.onclick=()=>{buyuk=!buyuk;sakla('bar-buyuk',buyuk);bYaz()};bYaz();
 const ses=window.speechSynthesis;if(!ses||!window.SpeechSynthesisUtterance)return;
 const sB=dugme('mv-ses'),kod={tr:'tr-TR',en:'en-GB',de:'de-DE',ru:'ru-RU',ar:'ar-SA'}[DIL]||'tr-TR',para={tr:'lira',en:'lira',de:'Lira',ru:'лир',ar:'ليرة'}[DIL];
 let sira=[],no=0,cal=false;ses.getVoices();
 const uyar=x=>x.lang.replace('_','-').slice(0,2)===kod.slice(0,2);
 const sYaz=()=>{sB.setAttribute('aria-pressed',cal);sB.innerHTML=`<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${cal?'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>':'<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'}</svg> ${kac(T(cal?'Okumayı durdur':'Menüyü sesli oku'))}`};
 const sil=()=>$$('.kart.okunuyor').forEach(k=>k.classList.remove('okunuyor'));
 function dur(){cal=false;sil();ses.cancel();sYaz()}
 function okuSira(){
  sil();if(!cal||no>=sira.length)return dur();
  const [k,i]=sira[no],u=U[i],m=new SpeechSynthesisUtterance([u.ad,u.tur,u.aciklama,u.fiyat+' '+para].filter(Boolean).join('. ')),v=ses.getVoices().find(uyar),su=no;
  m.lang=kod;if(v)m.voice=v;m.rate=.95;m.onend=()=>{if(cal&&no===su){no++;okuSira()}};m.onerror=e=>{if(cal&&no===su&&!['canceled','interrupted'].includes(e.error))dur()};
  k.classList.add('okunuyor');k.scrollIntoView({block:'center',behavior:sakin?'auto':'smooth'});ses.speak(m);
 }
 sB.onclick=()=>{if(cal)return dur();const v=ses.getVoices();if(v.length&&!v.some(uyar)){bildirim(T('Cihazınızda bu dil için ses yok.'));return}sira=$$('.kart').map((k,i)=>[k,i]).filter(([k])=>!k.hidden);if(!sira.length)return;ses.cancel();no=0;cal=true;sYaz();okuSira()};
 addEventListener('pagehide',()=>ses.cancel());sYaz();
})();
