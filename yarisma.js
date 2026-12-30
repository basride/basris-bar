/* Masalar arası bilgi yarışması. Panelden başlar, herkes aynı anda aynı soruyu görür: 20 saniye cevap, 8 saniye sonuç.
   Puan ve doğru cevap sunucuda hesaplanır; doğru cevap süre bitmeden telefona gelmez. Bir masa bir takımdır. */
(()=>{
 'use strict';
 const B=window.BB,$=id=>document.getElementById(id),E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),kok=$('oyun');
 let dil='tr';try{dil=B.local.getItem('bar-dil')||'tr'}catch{}
 const L={
  tr:{y:'Bilgi yarışması',bas:'Masalar yarışıyor',acik:'Takımınıza bir ad verin. Bir masa bir takım olur, ilk verilen cevap geçerlidir.',ad:'Takım adı',or:'Örn. Limoncular',kat:'Katıl',hazir:'Hazırsınız!',basla:'Başlamasına',takim:'takım',sure:'Süre',odul:'Ödül',dogru:'Doğru! +{} puan',yanlis:'Bu sefer olmadı.',bos:'Cevap vermediniz.',yetis:'Cevabınız alındı. Sonuç birazdan.',puan:'Puan durumu',son:'Yarışma bitti',biz:'{}. oldunuz, {} puan.',birinci:'Kazandınız!',menu:'Menüye dön',yok:'Şu an yarışma yok',yokac:'Bar ekibi yarışmayı başlatınca bu sayfa kendiliğinden açılır.',kod:'Masanızdaki kodu okutun',kodac:'Yarışmaya katılmak için önce masanızdaki karekodu okutun.',hata:'Bağlantı kurulamadı, yeniden deneniyor.',adh:'1 ile 24 harf arasında bir ad yazın.',izle:'Katılmadan izliyorsunuz.'},
  en:{y:'Quiz',bas:'Table against table',acik:'Give your team a name. One table is one team, and the first answer counts.',ad:'Team name',or:'e.g. The Limes',kat:'Join',hazir:'You’re in!',basla:'Starts in',takim:'teams',sure:'Time',odul:'Prize',dogru:'Correct! +{} points',yanlis:'Not this time.',bos:'No answer given.',yetis:'Answer received. Result coming up.',puan:'Scores',son:'The quiz is over',biz:'You came {}. with {} points.',birinci:'You won!',menu:'Back to the menu',yok:'No quiz right now',yokac:'This page opens by itself when the bar starts one.',kod:'Scan the code on your table',kodac:'Scan your table’s QR code first to join the quiz.',hata:'No connection, trying again.',adh:'Use 1 to 24 characters.',izle:'You’re watching without a team.'},
  de:{y:'Quiz',bas:'Tisch gegen Tisch',acik:'Geben Sie Ihrem Team einen Namen. Ein Tisch ist ein Team, die erste Antwort zählt.',ad:'Teamname',or:'z. B. Die Limetten',kat:'Mitmachen',hazir:'Sie sind dabei!',basla:'Start in',takim:'Teams',sure:'Zeit',odul:'Preis',dogru:'Richtig! +{} Punkte',yanlis:'Diesmal nicht.',bos:'Keine Antwort.',yetis:'Antwort erhalten. Gleich kommt das Ergebnis.',puan:'Punktestand',son:'Das Quiz ist vorbei',biz:'Platz {} mit {} Punkten.',birinci:'Gewonnen!',menu:'Zurück zur Karte',yok:'Gerade kein Quiz',yokac:'Diese Seite öffnet sich von selbst, sobald die Bar startet.',kod:'Code am Tisch scannen',kodac:'Scannen Sie zuerst den QR-Code an Ihrem Tisch.',hata:'Keine Verbindung, neuer Versuch.',adh:'Bitte 1 bis 24 Zeichen.',izle:'Sie schauen ohne Team zu.'},
  ru:{y:'Викторина',bas:'Стол против стола',acik:'Назовите команду. Один стол — одна команда, засчитывается первый ответ.',ad:'Название команды',or:'Например: Лаймы',kat:'Участвовать',hazir:'Вы в игре!',basla:'Начало через',takim:'команд',sure:'Время',odul:'Приз',dogru:'Верно! +{} очков',yanlis:'В этот раз мимо.',bos:'Вы не ответили.',yetis:'Ответ принят. Скоро результат.',puan:'Счёт',son:'Викторина окончена',biz:'Место: {}, очков: {}.',birinci:'Вы победили!',menu:'Вернуться в меню',yok:'Сейчас викторины нет',yokac:'Страница откроется сама, когда бар начнёт игру.',kod:'Отсканируйте код на столе',kodac:'Чтобы участвовать, сначала отсканируйте QR-код на вашем столе.',hata:'Нет связи, пробуем снова.',adh:'От 1 до 24 символов.',izle:'Вы смотрите без команды.'},
  ar:{y:'مسابقة',bas:'طاولة ضد طاولة',acik:'اختر اسمًا لفريقك. كل طاولة فريق واحد، والإجابة الأولى هي المعتمدة.',ad:'اسم الفريق',or:'مثال: الليمون',kat:'انضم',hazir:'أنتم معنا!',basla:'تبدأ خلال',takim:'فرق',sure:'الوقت',odul:'الجائزة',dogru:'صحيح! +{} نقطة',yanlis:'ليس هذه المرة.',bos:'لم تجب.',yetis:'وصلت إجابتك. النتيجة بعد قليل.',puan:'النقاط',son:'انتهت المسابقة',biz:'المركز {}، النقاط: {}.',birinci:'فزتم!',menu:'العودة إلى القائمة',yok:'لا توجد مسابقة الآن',yokac:'ستفتح هذه الصفحة تلقائيًا عندما يبدأ البار المسابقة.',kod:'امسح الرمز على طاولتك',kodac:'للمشاركة امسح أولًا رمز QR الموجود على طاولتك.',hata:'لا يوجد اتصال، نحاول مجددًا.',adh:'من 1 إلى 24 حرفًا.',izle:'أنت تشاهد دون فريق.'}
 }[dil],S=L||{};
 document.documentElement.lang=dil;if(dil==='ar')document.documentElement.dir='rtl';
 document.querySelector('.geri').href=B.link('./');$('ad').textContent=window.BBBrand?.name||window.SITE.marka;window.BBBrand?.ready?.then(()=>$('ad').textContent=BBBrand.name);
 let masa=null;try{const m=JSON.parse(B.session.getItem('bb-table')||'null');if(/^[0-9a-f-]{36}$/i.test(m?.k||''))masa=m}catch{}
 const kim=masa?{table:+masa.n,token:masa.k}:{};$('sag').textContent=masa?({tr:'Masa ',en:'Table ',de:'Tisch ',ru:'Стол ',ar:'طاولة '}[dil]||'')+masa.n:'';
 let d=null,fark=0,imza='',zaman=0,gonderiliyor=null,mesgul=false,hata=false;
 const kalan=()=>Math.max(0,(Date.parse(d.ends_at)-Date.now()-fark)/1000),soru=()=>d.q?.[dil==='tr'?'tr':'en'];
 const lig=()=>d.board.length?`<h2>${E(S.puan)}</h2><ol class="lig">${d.board.map(t=>`<li class="${masa&&t.table_no===+masa.n?'biz':''}"><b>${t.rank}</b><span>${E(t.name)}</span><b>${t.points}</b></li>`).join('')}</ol>`:'';
 const odul=()=>d.prize?`<p class="odul">${E(S.odul)}: ${E(d.prize)}</p>`:'';
 const saatli=ust=>`<div class="sure"><span>${E(ust)}</span><b id="sn"></b></div><div class="cubuk"><i id="cb"></i></div>`;
 function ciz(){
  const g=JSON.stringify(d?[d.id,d.phase,d.idx,d.me?.choice,d.me?.name,d.phase==='ask'?0:d.board,d.phase==='lobby'?d.teams:0,gonderiliyor]:['yok',!!masa,hata]);if(g===imza)return;imza=g;
  if(!d){kok.innerHTML=`<h1>${E(masa?S.yok:S.kod)}</h1><p>${E(masa?S.yokac:S.kodac)}</p>${hata?`<p class="hata">${E(S.hata)}</p>`:''}<a class="ana" href="${E(B.link('./'))}">${E(S.menu)}</a>`;return}
  const katil=masa&&!d.me&&d.phase!=='done'?`<form id="kat"><p>${E(S.acik)}</p><label>${E(S.ad)}<input name="ad" maxlength="24" required autocomplete="off" placeholder="${E(S.or)}"></label><p class="hata" role="alert"></p><button class="ana">${E(S.kat)}</button></form>`:!masa&&d.phase!=='done'?`<p class="odul">${E(S.kodac)}</p>`:'';
  if(d.phase==='lobby')kok.innerHTML=`${saatli(S.basla)}<h1>${E(d.me?S.hazir:S.bas)}</h1>${d.me?`<p class="sonuc">${E(d.me.name)}</p>`:''}${odul()}${katil}<p>${d.teams} ${E(S.takim)}</p>`;
  else if(d.phase==='done')kok.innerHTML=`<h1>${E(d.me?.rank===1&&d.me.points?S.birinci:S.son)}</h1>${d.me?`<p class="sonuc">${E(S.biz.replace('{}',d.me.rank).replace('{}',d.me.points))}</p>`:''}${odul()}${lig()}<p></p><a class="ana" href="${E(B.link('./'))}">${E(S.menu)}</a>`;
  else{
   const q=soru(),ac=d.phase==='reveal',sec=d.me?.choice??gonderiliyor;
   kok.innerHTML=`${saatli((d.idx+1)+' / '+d.total)}<h1>${E(q.q)}</h1>${q.a.map((a,i)=>`<button type="button" class="sik ${ac?i===d.correct?'dogru':i===sec?'yanlis':'soluk':i===sec?'sec':''}" data-i="${i}" ${ac||!d.me||sec!=null?'disabled':''}><em>${'ABCD'[i]}</em><span>${E(a)}</span>${ac&&i===d.correct?'<b aria-hidden="true">✓</b>':''}</button>`).join('')}
    <p class="sonuc" role="status">${d.me?ac?E(sec==null?S.bos:d.me.gain?S.dogru.replace('{}',d.me.gain):S.yanlis):sec!=null?E(S.yetis):'':masa?'':E(S.izle)}</p>${d.me?'':katil}${ac?lig():''}`;
  }
  const f=$('kat');if(f){try{f.elements.ad.value=B.local.getItem('bar-takim')||''}catch{}f.onsubmit=async e=>{e.preventDefault();const ad=f.elements.ad.value.trim(),h=f.querySelector('.hata'),b=f.querySelector('button');if(!ad){h.textContent=S.adh;return}b.disabled=true;try{al(await B.rpc('bb_quiz',{op:'join',data:{...kim,name:ad}}));try{B.local.setItem('bar-takim',ad)}catch{}}catch(x){b.disabled=false;h.textContent=x.message==='QUIZ_NAME'?S.adh:x.message==='INVALID_TABLE'?S.kodac:S.hata}}}
  kok.querySelectorAll('.sik').forEach(b=>b.onclick=async()=>{if(gonderiliyor!=null||d.phase!=='ask')return;gonderiliyor=+b.dataset.i;const idx=d.idx;ciz();try{al(await B.rpc('bb_quiz',{op:'answer',data:{...kim,idx,choice:gonderiliyor}}))}catch{}gonderiliyor=null;oku()});
  say();
 }
 function say(){if(!d)return;const sn=$('sn'),cb=$('cb');if(!sn)return;const k=kalan(),top={lobby:90,ask:20,reveal:8}[d.phase]||1;sn.textContent=Math.ceil(k);cb.style.transform='scaleX('+Math.min(1,k/top)+')'}
 function al(x){if(x)fark=Date.parse(x.server_now)-Date.now();if(d&&x&&d.phase!==x.phase)scrollTo({top:0});d=x;hata=false;ciz()}
 async function oku(){
  if(mesgul)return;clearTimeout(zaman);mesgul=true;
  try{al(await B.rpc('bb_quiz',{op:'state',data:kim}))}catch{hata=true;if(!d)ciz()}
  mesgul=false;const bekle=!d?8000:hata?3000:d.phase==='done'?15000:Math.min(d.phase==='lobby'?4000:5000,kalan()*1000+120+Math.random()*350);zaman=setTimeout(oku,document.hidden?Math.max(bekle,5000):Math.max(400,bekle));
 }
 setInterval(say,200);document.addEventListener('visibilitychange',()=>{if(!document.hidden)oku()});addEventListener('online',oku);oku();
})();
