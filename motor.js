/* Vitrinin çalışması: kaydırma, renk geçişi, uçuşan parçalar. İçerik icerik.js dosyasında. */
const T=window.CEVIR||(x=>x),S=window.SITE,U=S.urunler,OY=S.tur==='oyun',$=(s,k=document)=>k.querySelector(s),$$=(s,k=document)=>[...k.querySelectorAll(s)];
const kac=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
let lira=n=>n.toLocaleString('tr-TR')+' '+S.para;
const renk=u=>`--a:${u.renk[0]};--b:${u.renk[1]};--d:${u.renk[2]};--v:${u.renk[3]};--vy:${u.renk[4]};--y:${u.renk[5]};--v2:${u.renk[6]||u.renk[3]};--pn:${u.renk[7]||'#ffffff1c'};--pc:${u.renk[8]||'#ffffff52'};--b1:${u.renk[0]}`;
const etiket=u=>S.logo&&!u.etiketsiz&&!OY?`<img class="etiket" src="${S.logoKucuk||S.logo}" alt="" draggable="false">`:S.etiket&&!u.etiketsiz?`<svg class="etiket" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="${S.etiket[0]?40:62}" text-anchor="middle" textLength="${S.etiket[0]?'':''}" font-family="Anton,Impact" font-size="${Math.min(21,88/Math.max(1,S.etiket[0].length)/.5)}" fill="${S.etiket[2]}">${kac(S.etiket[0])}</text><text x="50" y="70" text-anchor="middle" font-family="Anton,Impact" font-size="${Math.min(32,80/S.etiket[1].length/.46)}" fill="#1d1a1d">${kac(S.etiket[1])}</text></svg>`.replace(/ textLength=""/,''):'';
/* etiketli bardak: açılışta ve sayfa altında */
const bardak=(u,c='',s='')=>`<span class="by ${c}" style="${s}"><img src="${u.resim}" alt="">${S.logo?etiket(u):''}</span>`;
const urun=(u,ek='',lazy=false)=>`<div class="kahraman" ${ek}><img src="${u.resim}" alt="" draggable="false" decoding="async" ${lazy?'loading="lazy"':''} ${u.boy?`style="height:${u.boy}%"`:''}>${lazy?etiket(u).replace('<img ','<img loading="lazy" decoding="async" '):etiket(u)}</div>`;
/* ürün grupları (icerik.js içinde gruplar yoksa hepsi tek gruptur) */
let gorunum=null;try{gorunum=JSON.parse(window.BB.session.getItem('bar-view-v12')||'null');window.BB.session.removeItem('bar-view-v12')}catch{}
const ilkGrup=S.gruplar?.[0]?.[0]||'',izinliGrup=k=>{if(!S.gruplar?.some(g=>g[0]===k))return false;if(k!==S.yasSor)return true;try{return window.BB.session.getItem('yas')==='1'}catch{return false}};
let G=izinliGrup(gorunum?.group)?gorunum.group:ilkGrup;const LI=()=>U.map((u,i)=>i).filter(i=>!window.BB?.products["i"+i]?.archived&&(!G||(U[i].grup||ilkGrup)===G));
const ilkUrun=LI().includes(gorunum?.product)?gorunum.product:LI()[0]||0;
/* Azaltılmış hareket tercihini varsayılan olarak uygula; ziyaretçi değiştirebilir. */
const hareketTercihi=matchMedia('(prefers-reduced-motion: reduce)');let hareketElle=null;try{hareketElle=window.BB.local.getItem('hareket')}catch{}
let sakin=hareketElle==='0'||(hareketElle!=='1'&&hareketTercihi.matches);
document.documentElement.classList.toggle('sakin',sakin);

/* uçuşan parçaların yerleri: x,y (merkeze göre %), boy, derinlik, bulanık mı */
const YER=S.yer||[[-16,-29,12,.6],[13,-31,11,.7],[17,9,12,1],[-17,17,12,.9],[-29,37,20,1.7],[27,41,15,1.4],[-26,-41,8,.3,1],[24,-41,7,.3,1],[9,38,8,.8],[-38,-34,10,.25,1]];
const V=$('.vitrin'),kA=$('#arka'),kU=$('#urun'),kO=$('#on');let su=ilkUrun,hedef=ilkUrun,p=0,yon=1,anim=0,W=1,H=1,mob=0,fx=0,fy=0,mx=0,my=0;
let kur=(u,i)=>{const z=document.createElement('div');z.className='zemin';z.style=renk(u);z.innerHTML='<b aria-hidden="true">'+[...u.dev].map(h=>`<span>${h}</span>`).join('')+'</b>';
 const par=YER.map((y,j)=>{const e=new Image();e.decoding='async';e.src='img/'+u.ucusan[j%u.ucusan.length]+(y[4]?'-b':'')+'.webp';e.alt='';const s=(j*37+i*53)%40-20;e._={x:y[0]+s*.06,y:y[1]+s*.08,b:y[2]*(1+s*.006),d:y[3],r:(j*71+i*47)%360*(u.dik?.12:1)-(u.dik?20:0),f:j*1.7+i};return e});
 const t=document.createElement('template');t.innerHTML=urun(u);const k=t.content.firstChild;k.setAttribute('role','img');k.setAttribute('aria-label',u.ad);
 return{u,z,par,k,hf:$$('b span',z)}};
let A,B=null;
function tak(o){$('#zeminler').append(o.z);kU.append(o.k);o.par.forEach(e=>(e._.d>1.2?kO:kA).append(e));olc(o)}
function cikar(o){[o.z,o.k,...o.par].forEach(e=>e.remove())}
function olc(o){const K=V.clientWidth;mob=innerWidth<=620?2:innerWidth<=1020?1:0;W=kU.clientWidth;H=kU.clientHeight;const n=[...o.u.dev].length;$('b',o.z).style.fontSize=Math.min(K*.95/(n*.47),(mob?460:H)*.66)+'px';const m=Math.min(W*1.05,H)/100;o.par.forEach(e=>{e.style.width=e._.b*m*(mob?.95:1)+'px'})}
const sin=x=>Math.min(1,Math.max(0,x)),yum=x=>1-(1-x)**3;
function ciz(t){const Q=mob?1.42:1,yer=(o,q,gel)=>{const s=gel?-1:1,k=gel?1-yum(q):q*q*(3-2*q);
  o.k.style.transform=`translate(-50%,-50%) translate(${-s*yon*k*W*(mob?1:.62)+fx*10}px,${Math.sin(t*.9)*7+k*40+fy*8}px) rotate(${(o.u.egim??S.egim??-7)-s*yon*k*26+Math.sin(t*.6)*1.2}deg) scale(${1-k*.3})`;o.k.style.opacity=sin(1.7-k*1.7);
  o.par.forEach((e,j)=>{const a=e._,g=gel?yum(sin(q*1.35-j*.03)):1+k*1.5;const x=a.x*Q*g*W/100+fx*a.d*34+Math.sin(t*(.33+.07*(j%5))+a.f*2)*22*a.d-(gel?0:yon*k*60*a.d),y=a.y*g*H/100+fy*a.d*26+Math.sin(t*(.5+.12*(j%4))+a.f)*9*a.d;e.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) rotate(${a.r+Math.sin(t*.4+a.f)*9+(gel?(1-g)*160:k*120)}deg) scale(${gel?.3+.7*g:1})`;e.style.opacity=gel?sin(q*2.2-.15):sin(1.2-k*1.5)})};
 yer(A,p,0);if(B){yer(B,p,1);const e=p*135,f=yon>0?`polygon(${115-e+20}% 0,120% 0,120% 100%,${100-e+5}% 100%)`:`polygon(-20% 0,${e-35}% 0,${e-5}% 100%,-20% 100%)`;B.z.style.clipPath=f;B.hf.forEach((h,i)=>{const n=yon>0?i:B.hf.length-1-i;h.style.transform=`translateY(${(1-yum(sin(p*1.9-.25-n*.08)))*120}%)`});const b=$('.bilgi');const q=p<.5?1-p*2.4:(p-.55)*2.3;b.style.opacity=sin(q);b.style.transform=(mob?'':'translateY(-50%) ')+`translateX(${(p<.5?-yon*p:yon*(1-p))*70}px)`;if((p>=.5)!==!!yazilan.b)yaz(p>=.5?B.u:A.u,p>=.5)}}
const yazilan={b:false};
function yaz(u,b){yazilan.b=!!b;const i=U.indexOf(u);V.style.cssText=renk(u);['v','vy','y'].forEach((k,j)=>document.documentElement.style.setProperty('--'+k,u.renk[3+j]));
 $('.bilgi').innerHTML=`${u.rozet?`<span class="rz">${kac(u.rozet)}</span>`:''}<small>${kac(u.tur)}</small><h1>${kac(u.ad)}</h1><div class="vr">${kac(u.vurgu)}</div><p>${kac(u.aciklama)}</p><div class="et">${u.etiketler.map(e=>`<span>${kac(e)}</span>`).join('')}</div>${u.notu?`<div class="bn"><b>${T('Barmenden not')}</b>${kac(u.notu)}${u.sir?`<button type="button" class="ib2" data-sir="${i}" aria-label="${T('Barmenin notu')}">i</button>`:''}</div>`:''}${u.yorum?`<blockquote><q lang="en">${kac(u.yorum[0])}</q><cite>${kac(u.yorum[1])}</cite></blockquote>`:''}${OY?(S.dugmeler||''):`<div class="fy">${u.icinde&&S.alkolsuzKokteyl?`<b>${lira(u.fiyat)}</b> <span>${T('Alkolsüz')} ${lira(S.alkolsuzKokteyl)}</span>`:`${T('Başlangıç fiyatı')}<b>${lira(u.fiyat)}</b>`}</div>`}`;
 $$('.secici .k').forEach(k=>k.setAttribute('aria-current',+k.dataset.i===i));const l=LI();$('.secici').style.setProperty('--ilerle',(l.indexOf(i)+1)/l.length);$('#duyur').textContent=u.ad;panelYaz(u)}
function basla(i,y){i=(i+U.length)%U.length;if(i===su)return;if(B){if(i===hedef&&y===yon)return;bitir(p>.5)}if(i===su)return;hedef=i;yon=y;p=0;B=kur(U[i],i);tak(B)}
function bitir(ok){cancelAnimationFrame(anim);anim=0;if(!B)return;if(ok){cikar(A);A=B;su=hedef;efektBasla(A.u)}else cikar(B);B=null;p=0;A.z.style.clipPath='';A.hf.forEach(h=>h.style.transform='');if(yazilan.b!==ok||1)yaz(A.u,false);const b=$('.bilgi');b.style.opacity=b.style.transform=''}
function sur(h){if(!B)return;if(sakin){bitir(h===1);ciz(0);efektCiz(performance.now());return}const b0=p,s=performance.now(),d=Math.max(260,950*Math.abs(h-p));cancelAnimationFrame(anim);const f=n=>{const x=sin((n-s)/d);p=b0+(h-b0)*(x<.5?2*x*x:1-2*(1-x)*(1-x));if(x<1)anim=requestAnimationFrame(f);else bitir(h===1)};anim=requestAnimationFrame(f)}
const komsu=y=>{const l=LI(),k=l.indexOf(su);return l[(k+y+l.length)%l.length]};
const git=(i,y)=>{basla(i,y||(i>su?1:-1));sur(1)};
/* sürükleme */
let sx=null,surt=false;V.addEventListener('pointerdown',e=>{if(e.button||e.target.closest('button,a,input,label,.panel'))return;if(anim)bitir(p>.5);sx=e.clientX;surt=false});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}if(sx===null)return;const d=e.clientX-sx;if(!surt&&Math.abs(d)<8)return;if(!surt){surt=true;V.classList.add('tut');try{V.setPointerCapture(e.pointerId)}catch{}}const y=d<0?1:-1;if(B&&y!==yon)bitir(false);if(!B)basla(komsu(y),y);p=sin(Math.abs(d)/(V.clientWidth*(mob?.95:.62)))});
const birak=e=>{if(sx===null)return;sx=null;V.classList.remove('tut');if(surt&&B)sur(e.type!=='pointercancel'&&p>.16?1:0)};addEventListener('pointerup',birak);addEventListener('pointercancel',birak);
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName)||$('dialog[open]')||scrollY>innerHeight*.7)return;if(e.key==='ArrowRight')git(komsu(1),1);if(e.key==='ArrowLeft')git(komsu(-1),-1)});
const ok=y=>`<button class="ok" aria-label="${T(y>0?'Sonraki':'Önceki')}" data-y="${y}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${y>0?'M4 12h16m-6-6 6 6-6 6':'M20 12H4m6-6-6 6 6 6'}"/></svg></button>`;
const seciciYaz=()=>$('.secici').innerHTML=ok(-1)+LI().map(i=>[U[i],i]).map(([u,i])=>`<button class="k" style="--b1:${u.renk[0]}" data-i="${i}" aria-label="${kac(u.ad)}"><img src="${u.kucuk||u.resim}" alt=""></button>`).join('')+ok(1)+'<i></i>';seciciYaz();
$('.secici').onclick=e=>{const b=e.target.closest('button');if(!b)return;b.dataset.y?git(komsu(+b.dataset.y),+b.dataset.y):git(+b.dataset.i)};
let gorunur=true,canliKare=0,sonKare=0;const mobilHareket=matchMedia('(max-width: 1020px)');
function vitrinBaslat(){if(A&&gorunur&&!document.hidden&&!sakin&&!canliKare)canliKare=requestAnimationFrame(don)}
new IntersectionObserver(k=>{gorunur=k[0].isIntersecting;if(gorunur)vitrinBaslat();else if(canliKare){cancelAnimationFrame(canliKare);canliKare=0}}).observe(V);
const dolu=()=>$('.ust').classList.toggle('dolu',scrollY>V.offsetHeight-80);addEventListener('scroll',dolu,{passive:true});
addEventListener('resize',()=>{olc(A);B&&olc(B);ciz(0)});
function don(n){canliKare=0;if(!gorunur||document.hidden||sakin)return;if(!mobilHareket.matches||n-sonKare>=30){sonKare=n;fx+=(-mx-fx)*.06;fy+=(-my-fy)*.06;ciz(n/1000);efektCiz(n)}vitrinBaslat()}
const hareketBtn=$('#hareket-btn');function hareketYaz(){hareketBtn.textContent=T(sakin?'Animasyonları aç':'Animasyonları kapat');hareketBtn.setAttribute('aria-pressed',!sakin)}
function hareketAyarla(v){if(sakin===v){hareketYaz();return}sakin=v;document.documentElement.classList.toggle('sakin',sakin);if(sakin){if(B)bitir(p>=.5);if(canliKare){cancelAnimationFrame(canliKare);canliKare=0}fx=fy=0;if(A){ciz(0);efektCiz(performance.now())}}else vitrinBaslat();hareketYaz();if(typeof seritBaslat==='function')seritBaslat()}
hareketBtn.onclick=()=>{hareketElle=sakin?'1':'0';try{window.BB.local.setItem('hareket',hareketElle)}catch{}hareketAyarla(!sakin)};hareketYaz();hareketTercihi.addEventListener?.('change',e=>{if(hareketElle!=='0'&&hareketElle!=='1')hareketAyarla(e.matches)});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(canliKare)cancelAnimationFrame(canliKare);canliKare=0}else{vitrinBaslat();seritBaslat()}});
let seritBaslat=()=>{};const yan=$('.kayan div'),seritYaz=()=>{const s=LI().map(i=>U[i]).map(u=>`<span style="--r:${u.serit||u.renk[3]}">${u.dev}</span>`).join('');yan.innerHTML=s+s+s};if(yan){seritYaz();
 /* kayan şerit: kendi akar, sayfa kaydıkça hızlanır, elle de çekilir */
 const kap=yan.parentNode;let x=0,hiz=0,sy=scrollY,tx=null,son=0,kare=0,aktif=false;const cizSerit=()=>{const b=yan.scrollWidth/3;if(b){x=((x%b)+b)%b;yan.style.transform=`translate3d(${-x}px,0,0) skewX(${sakin?0:Math.max(-9,Math.min(9,-hiz*.5))}deg)`}};kap.onpointerdown=e=>{tx=e.clientX;kap.setPointerCapture(e.pointerId)};kap.onpointermove=e=>{if(tx!==null){hiz=tx-e.clientX;x+=hiz;tx=e.clientX;if(sakin)cizSerit()}};kap.onpointerup=kap.onpointercancel=()=>tx=null;
 const ak=n=>{kare=0;if(!aktif||document.hidden||sakin)return;const d=Math.min(50,n-(son||n))/16.7;son=n;hiz=hiz*.93+(scrollY-sy)*.05;sy=scrollY;if(tx===null)x+=(1.6+hiz)*d;cizSerit();seritBaslat()};seritBaslat=()=>{if(aktif&&!sakin&&!document.hidden&&!kare){kare=requestAnimationFrame(ak)}else if((sakin||!aktif||document.hidden)&&kare){cancelAnimationFrame(kare);kare=0;son=0}};new IntersectionObserver(v=>{aktif=v[0].isIntersecting;son=0;sy=scrollY;seritBaslat()}).observe(kap)}
function ac(){A=kur(U[su],su);tak(A);const baslangic=A.u;setTimeout(()=>{if(A.u===baslangic&&!sakin)efektBasla(A.u)},sakin?0:S.acilis?3300:1300);yaz(A.u);ciz(0);dolu();document.fonts?.ready.then(()=>{olc(A);if(sakin)ciz(0)});vitrinBaslat();
 /* sonraki görseller beklemesin */setTimeout(()=>{const l=LI();[l[1],l[l.length-1]].filter(i=>i!==undefined).forEach(i=>{const u=U[i];const img=new Image();img.decoding='async';img.fetchPriority='low';img.src=u.resim})},900)}
