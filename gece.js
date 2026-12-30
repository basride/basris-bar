/* Gece kolaylıkları: eve dönüş ekranı, su hatırlatması, garsona hazır istek ve bilgi yarışması çağrısı.
   Menüde ve sipariş takibinde ortak çalışır. İçki sayısı yalnız bu telefonda, 6 saat durur; sunucuya ya da panele gitmez.
   Denemek için adresin sonuna ?gece=1 yazılabilir. Taksi durağının numarası icerik.js içindeki "eve" satırından gelir. */
(()=>{
 'use strict';
 const B=window.BB,site=window.SITE,menude=typeof DIL!=='undefined',dil=menude?DIL:'tr';
 const SOZ={
  'Eve dönüş':['Getting home','Heimweg','Дорога домой','العودة إلى المنزل'],
  'Eve nasıl gidelim?':['How are you getting home?','Wie kommen Sie nach Hause?','Как добраться домой?','كيف ستعود إلى المنزل؟'],
  'Kapanış saatimiz {}. İçtiyseniz direksiyona geçmeyin.':['The bar closes at {}. If you’ve been drinking, please don’t drive.','Die Bar schließt um {}. Wenn Sie getrunken haben, fahren Sie bitte nicht.','Бар закрывается в {}. Если вы пили, не садитесь за руль.','يغلق البار الساعة {}. إذا شربت فلا تقد السيارة.'],
  'Taksi çağır':['Call a taxi','Taxi rufen','Вызвать такси','اطلب سيارة أجرة'],'Durağı arayın':['Phone the taxi rank','Taxistand anrufen','Позвонить на стоянку','اتصل بموقف سيارات الأجرة'],'En yakın durağı haritada bulun':['Find the nearest rank on the map','Nächsten Taxistand auf der Karte finden','Найти ближайшую стоянку на карте','ابحث عن أقرب موقف على الخريطة'],
  'Toplu taşıma':['Public transport','Bus und Bahn','Общественный транспорт','المواصلات العامة'],'Gece seferlerini haritada görün':['See night routes on the map','Nachtlinien auf der Karte ansehen','Посмотреть ночные маршруты','شاهد الرحلات الليلية على الخريطة'],
  'Beni alın':['Pick me up','Holt mich ab','Заберите меня','تعالوا لاصطحابي'],'Konumunuzu bir yakınınıza gönderin':['Send your location to someone','Standort an jemanden senden','Отправьте кому-нибудь геопозицию','أرسل موقعك إلى شخص قريب'],
  'Ara':['Call','Anrufen','Звонок','اتصل'],'Bul':['Find','Suchen','Найти','ابحث'],'Aç':['Open','Öffnen','Открыть','افتح'],'Gönder':['Send','Senden','Отправить','إرسال'],'Bekleyin':['Wait','Warten','Ждите','انتظر'],
  'Hesabı iste':['Ask for the bill','Rechnung bitte','Попросить счёт','اطلب الحساب'],'Hesap talebiniz iletildi.':['Your bill has been requested.','Die Rechnung ist angefordert.','Счёт запрошен.','تم طلب الحساب.'],'Kapat':['Close','Schließen','Закрыть','إغلاق'],
  '{} mekânındayım. Beni alabilir misin?':['I’m at {}. Could you pick me up?','Ich bin im {}. Kannst du mich abholen?','Я в {}. Можешь меня забрать?','أنا في {}. هل يمكنك اصطحابي؟'],
  'Ekipten isteyin':['Ask the team','Beim Team bestellen','Попросить персонал','اطلب من الفريق'],'Tek dokunuş yeter, masa numaranız kendiliğinden gider.':['One tap is enough. Your table number goes along.','Ein Tipp genügt, Ihre Tischnummer geht mit.','Одно касание, номер стола отправится сам.','لمسة واحدة تكفي، ورقم طاولتك يُرسل تلقائيًا.'],
  'Peçete':['Napkins','Servietten','Салфетки','مناديل'],'Buz':['Ice','Eis','Лёд','ثلج'],'Su':['Water','Wasser','Вода','ماء'],'Temiz bardak':['Clean glass','Sauberes Glas','Чистый бокал','كأس نظيف'],'Küllük':['Ashtray','Aschenbecher','Пепельница','منفضة'],'Garson':['Waiter','Bedienung','Официант','نادل'],
  'İletildi':['Sent','Gesendet','Отправлено','أُرسل'],'İletilemedi, yeniden deneyin.':['Not sent. Try again.','Nicht gesendet. Bitte erneut.','Не отправлено. Повторите.','لم يُرسل. حاول مرة أخرى.'],
  'Yarışmaya katıl':['Join the quiz','Beim Quiz mitmachen','Участвовать в викторине','انضم إلى المسابقة'],'Yarışma başladı':['Quiz is on','Quiz läuft','Викторина началась','بدأت المسابقة']},
  sira=['en','de','ru','ar'].indexOf(dil),t=x=>sira<0?x:SOZ[x]?.[sira]??x;
 const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),UU=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
 const prova=new URLSearchParams(location.search).get('gece')==='1',oturum=k=>{try{return B.session.getItem(k)}catch{return null}},yerel=(k,v)=>{try{if(v===undefined)return JSON.parse(B.local.getItem(k)||'null');B.local.setItem(k,JSON.stringify(v))}catch{return null}};
 const saat=()=>+new Date(Date.now()+(B.promoClock||0)).toLocaleString('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',hour12:false})%24,gec=()=>prova||saat()>=23||saat()<5;
 const ad=()=>window.BBBrand?.name||site?.marka||'Bar',adres=()=>window.BBBrand?.data?.profile?.address||site?.adres||'';
 const takipKodu=()=>{const k=menude?oturum('bb-last'):location.hash.slice(1);if(menude&&(!B.token||oturum('bb-last-table')!==String(B.token.n)))return null;return UU.test(k||'')?k:null};
 const iste=async tur=>{const k=takipKodu();if(!k)throw Error('NO_ORDER');return B.rpc('bb_guest_request',{p_token:k,p_kind:tur})};

 /* ---- eve dönüş ---- */
 const S1='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">',IK={
  taksi:S1+'<path d="M4 17v-5l2-5h12l2 5v5zM4 12h16M7 17v2m10-2v2M10 4h4"/></svg>',otobus:S1+'<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 21l1-3m7 3-1-3M8.5 14.5h.1m6.8 0h.1"/></svg>',konum:S1+'<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>'};
 let kutu=null,mesaj='';
 function eveAc(){
  kutu??=document.body.appendChild(Object.assign(document.createElement('dialog'),{className:'eve'}));
  const tel=String(site?.eve?.taksi||'').replace(/[^\d+]/g,''),kap=(B.settings?.closing||site?.saat?.kapanis||'').slice(0,5);
  const satir=(i,b,k,d,a)=>`<${a.href?'a':'button type="button"'} class="eve-yol" ${a.href?`href="${E(a.href)}"${a.href.startsWith('tel:')?'':' target="_blank" rel="noopener"'}`:a.oz}><span class="eve-ik">${i}</span><span><b>${E(t(b))}</b><small>${E(t(k))}</small></span><i>${E(t(d))}</i></${a.href?'a':'button'}>`;
  kutu.setAttribute('aria-labelledby','eve-bas');mesaj='';
  kutu.innerHTML=`<div class="eve-ust">${B.tenant?'':`<img src="${E(site?.cephe?.[1]||'img/cephe-k.webp')}" alt="">`}<button type="button" class="eve-kapat" aria-label="${E(t('Kapat'))}">×</button><h2 id="eve-bas">${E(t('Eve nasıl gidelim?'))}</h2></div><div class="eve-ic">${kap?`<p>${E(t('Kapanış saatimiz {}. İçtiyseniz direksiyona geçmeyin.').replace('{}',dil==='tr'?kap.replace(':','.'):kap))}</p>`:''}
   ${tel?satir(IK.taksi,'Taksi çağır','Durağı arayın','Ara',{href:'tel:'+tel}):satir(IK.taksi,'Taksi çağır','En yakın durağı haritada bulun','Bul',{href:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('taksi durağı')})}
   ${satir(IK.otobus,'Toplu taşıma','Gece seferlerini haritada görün','Aç',{href:'https://www.google.com/maps/dir/?api=1&travelmode=transit'})}
   ${satir(IK.konum,'Beni alın','Konumunuzu bir yakınınıza gönderin','Gönder',{oz:'data-konum'})}
   ${takipKodu()?`<button type="button" class="eve-hesap">${E(t('Hesabı iste'))}</button>`:''}<p class="eve-not" role="status"></p></div>`;
  const not=x=>kutu.querySelector('.eve-not').textContent=x;
  kutu.querySelector('.eve-kapat').onclick=()=>kutu.close();kutu.onclick=e=>{if(e.target===kutu)kutu.close()};
  const k=kutu.querySelector('[data-konum]'),paylas=()=>navigator.share?navigator.share({text:mesaj}).catch(e=>{if(e.name!=='AbortError')not(mesaj)}):window.open('https://wa.me/?text='+encodeURIComponent(mesaj),'_blank','noopener');
  k.onclick=async()=>{
   if(mesaj){paylas();return}const yaz=k.querySelector('i');yaz.textContent=t('Bekleyin');k.disabled=true;
   const yer=await new Promise(ok=>{if(!navigator.geolocation)return ok(null);navigator.geolocation.getCurrentPosition(p=>ok(p.coords.latitude.toFixed(5)+','+p.coords.longitude.toFixed(5)),()=>ok(null),{enableHighAccuracy:true,timeout:9000,maximumAge:60000})});
   const q=yer||[ad(),adres()].filter(Boolean).join(' ');mesaj=t('{} mekânındayım. Beni alabilir misin?').replace('{}',ad())+' https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);
   k.disabled=false;yaz.textContent=t('Gönder');paylas();
  };
  const h=kutu.querySelector('.eve-hesap');if(h)h.onclick=async()=>{h.disabled=true;try{await iste('bill');not(t('Hesap talebiniz iletildi.'))}catch{h.disabled=false;not(t('İletilemedi, yeniden deneyin.'))}};
  kutu.showModal();
 }

 /* ---- su hatırlatması: 6 saat içinde en az 2 siparişte toplam 3 alkollü içki olunca, her siparişten sonra bir kez ---- */
 const GECE='bar-gece',alti=6*36e5,kayit=()=>{const a=yerel(GECE);return Array.isArray(a)?a.filter(x=>x&&Date.now()-x.t<alti&&x.n>0):[]};
 const suGerek=()=>{if(!B.acik('su'))return false;const a=kayit(),son=a.at(-1);return a.length>1&&a.reduce((s,x)=>s+x.n,0)>=3&&!son.su};
 const suTamam=()=>{const a=kayit();if(a.length){a.at(-1).su=1;yerel(GECE,a)}};
 window.Gece={eveAc,gec,iste,suGerek,suTamam,
  icki(satirlar){if(!B.acik('su'))return;const n=satirlar.reduce((x,s)=>x+(s.i!==undefined&&site.urunler[s.i]?.grup==='kokteyl'&&!s.tarif?+s.n||1:0),0);if(n)yerel(GECE,[...kayit(),{t:Date.now(),n}].slice(-20))}};

 /* ---- yarışma çağrısı: yalnız masadaki kodu okutanlara ---- */
 const masa=()=>{try{const m=JSON.parse(oturum('bb-table')||'null');return UU.test(m?.k||'')?m:null}catch{return null}};
 const hap=document.createElement('a');hap.className='gece-hap yarisma';hap.href=B.link('yarisma.html');hap.hidden=true;
 async function bak(){if(document.hidden||!navigator.onLine||!masa()||!B.acik('yarisma'))return;try{const s=await B.rpc('bb_quiz',{op:'state',data:{}});hap.hidden=!s||s.phase==='done';hap.textContent=t(s?.phase==='lobby'?'Yarışmaya katıl':'Yarışma başladı')+' →'}catch{}}

 if(menude){
  const yer=document.body.appendChild(Object.assign(document.createElement('div'),{className:'gece-kose'})),ev=document.createElement('button');ev.type='button';ev.className='gece-hap';ev.textContent=t('Eve dönüş');ev.onclick=eveAc;yer.append(hap,ev);
  const ayar=()=>ev.hidden=!gec();ayar();setInterval(ayar,60000);
  const ms=document.querySelector('.ms');
  if(ms){
   const e2=document.createElement('button');e2.type='button';e2.className='dg gece-eve';e2.textContent=t('Eve nasıl gidelim?');e2.onclick=eveAc;ms.append(e2);
   if(takipKodu()&&B.acik('istek')){
    const p=ms.querySelector('p'),ib=ms.querySelector('.ib'),mn=ms.querySelector('.mn');p.textContent=t('Tek dokunuş yeter, masa numaranız kendiliğinden gider.');mn.hidden=true;ib.hidden=true;
    const d=document.createElement('div');d.className='gece-ib';d.innerHTML=[['waiter','Garson'],['napkin','Peçete'],['ice','Buz'],['water','Su'],['glass','Temiz bardak'],['ashtray','Küllük'],['bill','Hesabı iste']].map(([k,a])=>`<button type="button" class="dg" data-tur="${k}">${E(t(a))}</button>`).join('')+'<p class="gece-durum" role="status"></p>';ib.after(d);
    d.onclick=async e=>{const b=e.target.closest('[data-tur]');if(!b||b.disabled)return;const y=b.textContent,du=d.querySelector('.gece-durum');b.disabled=true;du.textContent='';try{await iste(b.dataset.tur);b.textContent=y+' · '+t('İletildi');setTimeout(()=>{b.textContent=y;b.disabled=false},60000)}catch{b.disabled=false;du.textContent=t('İletilemedi, yeniden deneyin.')}};
   }
  }
 }else{
  document.querySelector('main')?.prepend(hap);
  const k=document.getElementById('eve-kart');if(k){k.querySelector('button').onclick=eveAc;const a=()=>k.hidden=!gec();a();setInterval(a,60000)}
 }
 if(!menude)B.ozellikler();
 bak();setInterval(bak,30000);document.addEventListener('visibilitychange',bak);
})();
