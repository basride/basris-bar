/* Televizyon menüsü. Bar ekranında tarayıcıyla açılır; sayfalar kendiliğinden döner, fiyat ve stok 30 saniyede bir yenilenir.
   Panelden bilgi yarışması başlayınca ekran yarışmaya geçer, bitince menüye döner. */
(async()=>{
 'use strict';
 const B=window.BB,S=window.SITE,$=id=>document.getElementById(id),E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),tv=$('tv');
 await Promise.all([B.init(),window.BBBrand?.ready]);
 const tl=n=>Number(n).toLocaleString('tr-TR')+' '+(S.para||'₺'),ad=()=>window.BBBrand?.name||S.marka,logo=S.logoKucuk||'img/logo-k.webp';
 const TR=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',hourCycle:'h23',weekday:'short',hour:'2-digit',minute:'2-digit',day:'numeric'}).formatToParts(new Date(Date.now()+(B.promoClock||0))).map(x=>[x.type,x.value]));return{s:p.hour+'.'+p.minute,dk:+p.hour*60+ +p.minute,h:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),g:+p.day}};
 const GUN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
 const icecek=k=>S.urunler.map((u,i)=>({id:'i'+i,ad:u.ad,r:u.kucuk||u.resim,b:u.resim,f:B.products['i'+i]?.price??u.fiyat,u})).filter(x=>(x.u.grup||S.gruplar?.[0]?.[0]||'alkolsuz')===k&&!B.products[x.id]?.archived);
 const yiyecek=()=>S.atistirma.map((a,i)=>({id:'a'+i,ad:a[0],r:a[5],b:a[5],f:B.products['a'+i]?.price??a[2],foto:1})).filter(x=>!B.products[x.id]?.archived);
 function sayfalar(){
  const c=[];for(const [b,l] of [...(S.gruplar||[['alkolsuz','İçecekler']]).map(([k,a])=>[a==='Alkolsüz'?'Alkolsüz içecekler':a,icecek(k)]),['Atıştırmalıklar',yiyecek()]]){const n=Math.ceil(l.length/6)||0;for(let i=0;i<n;i++)c.push({b,l:l.slice(i*6,i*6+6)})}
  if(!B.tenant&&S.etkinlikler?.length)c.push({b:'Bu hafta barda',e:S.etkinlikler});return c;
 }
 const altYazi=()=>{const t=TR(),y=['Masandaki kodu okut, telefondan sipariş ver'],c=B.settings;
  if(c?.happy_rate>0){const dk=x=>+x.slice(0,2)*60+ +x.slice(3,5);let a=dk(c.happy_start),b=dk(c.happy_end),n=t.dk;if(b<=a){b+=1440;if(n<a)n+=1440}if(n>=a&&n<b)y[1]='Happy Hour: '+c.happy_end.slice(0,5).replace(':','.')+'’ye kadar alkolsüz içeceklerde %'+c.happy_rate}
  if(!y[1]&&!B.tenant&&S.etkinlikler?.length){const s=S.etkinlikler.map(e=>({e,f:(e[0]-t.h+7)%7})).sort((x,z)=>x.f-z.f)[0];y[1]=(s.f===0?'Bu akşam':GUN[s.e[0]])+' '+s.e[1].replace(':','.')+' · '+s.e[2]}return y};
 let no=0,vit=0,yarisma=null,fark=0,duyuru=[],gosterilen=new Set(),sahne=0;
 function menuCiz(){
  if(yarisma||Date.now()<sahne)return;const l=sayfalar();if(!l.length)return;const p=l[no%l.length],yok=x=>!B.available(x.id);
  // sol taraf: o sayfadaki, stokta olan bir ürün. Kokteyllerden biri her gün "gecenin kokteyli" olur.
  const aday=(p.l||icecek('kokteyl')).filter(x=>!yok(x)),gunun=icecek('kokteyl').filter(x=>!yok(x)),kok=gunun.length?gunun[TR().g%gunun.length]:null,ilk=no%l.length===0||!p.l,s=ilk&&kok?kok:aday[vit++%(aday.length||1)]||kok;
  const r=s?.u?.renk||['#ffb04a','#c4480a'],alt=altYazi(),guvenli=B.ready;
  tv.innerHTML=`<section class="sol">${s?`<div class="kat" style="--a:${E(r[0])};--b:${E(r[1])};--y:${E(r[5]||'#fff')}"><div class="dev" aria-hidden="true">${E(s.u?.dev||s.ad)}</div><h1>${E(s===kok&&ilk?'Gecenin kokteyli':s.u?.vurgu||'Yanına iyi gider')}</h1><img class="${s.foto?'foto':''}" src="${E(s.b)}" alt=""><div class="ad">${E(s.ad)}</div>${guvenli?`<div class="f">${E(tl(s.f))}</div>`:''}</div>`:''}</section>
  <section class="sag"><div class="bas"><h2>${E(p.b)}</h2><div><time id="tv-saat">${TR().s}</time><img src="${E(logo)}" alt="${E(ad())}"></div></div><div class="liste">${p.l?p.l.map(x=>`<div class="sat ${yok(x)?'yok':''}"><img class="${x.foto?'foto':''}" src="${E(x.r)}" alt=""><span>${E(x.ad)}</span><b class="fy">${yok(x)?'Bu akşam bitti':guvenli?E(tl(x.f)):''}</b></div>`).join(''):p.e.map(e=>`<div class="etk"><i>${GUN[e[0]]} ${E(e[1].replace(':','.'))}</i><br><b>${E(e[2])}</b><p>${E(e[3])}</p></div>`).join('')}</div>${duyuru.length?`<div class="alt duyuru"><span>${E(duyuru[no%duyuru.length].body)}</span></div>`:`<div class="alt">${alt.map(x=>`<span>${E(x)}</span>`).join('')}</div>`}</section>`;
  l.concat(l)[(no%l.length)+1]?.l?.forEach(x=>{new Image().src=x.b});
 }
 /* ---- panelden gelen duyuru: ilk gelişinde ve her tam turda bütün ekranı kaplar, arada alt şeritte durur ---- */
 function duyuruCiz(d){sahne=Date.now()+9000;tv.innerHTML=`<section class="duy"><img src="${E(logo)}" alt=""><h1 class="${d.body.length>60?'uzun':''}">${E(d.body)}</h1></section>`;setTimeout(()=>{sahne=0;menuCiz()},9000)}
 async function duyuruBak(){try{const l=await B.rpc('bb_tv',{});if(!Array.isArray(l))return;const eski=JSON.stringify(duyuru);duyuru=l;if(yarisma)return;const yeni=l.find(x=>!gosterilen.has(x.id));if(yeni){gosterilen.add(yeni.id);duyuruCiz(yeni)}else if(eski!==JSON.stringify(l))menuCiz()}catch{}}
 /* ---- yarışma ---- */
 let yimza='';
 const lig=d=>`<ol>${d.board.slice(0,8).map(t=>`<li><b>${t.rank}</b><span>${E(t.name)}</span><b>${t.points}</b></li>`).join('')}</ol>`;
 function yarisCiz(){
  const d=yarisma,g=JSON.stringify([d.id,d.phase,d.idx,d.teams,d.phase==='ask'?d.answered:d.board]);if(g!==yimza){yimza=g;
   const odul=d.prize?`<p class="bilgi">Ödül: ${E(d.prize)}</p>`:'';
   if(d.phase==='done')tv.innerHTML=`<section class="yar tek"><div class="yar-sol"><h1>${d.board.length&&d.board[0].points?'Kazanan: '+E(d.board[0].name):'Yarışma bitti'}</h1>${odul}${lig(d)}</div></section>`;
   else if(d.phase==='lobby')tv.innerHTML=`<section class="yar"><div class="yar-sol"><div class="sn" id="sn"></div><h1>Bilgi yarışması başlıyor</h1><p class="bilgi">Masandaki kodu okut, menüde “Yarışmaya katıl”a dokun.</p>${odul}</div><div class="yar-sag"><h2>${d.teams} takım hazır</h2>${`<ol>${d.board.slice(0,8).map(t=>`<li><b>${t.table_no}</b><span>${E(t.name)}</span></li>`).join('')}</ol>`}</div></section>`;
   else tv.innerHTML=`<section class="yar"><div class="yar-sol"><div class="sn" id="sn"></div><h1>${E(d.q.tr.q)}</h1><div class="ss">${d.q.tr.a.map((a,i)=>`<div class="${d.phase==='reveal'?i===d.correct?'d':'s':''}"><em>${'ABCD'[i]}</em>${E(a)}</div>`).join('')}</div></div><div class="yar-sag"><h2>${d.phase==='ask'?`Soru ${d.idx+1} / ${d.total}`:'Puan durumu'}</h2>${lig(d)}${d.phase==='ask'?`<p class="bilgi">${d.answered} / ${d.teams} cevap</p>`:''}</div></section>`;
  }
  const s=$('sn');if(s)s.textContent=Math.ceil(Math.max(0,(Date.parse(d.ends_at)-Date.now()-fark)/1000));
 }
 async function yarisBak(){let bekle=6000;try{const d=await B.rpc('bb_quiz',{op:'state',data:{}}),gec=d?.phase==='done'&&Date.parse(d.ends_at)-Date.parse(d.server_now)<480e3;
   if(d&&!gec){fark=Date.parse(d.server_now)-Date.now();yarisma=d;sahne=0;yarisCiz();bekle=d.phase==='done'?6000:Math.max(350,Math.min(2000,Date.parse(d.ends_at)-Date.parse(d.server_now)+150))}
   else if(yarisma){yarisma=null;yimza='';menuCiz()}}catch{}setTimeout(yarisBak,bekle)}
 /* ---- canlı fiyat ---- */
 async function yenile(){
  const eski=JSON.stringify([B.products,B.settings]),hazir=B.ready;
  if(await B.refreshPromo()){
   if(!hazir||B.initialSignature&&B.signature(B.promo.products)!==B.initialSignature)return location.reload();
   B.settings={...B.promo.settings};B.products=Object.fromEntries(B.promo.products.map(p=>[p.id,p]));$('bag').hidden=true;if(eski!==JSON.stringify([B.products,B.settings]))menuCiz();
  }else{$('bag').hidden=false;$('bag').textContent='Bağlantı yok, yeniden deneniyor'}
 }
 if(!B.ready){$('bag').hidden=false;$('bag').textContent='Fiyatlar bekleniyor'}
 menuCiz();setInterval(()=>{if(Date.now()<sahne)return;no++;if(duyuru.length&&!yarisma&&no%sayfalar().length===0)duyuruCiz(duyuru[Math.floor(no/sayfalar().length)%duyuru.length]);else menuCiz()},14000);duyuruBak();setInterval(duyuruBak,15000);setInterval(yenile,30000);setInterval(()=>{const t=$('tv-saat');if(t)t.textContent=TR().s;if(yarisma)yarisCiz()},250);yarisBak();
 /* ---- ekran uyumasın, düğme ve imleç kendiliğinden kaybolsun ---- */
 let kilit=null,gizle=0;const uyanik=async()=>{try{if(!document.hidden)kilit=await navigator.wakeLock?.request('screen')}catch{}};uyanik();document.addEventListener('visibilitychange',uyanik);
 const goster=()=>{document.body.classList.remove('gizli');clearTimeout(gizle);gizle=setTimeout(()=>document.body.classList.add('gizli'),5000)};for(const e of ['mousemove','keydown','touchstart'])addEventListener(e,goster,{passive:true});goster();
 $('tam').onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>{});
})();
