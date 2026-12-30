/* Yılbaşı gecesi: geri sayım, kar ve gece yarısı konfetisi.
   icerik.js içindeki "yilbasi" satırından beslenir. 26 Aralık'ta kendiliğinden açılır, 2 Ocak sabahı kendiliğinden kapanır; her yıl tekrarlar.
   Satırı silerseniz hiç çıkmaz. Denemek için adresin sonuna ?yilbasi=geri veya ?yilbasi=yeni yazılabilir. */
(()=>{
 'use strict';
 const Y=S.yilbasi,bolum=$('#etkinlik'),vit=$('#basla');if(!Y||!bolum||!vit)return;
 Object.assign(EN,{'Yılbaşı gecesi':'New Year’s Eve','Yeni yıla':'New year in','gün':'days','saat':'hours','dakika':'min','saniye':'sec','Masa ayırt':'Book a table','Geceye bak':'See the night','Mutlu yıllar':'Happy New Year','Yeni yılda da kapımız açık.':'Our door stays open in the new year.','Geceyi burada karşılayın. Sahneye yakın masalar erken doluyor.':'Welcome the year with us. Tables near the stage fill up early.','Akustik başlangıç':'Acoustic warm-up','DJ sahnede':'DJ on stage','Geri sayım ve ilk kadeh':'Countdown and first toast'});
 const prova=PRM.get('yilbasi'),simdi=()=>Date.now()+(window.BB?.promoClock||0),b=TRS();
 const yil=b.a===1&&prova!=='geri'?b.y:b.y+1;                                        // kutlanan yıl
 const hedef=prova==='yeni'?simdi()-1000:Date.UTC(yil,0,1)-3*36e5;                  // Türkiye saatiyle gece yarısı
 const acik=()=>{const k=hedef-simdi();return prova==='geri'||prova==='yeni'||k<6*864e5&&k>-30*36e5};
 if(!acik())return;
 const iki=n=>String(n).padStart(2,'0'),kapali=!bolum.offsetParent&&bolum.classList.contains('brand-off');
 const gun=new Date(Date.UTC(yil-1,11,31)).getUTCDay();
 const mesaj=`Merhaba, 31 Aralık ${GT[gun]} yılbaşı gecesi için yer ayırtmak istiyorum. Kişi sayısı: `;
 const kart=document.createElement('article');kart.className='yb-kart';kart.id='yilbasi';kart.setAttribute('aria-labelledby','yb-ad');
 const hap=document.createElement('a');hap.className='yb-hap';hap.href='#yilbasi';
 let oldu=null;
 function kur(){
  oldu=hedef<=simdi();
  kart.classList.toggle('oldu',oldu);
  kart.innerHTML=oldu
   ?`<div class="yb-sol"><h3 id="yb-ad">${kac(T('Mutlu yıllar'))}</h3><p>${kac(T('Yeni yılda da kapımız açık.'))}</p></div><div class="yb-yil" aria-hidden="true">${yil}</div>`
   :`<div class="yb-sol"><small>31 ${AY[11]}, ${GN[gun]}</small><h3 id="yb-ad">${kac(T('Yılbaşı gecesi'))}</h3><p>${kac(T(Y.yazi))}</p><div class="etk-butonlar">${S.whatsapp?`<a class="dg" target="_blank" rel="noopener" href="${wa(mesaj)}">${kac(T('Masa ayırt'))}</a>`:''}<button type="button" class="dg yb-tak">${kac(T('Takvime ekle'))}</button></div></div>
     <div class="yb-sag"><div class="yb-say" role="timer" aria-label="${kac(T('Yeni yıla'))}">${['gün','saat','dakika','saniye'].map(x=>`<div><b>00</b><span>${kac(T(x))}</span></div>`).join('')}</div>
     <ol class="yb-prg">${Y.program.map(([s,a])=>`<li><b>${nk(s)}</b> ${kac(T(a))}</li>`).join('')}</ol></div>`;
  hap.innerHTML=oldu?`<b>${kac(T('Mutlu yıllar'))} ${yil}</b>`:`<span>${kac(T('Yeni yıla'))}</span> <b></b> <i>${kac(T('Geceye bak'))} <span aria-hidden="true">→</span></i>`;
  kart.querySelector('.yb-tak')?.addEventListener('click',()=>icsIndir(T('Yılbaşı gecesi'),T(Y.yazi),yil-1,11,31,Y.program[0][0],'yilbasi'));
 }
 let sonDk=-1;
 function say(){
  if(!acik()){kart.remove();hap.remove();kar.remove();clearInterval(saat);return}
  const k=hedef-simdi();if((k<=0)!==oldu){kur();if(k<=0)patlat()}
  if(oldu)return;
  const t=Math.floor(k/1000),d=[Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60];
  kart.querySelectorAll('.yb-say b').forEach((e,i)=>{const v=iki(d[i]);if(e.textContent!==v)e.textContent=v});
  const dk=Math.floor(t/60);if(dk!==sonDk||t<3600){sonDk=dk;hap.querySelector('b').textContent=d[0]?`${d[0]} ${T('gün')} ${d[1]} ${T('saat')}`:d[1]?`${d[1]} ${T('saat')} ${d[2]} ${T('dakika')}`:`${iki(d[2])}:${iki(d[3])}`}
 }
 /* ---- kar (gece yarısından sonra altın konfeti) ---- */
 const kar=document.createElement('canvas');kar.className='yb-kar';kar.setAttribute('aria-hidden','true');const c=kar.getContext('2d');
 let P=[],w=0,h=0,gor=true,kare=0,son=0;const R=Math.random;
 const yeni=u=>({x:R()*w,y:u?-10:R()*h,r:1.2+R()*2.8,v:18+R()*34,f:R()*6.3,s:R()*6.3,k:['#ffd76a','#fff6e6','#ffb04a','#d6e85c'][R()*4|0]});
 function boyut(){const o=Math.min(devicePixelRatio||1,1.5);w=vit.clientWidth;h=vit.clientHeight;kar.width=w*o;kar.height=h*o;c.setTransform(o,0,0,o,0,0);P=Array.from({length:Math.min(90,Math.round(w/16))},()=>yeni(0))}
 function patlat(){if(sakin)return;for(let i=0;i<120;i++)P.push({...yeni(1),y:-R()*h*.8,v:120+R()*150,r:3+R()*4,tek:1});basla()}
 function ciz2(n){
  kare=0;if(sakin||!gor||document.hidden||!kar.isConnected){c.clearRect(0,0,w,h);son=0;return}
  const d=Math.min(.05,son?(n-son)/1000:.016);son=n;c.clearRect(0,0,w,h);
  P=P.filter(p=>!p.tek||p.y<h+12);
  for(const p of P){p.y+=p.v*d;p.s+=d*(oldu?4:.8);p.x+=Math.sin(p.s+p.f)*(oldu?26:12)*d;if(p.y>h+10&&!p.tek)Object.assign(p,yeni(1));
   if(oldu){c.save();c.translate(p.x,p.y);c.rotate(p.s);c.fillStyle=p.k;c.fillRect(-p.r,-p.r*.5*Math.cos(p.s*1.7),p.r*2,p.r*Math.cos(p.s*1.7));c.restore()}
   else{c.globalAlpha=.35+.16*p.r;c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y,p.r,0,6.3);c.fill()}}
  c.globalAlpha=1;basla();
 }
 function basla(){if(!kare&&!sakin&&gor&&!document.hidden)kare=requestAnimationFrame(ciz2)}
 kur();bolum.querySelector('.el').before(kart);if(!kapali)vit.append(hap);vit.append(kar);boyut();
 new ResizeObserver(boyut).observe(vit);new IntersectionObserver(e=>{gor=e[0].isIntersecting;basla()}).observe(vit);
 document.addEventListener('visibilitychange',basla);hareketBtn.addEventListener('click',()=>setTimeout(basla,60));
 const saat=setInterval(say,1000);say();basla();if(oldu)patlat();
})();
