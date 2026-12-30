/* Barın ek bölümleri: durum etiketi, üst şerit, barmen seçsin, etkinlikler, müzik kutusu, bilgi, masadan istek, mevsim, Wi-Fi, para birimi, bardak dolum animasyonu */
/* ---- çoklu para birimi (USD: 50, EUR: 55) ---- */
let PARA=(()=>{try{return window.BB.local.getItem('bar-para')||'TRY'}catch{return'TRY'}})();
lira=n=>{
  const k=(window.SITE?.kurlar?.[PARA])||(PARA==='USD'?50:PARA==='EUR'?55:1);
  const v=n/k;
  if(PARA==='USD')return'$'+v.toFixed(v%1?2:0);
  if(PARA==='EUR')return'€'+v.toFixed(v%1?2:0);
  return v.toLocaleString('tr-TR')+' ₺';
};
/* ---- bardak dolum ve neon ilerleme çubuğu ---- */
const ilerleGuncelle=()=>{
  const top=scrollY,max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  const oran=Math.min(1,Math.max(0,top/max));
  const cubuk=$('#ilerle-dolu');if(cubuk)cubuk.style.width=(oran*100)+'%';
  const sivi=$('#bardak-sivi');if(sivi){const h=13*oran;sivi.setAttribute('y',18-h);sivi.setAttribute('height',h)}
};
addEventListener('scroll',ilerleGuncelle,{passive:true});addEventListener('resize',ilerleGuncelle);ilerleGuncelle();
/* ---- durum etiketi ve üst şerit ---- */
let ubKapali='',sonFirsat=null,aksamEl=typeof gorunum?.evening==='boolean'?gorunum.evening:null;const UB=$('.ub');
const ust=$('.ust'),navBtn=$('#mobil-nav'),siteNav=$('#site-nav'),navMedia=matchMedia('(max-width: 1020px)');
function navKapat(focus=false){ust.classList.remove('nav-open');navBtn.setAttribute('aria-expanded','false');if(focus)navBtn.focus()}
navBtn.onclick=()=>{if(ust.classList.contains('nav-open'))navKapat();else{ust.classList.add('nav-open');navBtn.setAttribute('aria-expanded','true')}};
siteNav.addEventListener('click',e=>{if(e.target.closest('a'))navKapat()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ust.classList.contains('nav-open'))navKapat(true)});document.addEventListener('click',e=>{if(ust.classList.contains('nav-open')&&!ust.contains(e.target))navKapat()});navMedia.addEventListener?.('change',()=>navKapat());
const ustOlc=()=>document.documentElement.style.setProperty('--ust-y',Math.ceil(ust.getBoundingClientRect().height)+'px');new ResizeObserver(ustOlc).observe(ust);ustOlc();
function saatYaz(){
  const d=DR(),e=$('.du'),ac=nk(S.saat.acilis),durum=d.acik?T('Şu an açık'):T('Kapalı • {}’da açılır').replace('{}',ac);
  if(e.textContent!==durum){e.className='du '+(d.acik?'ac':'kp2');e.textContent=durum}
  const fk=d.firsat&&d.firsatKalan>0?` — ${T('bitimine {} dk').replace('{}',d.firsatKalan)}`:'';
  const y=d.az||(d.firsat?S.firsat.yazi+fk:'');const tip=d.az?'az':'f';if(!y)ubKapali='';
  UB.hidden=!y||ubKapali===tip;UB.classList.toggle('az',!!d.az);if($('span',UB).textContent!==y)$('span',UB).textContent=y;
  document.documentElement.style.setProperty('--ub',UB.hidden?'0px':UB.offsetHeight+'px');
  if(sonFirsat!==d.firsat){sonFirsat=d.firsat;sepetYaz();promoRender();tutarYaz()}else sepetUyari();
  const aksam=aksamEl??d.aksam;if(document.body.classList.contains('aksam')!==aksam)aksamSirala(aksam);
  etkinlikYaz();ustOlc();
}
$('button',UB).onclick=()=>{ubKapali=UB.classList.contains('az')?'az':'f';saatYaz()};addEventListener('resize',saatYaz);
function saatListYaz(){$('.st2').innerHTML=[['Her gün',S.saat.acilis+' – '+S.saat.kapanis],['Mutfak son sipariş',S.saat.mutfak],['Bar son sipariş',S.saat.bar],...(S.firsat?.oran?[['Happy Hour',`${S.firsat.bas} – ${S.firsat.bit} (%${S.firsat.oran})`]]:[])].map(([a,b])=>`<dt>${kac(T(a))}</dt><dd>${nk(b)}</dd>`).join('')}saatListYaz();
/* ---- akşam sırası: kokteyl ve atıştırmalıklar üste, kahveler alta ---- */
function aksamSirala(v){document.body.classList.toggle('aksam',v);$('#maksam').setAttribute('aria-pressed',v);const m=$('#menu'),a=$('.atis');if(a)v?m.before(a):m.after(a);const k=S.gruplar.findIndex(g=>g[0]===S.yasSor);if(v?k>0:k===0){S.gruplar=S.gruplar.slice().reverse();grYaz()}}
$('#maksam').onclick=()=>{aksamEl=!document.body.classList.contains('aksam');aksamSirala(aksamEl);$('#maksam').scrollIntoView({block:'center'})};
/* ---- açıklamaları gizle ---- */
const SD=$('#msade'),sadeYaz=v=>{document.body.classList.toggle('sade',v);SD.setAttribute('aria-pressed',v);SD.textContent=T(v?'Açıklamaları göster':'Açıklamaları gizle');sakla('bar-sade',v)};SD.onclick=()=>sadeYaz(!document.body.classList.contains('sade'));sadeYaz(oku('bar-sade',false));
/* ---- menü kartı resimleri ---- */
const KP=$('.kartp');
function kartYaz(){
 const satir=(ad,fiyat,detay='')=>`<li><span><strong>${kac(ad)}</strong>${detay?'<small>'+kac(detay)+'</small>':''}</span><b>${kac(fiyat)}</b></li>`;
 const icecek=LI().map(i=>{const u=U[i];return satir(u.ad,lira(u.fiyat),kok(u)?T('Alkolsüz')+' '+lira(S.alkolsuzKokteyl):sade(u)?'':S.boylar.map(b=>b[0]+' '+lira(u.fiyat+b[1])).join(' · '))}).join('');
 const atis=S.atistirma.filter((a,i)=>!BB.products["a"+i]?.archived).map(a=>satir(a[0],lira(a[2]))).join('');
 $('div',KP).innerHTML=`<section class="canli-menu"><img class="canli-logo" src="${S.logoKucuk||S.logo}" alt="${kac(S.marka)}"><h2>${kac(T('Menü kartı'))}</h2><h3>${kac(S.gruplar.find(g=>g[0]===G)[1])}</h3><ul>${icecek}</ul><h3>${T('Atıştırmalıklar')}</h3><ul>${atis}</ul><p>${kac(S.vergi)}${PARA==='TRY'?'':' · '+kac(T('Döviz fiyatları sabit kur üzerinden hesaplanır.'))}</p></section>`;
}
$('#mkart').onclick=()=>{kartYaz();KP.showModal();KP.scrollTop=0};
$$('.kp').forEach(b=>b.onclick=()=>b.closest('dialog').close());[KP,$('.sirp')].forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
/* ---- barmenin sırrı ---- */
const SP=$('.sirp');document.addEventListener('click',e=>{const b=e.target.closest('[data-sir]');if(!b)return;const u=U[b.dataset.sir];SP.style.cssText=renk(u);$('h2',SP).textContent=u.ad;$('dl',SP).innerHTML=['Bu tarifin sırrı ne?','Hangi bardakta gelir?','Hangi müzikle iyi gider?'].map((s,i)=>`<dt>${kac(T(s))}</dt><dd>${kac(u.sir[i])}</dd>`).join('');SP.showModal()});
/* ---- kararsızım: barmen seçsin ---- */
let bsS=0;function barmenSec(){const l=LI().filter((i,j,a)=>a.length===1||i!==bsS),i=l[Math.floor(Math.random()*l.length)],a=S.atistirma.findIndex((x,j)=>BB.available("a"+j)&&x.includes(U[i].ad)),n=++bsN;bsS=i;$$('.rs [aria-pressed]').forEach(x=>x.setAttribute('aria-pressed',false));const bit=()=>oneriYaz(i,a);if(sakin)return bit();let k=0;const t=()=>{if(n!==bsN)return;if(k++>8)return bit();const j=l[k%l.length],u=U[j];RB.style.cssText=renk(u);$('.ro').innerHTML=`<b aria-hidden="true">?</b>${urun(u)}`;setTimeout(t,70+k*22)};t()}
window.bsN=window.bsN||0;$('[data-bs]').onclick=barmenSec;
/* ---- etkinlikler (.ics takvime ekle dahil) ---- */
const AY=T('Oca,Şub,Mar,Nis,May,Haz,Tem,Ağu,Eyl,Eki,Kas,Ara').split(','),GN=T('Pazar,Pazartesi,Salı,Çarşamba,Perşembe,Cuma,Cumartesi').split(','),GT='Pazar,Pazartesi,Salı,Çarşamba,Perşembe,Cuma,Cumartesi'.split(','),AT='Ocak,Şubat,Mart,Nisan,Mayıs,Haziran,Temmuz,Ağustos,Eylül,Ekim,Kasım,Aralık'.split(',');
const icsIndir=(ad,aciklama,yil,ay,gun,saatStr,id)=>{
  const [sa,dk2]=saatStr.split(':').map(Number);
  const pad=n=>String(n).padStart(2,'0');
  const d1=new Date(Date.UTC(yil,ay,gun,sa-3,dk2));
  const d2=new Date(d1.getTime()+2*60*60*1000);
  const fmt=d=>`${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  const esc=t=>String(t).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
  const enc=new TextEncoder(),fold=line=>{let a='',s='';for(const c of line){if(enc.encode(s+c).length>75){a+=s+'\r\n';s=' '}s+=c}return a+s};
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Digital Menu//Events//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:basris-bar-${id}-${fmt(d1)}@basride.github.io`,`DTSTAMP:${fmt(new Date())}`,`DTSTART:${fmt(d1)}`,`DTEND:${fmt(d2)}`,`SUMMARY:${esc(ad)}`,`DESCRIPTION:${esc(aciklama)}`,`LOCATION:${esc(S.adres||S.marka)}`,'END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));a.download=`${ad.toLowerCase().replace(/\s+/g,'-')}.ics`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
let onceEtkinlik='';function etkinlikYaz(){const b=TRS(),anahtar=[b.y,b.a,b.g,...S.etkinlikler.map(e=>e[0]===b.h&&b.m>dk(e[1])+60)].join();if(anahtar===onceEtkinlik)return;onceEtkinlik=anahtar;$('.el').innerHTML=S.etkinlikler.map((e,j)=>{let f=(e[0]-b.h+7)%7;if(!f&&b.m>dk(e[1])+60)f=7;return[f,e,j]}).sort((a,c)=>a[0]-c[0]).map(([f,e,j])=>{const t=new Date(Date.UTC(b.y,b.a-1,b.g+f)),y=t.getUTCFullYear(),g=t.getUTCDate(),a=t.getUTCMonth();return`<article style="--c:${e[4]}"><div class="tr"><b>${g}</b><span>${AY[a]}</span></div><div><small>${f?GN[e[0]]:kac(T('Bugün'))}, ${nk(e[1])}</small><h3>${kac(e[2])}</h3><p>${kac(e[3])}</p><div class="etk-butonlar"><a class="dg" target="_blank" rel="noopener" href="${wa(`Merhaba, ${g} ${AT[a]} ${GT[e[0]]} saat ${e[1].replace(':','.')} ${SO.etkinlikler[j][2]} etkinliği için yer ayırtmak istiyorum. Kişi sayısı: `)}">${kac(T('Yer ayırt'))}</a><button type="button" class="dg bos" data-ics="${j}" data-y="${y}" data-a="${a}" data-g="${g}">${kac(T('Takvime ekle'))}</button></div></div></article>`}).join('')}
$('.el').addEventListener('click',e=>{const b=e.target.closest('[data-ics]');if(!b)return;const ev=S.etkinlikler[+b.dataset.ics];icsIndir(ev[2],ev[3],+b.dataset.y,+b.dataset.a,+b.dataset.g,ev[1],+b.dataset.ics)});
/* ---- bilgi, masadan istek ve Wi-Fi kopyalama ---- */
$('.sr').innerHTML=S.sorular.map(([a,b])=>`<details name="sss"><summary>${kac(a)}</summary><p>${kac(b)}</p></details>`).join('');
const istekYaz=()=>{$('.ib').innerHTML=S.istekler.map((x,j)=>`<a class="dg" target="_blank" rel="noopener" href="${masaGecerli()?wa(masaYazi()+SO.istekler[j][1]):'#'}">${kac(x[0])}</a>`).join('')};istekYaz();
$('.ib').addEventListener('click',e=>{if(e.target.closest('a')&&!masaGecerli()){e.preventDefault();const el=$('.ms [data-masa]');el.setCustomValidity(T('Lütfen geçerli bir masa numarası girin.'));el.reportValidity();el.focus()}});
$$('[data-masa]').forEach(e=>{e.value=masa;e.oninput=()=>{if(window.BB.token){$$('[data-masa]').forEach(x=>x.value=masa=window.BB.token.n);return}masa=e.value.replace(/\D/g,'').slice(0,3).replace(/^0+/,'');$$('[data-masa]').forEach(x=>{x.value=masa;x.setCustomValidity('')});try{window.BB.local.setItem('bar-masa',masa)}catch{}istekYaz();sepetYaz();sarkiYaz()}});
const wfBtn=$('#wifi-kopyala');if(wfBtn){wfBtn.onclick=async()=>{const sifre=wfBtn.dataset.sifre||'BasrisBar';try{await navigator.clipboard.writeText(sifre)}catch{const t=document.createElement('textarea');t.value=sifre;document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();if(!ok){const eski=wfBtn.textContent;wfBtn.textContent=T('Kopyalanamadı.');setTimeout(()=>wfBtn.textContent=eski,1800);return}}const eski=wfBtn.textContent;wfBtn.textContent=T('Kopyalandı!');wfBtn.classList.add('ok');setTimeout(()=>{wfBtn.textContent=eski;wfBtn.classList.remove('ok')},1800)}}
/* ---- müzik kutusu ---- */
const MK=$('.mk'),parca=()=>{const n=DR().n;return[...S.muzik].reverse().find(m=>n>=dk(m[0]))||S.muzik[S.muzik.length-1]};
MK.innerHTML=(S.spotify?`<iframe title="Spotify" src="https://open.spotify.com/embed/${S.spotify}" height="152" allow="encrypted-media" loading="lazy"></iframe>`:`<button type="button" class="ca" aria-pressed="false"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="p1" d="M7 4.5v15l13-7.5z"/><path class="p2" d="M6 4h4.4v16H6zM13.6 4H18v16h-4.400z"/></svg></button><div class="mi"><small>${kac(T('Şu an Basri’s Bar’da çalıyor'))}</small><h3></h3><p></p></div><div class="ek2" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="--n:${i}"></i>`).join('')}</div>`)+`<form class="sk"><label for="sarki">${kac(T('Bu akşamki listeye önerin'))}</label><div><input id="sarki" maxlength="80" placeholder="${kac(T('Şarkı ve sanatçı'))}"><a class="dg" target="_blank" rel="noopener">${kac(T('Öner'))}</a></div></form>`;
const sarkiYaz=()=>{const el=$('#sarki'),v=el.value.trim(),a=$('.sk a');el.setCustomValidity('');a.href=v?wa(masaYazi()+'Bu akşamki çalma listesine önerim: '+v):'#';a.setAttribute('aria-disabled',!v)};$('#sarki').oninput=sarkiYaz;$('.sk a').addEventListener('click',e=>{if(!$('#sarki').value.trim()||!navigator.onLine){e.preventDefault();const el=$('#sarki');if(!el.value.trim()){el.setCustomValidity(T('Bir şarkı ve sanatçı yazın.'));el.reportValidity();el.focus()}}});$('.sk').onsubmit=e=>{e.preventDefault();$('.sk a').click()};sarkiYaz();
const AK=[[[50,60,64,65,69],38],[[55,59,64,65,69],43],[[48,59,62,64,67],36],[[57,61,64,67,70],45],[[50,60,64,65,69],38],[[55,59,63,65,68],43],[[52,59,62,67,69],40],[[57,60,61,64,67],45]],EZ=[74,0,72,69,0,67,69,0,76,0,74,72,0,69,0,0,71,72,0,76,0,79,0,76,73,0,70,0,69,0,0,0];
function muzikKur(C,cik){const m=C.createGain(),lp=C.createBiquadFilter(),cm=C.createDynamicsCompressor();lp.type='lowpass';lp.frequency.value=3600;m.gain.value=.95;m.connect(lp);lp.connect(cm);cm.connect(cik);const N=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=N.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const H=C.createBuffer(1,C.sampleRate*4,C.sampleRate),h=H.getChannelData(0);for(let i=0;i<h.length;i++)h[i]=(Math.random()*2-1)*.012+(Math.random()<.00012?(Math.random()-.5)*.35:0);const hs=C.createBufferSource();hs.buffer=H;hs.loop=true;hs.connect(m);hs.start();
 const nt=(f,t,u,g,tip,ek)=>{const o=C.createOscillator(),a=C.createGain();o.type=tip;o.frequency.value=440*2**((f-69)/12);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(g*.35,t+u*.5);a.gain.exponentialRampToValueAtTime(.0008,t+u);o.connect(a);a.connect(m);o.start(t);o.stop(t+u+.05);if(ek){const q=C.createOscillator(),r=C.createGain();q.frequency.value=o.frequency.value*4;r.gain.setValueAtTime(g*.22,t);r.gain.exponentialRampToValueAtTime(.0005,t+.35);q.connect(r);r.connect(m);q.start(t);q.stop(t+.4)}};
 const gr=(t,u,g,f)=>{const s=C.createBufferSource(),b=C.createBiquadFilter(),a=C.createGain();s.buffer=N;b.type='highpass';b.frequency.value=f;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0005,t+u);s.connect(b);b.connect(a);a.connect(m);s.start(t,Math.random());s.stop(t+u+.02)};
 return{olcu(k,t,v){const[ak,bs]=AK[k%8];for(const[z,u]of[[0,1.9],[2.5,1.2]])ak.forEach((n,i)=>nt(n,t+z*v+i*.012,u*v*1.3,.075,'sine',1));[[0,bs],[1,bs+12],[2,bs+7],[3,bs+10]].forEach(([z,n])=>nt(n,t+z*v,v*.95,.2,'triangle'));for(let i=0;i<4;i++){gr(t+i*v,.09,i%2?.13:.05,i%2?1800:6000);gr(t+(i+.64)*v,.05,.045,7000)}nt(26,t,.22,.34,'sine');nt(26,t+2.62*v,.2,.24,'sine');if(k%4>0)for(let i=0;i<4;i++){const n=EZ[(k*4+i)%32];if(n&&(k+i)%5)nt(n,t+(i+(i%2?.14:0))*v,v*1.1,.06,'sine',1)}},kis(t){m.gain.setTargetAtTime(0,t,.15);try{hs.stop(t+.6)}catch{}}}}
if(!S.spotify){let C=null,M=null,k=0,ne=0,z=0,cal=false;const Y=()=>{const p=parca();$('.mi h3').textContent=p[1];$('.mi p').textContent=p[2]};Y();
 const ak=()=>{const v=60/parca()[3];while(ne<C.currentTime+1.2){M.olcu(k++,ne,v);ne+=v*4}};
 $('.ca').setAttribute('aria-label',T('Müziği çal'));$('.ca').onclick=()=>{cal=!cal;$('.ca').setAttribute('aria-pressed',cal);$('.ca').setAttribute('aria-label',T(cal?'Müziği durdur':'Müziği çal'));MK.classList.toggle('cal',cal);clearInterval(z);if(cal){Y();C??=new(window.AudioContext||webkitAudioContext)();C.resume();if(M)M.kis(C.currentTime);M=muzikKur(C,C.destination);ne=C.currentTime+.1;k=0;ak();z=setInterval(ak,400)}else if(M)M.kis(C.currentTime)}}
/* ---- para birimi güncelleme ve butonlar ---- */
function fiyatlariYenile() {
  $$('.para button').forEach(b => b.setAttribute('aria-pressed', b.dataset.para === PARA));
  if (typeof A !== 'undefined' && A?.u) yaz(A.u, false);
  $$('.kart').forEach((k, i) => {
    const u = U[i];
    const stB = k.querySelector('.st b');
    if (stB) stB.textContent = lira(u.fiyat);
    const fl = k.querySelector('.fl');
    if (fl) {
      fl.innerHTML = kok(u)
        ? `${T('Alkolsüz')} <b>${lira(S.alkolsuzKokteyl)}</b>`
        : sade(u) ? '' : S.boylar.map(b => `<span>${kac(b[0])} <b>${lira(u.fiyat + b[1])}</b></span>`).join('');
    }
  });
  if (typeof akYaz === 'function') akYaz();
  if (sonOneri) oneriYaz(...sonOneri);
  if (KP.open) kartYaz();
  if (typeof sepetYaz === 'function') sepetYaz(); if(typeof promoRender==='function')promoRender();
  const kur=$('#sepet-kur');kur.hidden=PARA==='TRY';kur.textContent=T('Tahmini kur; hesap TL üzerinden yapılır.');
}

$('.dilm summary span').textContent=DIL.toUpperCase();document.addEventListener('click',e=>{const d=$('.dilm');if(d.open&&!d.contains(e.target))d.open=false});$('.dilm').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.currentTarget.open){e.currentTarget.open=false;$('summary',e.currentTarget).focus()}});
$$('[data-dil]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.dil===DIL);b.onclick=()=>{if(b.dataset.dil===DIL)return;if(B)bitir(p>=.5);try{window.BB.local.setItem('bar-dil',b.dataset.dil);window.BB.session.setItem('bar-view-v12',JSON.stringify({group:G,product:su,filter:filtre,search:$('#menu-ara').value,scroll:scrollY,evening:aksamEl}));window.BB.session.setItem('bar-intro-seen','1');history.scrollRestoration='manual'}catch{}location.reload()}});
$$('.para button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.para===PARA);b.onclick=()=>{if(b.dataset.para===PARA)return;PARA=b.dataset.para;try{window.BB.local.setItem('bar-para',PARA)}catch{}fiyatlariYenile()}});
fiyatlariYenile();saatYaz();setInterval(saatYaz,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)saatYaz()});
if(Number.isFinite(gorunum?.scroll)){const geri=()=>window.scrollTo({top:gorunum.scroll,behavior:'instant'});requestAnimationFrame(geri);document.fonts?.ready.then(geri);setTimeout(()=>{geri();try{history.scrollRestoration='auto'}catch{}},150)}
/* ---- mekânda paylaş: sadece menü kartları için 9:16 hikâye kartı ---- */
async function hikayePaylas(u, btn) {
  if (!u) return;
  const span = btn.querySelector('span') || btn;
  const eskiYazi = span.textContent;
  span.textContent = T('Hazırlanıyor…');

  try {
    const W = 1080, H = 1920;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, u.renk?.[0] || '#1c1410');
    bg.addColorStop(1, u.renk?.[1] || '#141124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffffffcc';
    ctx.font = '600 34px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(S.marka.toLocaleUpperCase('tr')+(LANG==='en'?' • NOW':' • ŞU AN'), W / 2, 170);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Düzeltme: u.resim zaten 'img/...' olduğu için tekrar 'img/' eklenmez
    const kartImg = btn.closest('.kart')?.querySelector('.kahraman img');
    const resimYolu = kartImg?.src || u.resim;

    const img = new Image();img.crossOrigin="anonymous";
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error('Image could not be loaded'));
      img.src = resimYolu;
    });

    const oran = Math.min(820 / img.width, 960 / img.height);
    const iw = img.width * oran, ih = img.height * oran;
    ctx.drawImage(img, (W - iw) / 2, 260 + (960 - ih) / 2, iw, ih);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 108px "Anton", sans-serif';
    ctx.fillText(u.ad.toLocaleUpperCase(LANG==='tr'?'tr-TR':'en-US'), W / 2, 1380, 940);

    ctx.fillStyle = '#ffd84d';
    ctx.font = '600 40px "DM Sans", sans-serif';
    ctx.fillText(u.vurgu || T('Taze, buz gibi ve tam kıvamında'), W / 2, 1465, 940);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '500 32px "DM Sans", sans-serif';
    ctx.fillText(masa ? T('Masa {}’den selamlar!').replace('{}',masa) : (BBBrand.instagram?'@'+BBBrand.instagram:S.marka), W / 2, 1760);

    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const file = new File([blob], `basris-bar-${u.ad.toLowerCase().replace(/\s+/g, '-')}.png`, { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: u.ad, text: S.marka+' · '+u.ad });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
  } catch (err) {
    if(err?.name!=='AbortError')alert(T('Hata detayı: ') + (err?.message || err));
  } finally {
    span.textContent = eskiYazi;
  }
}

(() => {
  const paylasIkon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`;

  // Sadece menü kartlarının içine ekle
  document.querySelectorAll('.kart').forEach((k, i) => {
    const u = U[i];
    if (!u || k.querySelector('.paylas-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'paylas-btn';
    btn.innerHTML = `${paylasIkon}<span>${kac(T('Paylaş'))}</span>`;
    btn.onclick = (e) => { e.stopPropagation(); hikayePaylas(u, btn); };
    k.appendChild(btn);
  });
})();
