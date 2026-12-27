/* İçecek paneli, menü ve sepet */
const oku=(k,b)=>{try{return JSON.parse(localStorage.getItem(k))??b}catch{return b}},sakla=(k,d)=>{try{localStorage.setItem(k,JSON.stringify(d))}catch{}};
let sepet=oku('bar-sepet2',[]).filter(s=>s.a!==undefined?S.atistirma?.[s.a]:U[s.i]).map(s=>s.a!==undefined?s:({...s,ekler:(s.ekler||[]).filter(j=>U[s.i].ekler[j])})),sec=Object.assign({boy:1,sut:0,buz:1,tat:2,tarif:0,ek:{},cik:{}},oku('bar-secim2',{})),adet=1,suan=U[0];
let odemeTip=oku('bar-odeme',''),servisNot=oku('bar-snot',''),favlar=oku('bar-fav',[]);
window.bsN = window.bsN || 0;
const favToggle=i=>{const idx=favlar.indexOf(i);if(idx>=0)favlar.splice(idx,1);else favlar.push(i);sakla('bar-fav',favlar);$$(`[data-fav="${i}"]`).forEach(b=>{b.setAttribute('aria-pressed',favlar.includes(i));b.setAttribute('aria-label',T(favlar.includes(i)?'Favorilerden çıkar':'Favorilere ekle')+' · '+U[i].ad)});suz(filtre);};
const kok=u=>!!u.icinde;
const sutYok=u=>!!u.sutsuz;
const secimler=oku('bar-urun-secim1',{});
const secVarsayilan=u=>({boy:1,sut:sutYok(u)?S.sutler.length-1:0,buz:sutYok(u)?2:1,tat:2,tarif:0});
const notDuzelt=s=>{
 const l=Array.isArray(s.not)?s.not.filter(j=>Number.isInteger(j)&&j>=0&&j<(s.a!==undefined?S.notlar.atistirma:S.notlar.icecek).length):[];
 if(s.a!==undefined&&l.includes(0)&&l.includes(1))l.splice(l.indexOf(0),1);
 if(s.a===undefined&&U[s.i].buzsuz&&l.includes(0))l.splice(l.indexOf(0),1);
 return [...new Set(l)];
};
sepet=sepet.map(s=>{
 const v={...s};
 if(s.a===undefined&&!kok(U[s.i])&&sutYok(U[s.i]))v.sut=S.sutler.length-1;
 const n=notDuzelt(v);if(n.length)v.not=n;else delete v.not;
 return v;
});
const sAd=s=>s.a!==undefined?S.atistirma[s.a][0]:U[s.i].ad,sTut=s=>s.a!==undefined?S.atistirma[s.a][2]:tutar(U[s.i],s),es=k=>U[LI().find(i=>S.atistirma[k].includes(U[i].ad))]||U[LI()[0]];
const tutar=(u,s)=>(kok(u)&&s.tarif?S.alkolsuzKokteyl:u.fiyat)+(kok(u)?0:S.boylar[s.boy][1]+(sutYok(u)?0:S.sutler[s.sut][1]))+s.ekler.reduce((t,j)=>t+u.ekler[j][1],0);
const mal=(m,tarif)=>tarif&&m.length>1?m[1]:m[0];
const simdi=()=>{const i=U.indexOf(suan),e=(sec.ek[i]||[]).filter(j=>suan.ekler[j]);return kok(suan)?{i,buz:sec.buz,tarif:sec.tarif,cik:(sec.cik[i]||[]).filter(j=>mal(suan.icinde[j],sec.tarif)),ekler:e.filter(j=>!(sec.tarif&&suan.ekler[j][2]))}:{i,boy:sec.boy,sut:sutYok(suan)?S.sutler.length-1:sec.sut,buz:sec.buz,tat:sec.tat,ekler:e}};
const grup=(ad,k,l)=>`<fieldset><legend>${ad}</legend><div class="sc">${l.map((x,j)=>`<label><input type="radio" id="${k}${j}" name="${k}" value="${j}" ${sec[k]==j?'checked':''}><span>${kac(x[0])}${x[1]?' (+'+lira(x[1])+')':''}</span></label>`).join('')}</div></fieldset>`;
function panelYaz(u){suan=u;const i=U.indexOf(u);Object.assign(sec,secVarsayilan(u),secimler[i]||{});const e=sec.ek[i]||[],c=sec.cik[i]||[],K=kok(u),dz=l=>l.map(x=>[x]);
 $('#panel').innerHTML=`<h2>${T('Kendine uydur')}</h2>${K?grup(T('Tarif'),'tarif',[[T('Alkollü')],[T('Alkolsüz')]]):grup(T('Boy'),'boy',S.boylar)+(sutYok(u)?'':grup(T('Süt'),'sut',S.sutler))}${u.buzsuz?'':grup(T('Buz'),'buz',dz(S.buzlar))}${K?`<fieldset class="icn"><legend>${T('İçindekiler')} <em>${T('istemediğinize dokunun')}</em></legend><div class="sc">${u.icinde.map((m,j)=>mal(m,sec.tarif)?`<label><input type="checkbox" id="ic${j}" value="${j}" ${c.includes(j)?'':'checked'}><span>${kac(mal(m,sec.tarif))}</span></label>`:'').join('')}</div></fieldset>`:grup(T('Tatlılık'),'tat',dz(S.tatlar))}<fieldset class="ek" ${K&&sec.tarif&&u.ekler.every(x=>x[2])?'hidden':''}><legend>${T('Ekle')}</legend>${u.ekler.map((x,j)=>K&&sec.tarif&&x[2]?'':`<label><input type="checkbox" id="ek${j}" value="${j}" ${e.includes(j)?'checked':''}><span>${kac(x[0])}<em>${x[1]?'+'+lira(x[1]):T('ücretsiz')}</em></span></label>`).join('')}</fieldset><div class="al"><div class="ad"><button type="button" data-a="-1" aria-label="${T('Azalt')}">−</button><output id="adet">${adet}</output><button type="button" data-a="1" aria-label="${T('Artır')}">+</button></div><button class="dg" id="ekle"></button></div>`;tutarYaz()}
const tutarYaz=()=>{$('#adet').textContent=adet;$('#ekle').textContent=T('Ekle')+' · '+lira(tutar(suan,simdi())*adet)};
$('#panel').onchange=e=>{const t=e.target;const i=U.indexOf(suan);if(t.type==='radio'){sec[t.name]=+t.value;secimler[i]={...(secimler[i]||{}),[t.name]:+t.value};sakla('bar-urun-secim1',secimler)}else if(t.closest('.icn')){const j=+t.value,c=(sec.cik[i]||[]).filter(x=>x!==j);if(!t.checked)c.push(j);sec.cik[i]=c.sort()}else{const j=+t.value,e=(sec.ek[i]||[]).filter(x=>x!==j);if(t.checked)e.push(j);sec.ek[i]=e.sort()}sakla('bar-secim2',sec);if(t.name==='tarif'){const id=t.id;panelYaz(suan);$('#'+id).focus({preventScroll:true})}else tutarYaz()};
$('#panel').onclick=e=>{const a=e.target.dataset.a;if(a){adet=Math.min(20,Math.max(1,adet+ +a));tutarYaz()}};
$('#panel').onsubmit=e=>{e.preventDefault();koy(simdi(),adet);adet=1;tutarYaz()};
let bildirimZaman=0;function bildirim(yazi){const el=$('#sepet-bildirim');clearTimeout(bildirimZaman);el.hidden=false;el.textContent=yazi;bildirimZaman=setTimeout(()=>{el.hidden=true;el.textContent=''},2800)}
function koy(s,n){const k=JSON.stringify(s),v=sepet.find(x=>JSON.stringify({...x,n:undefined})===k);v?v.n+=n:sepet.push({...s,n});sepetYaz();bildirim(T('{} sepete eklendi.').replace('{}',(n>1?n+' × ':'')+sAd(s)));const b=$('#sepetac');if(!sakin)b.animate([{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],350)}
const notL=(s,K)=>s.a!==undefined?K.notlar.atistirma:K.notlar.icecek;
const anlat=(s,K=S,z=T,nt=1)=>{
 const u=s.a===undefined&&K.urunler[s.i],ids=nt?(s.not||[]):[],n=ids.map(j=>notL(s,K)[j]);
 const buz=u&&!u.buzsuz&&!ids.includes(0)?[K.buzlar[s.buz]+z(' buz')]:[];
 const p=s.a!==undefined?[z('Atıştırmalık')]:kok(u)
 ?[z(s.tarif?'Alkolsüz':'Alkollü'),...buz,...s.cik.map(j=>z('{} olmasın').replace('{}',mal(u.icinde[j],s.tarif))),...s.ekler.map(j=>u.ekler[j][0])]
 :[K.boylar[s.boy][0],K.sutler[sutYok(u)?K.sutler.length-1:s.sut][0],...buz,...(ids.includes(2)?[]:[K.tatlar[s.tat]+(s.tat?z(' tatlı'):'')]),...s.ekler.map(j=>u.ekler[j][0])];
 return p.concat(n).join(', ');
};
const masaGecerli=()=>/^[1-9]\d{0,2}$/.test(masa);
function waGuncelle(){
 const top=sepet.reduce((t,s)=>t+sTut(s)*s.n,0);
 const I=sepet.reduce((t,s)=>t+indirim(s),0);
 const tl=n=>n.toLocaleString('tr-TR')+' ₺';const ekMesaj=[];if(odemeTip)ekMesaj.push('Hesap: '+odemeTip);if(servisNot.trim())ekMesaj.push('Not: '+servisNot.trim());
 $('#onay').href=masaGecerli()?wa('Merhaba, '+(masa?`masa ${masa} için `:'')+'sipariş vermek istiyoruz:\n'+sepet.map(s=>`${s.n} x ${s.a!==undefined?SO.atistirma[s.a][0]+((s.not||[]).length?` (${s.not.map(j=>SO.notlar.atistirma[j]).join(', ')})`:''):`${SO.urunler[s.i].ad} (${anlat(s,SO,x=>x)})`}${s.kimin?` [${s.kimin}]`:''}`).join('\n')+(I?'\nHappy Hour indirimi: '+tl(I):'')+(ekMesaj.length?'\n'+ekMesaj.join('\n'):'')+'\nToplam: '+tl(top-I)):'#';
}
function sepetYaz(){sakla('bar-sepet2',sepet);$('#say').textContent=sepet.reduce((t,s)=>t+s.n,0);
 $('.sepet ul').innerHTML=sepet.map((s,j)=>`<li><i style="--b1:${s.a!==undefined?RK[s.a%5]:U[s.i].renk[0]}">${s.a!==undefined?`<img class="fo" src="${S.atistirma[s.a][5]}" alt="">`:`<img src="${U[s.i].kucuk||U[s.i].resim}" alt="">`}</i><div><b>${kac(sAd(s))}</b><p>${kac(anlat(s,S,T))}</p><div class="ad"><button data-j="${j}" data-n="-1" aria-label="${T('Azalt')}">−</button><output>${s.n}</output><button data-j="${j}" data-n="1" aria-label="${T('Artır')}">+</button></div></div><b>${lira(sTut(s)*s.n)}</b><div class="nt" role="group" aria-label="${T('Hızlı not')}">${notL(s,S).map((x,k)=>s.a===undefined&&k===0&&U[s.i].buzsuz?'':`<button type="button" data-j="${j}" data-t="${k}" aria-pressed="${(s.not||[]).includes(k)}">${kac(x)}</button>`).join('')}</div><input type="text" class="kimin-in" data-j="${j}" maxlength="20" placeholder="${T('Kimin için? (ör. Ali)')}" value="${kac(s.kimin||'')}"></li>`).join('');
 const b=!sepet.length;$('.bosl').hidden=!b;$('.sepet ul').hidden=b;$('.sepet footer').style.display=b?'none':'';$('#sepet-temizle').hidden=b;if(b)$('#temizle-onay').hidden=true;$('.vg').textContent=S.vergi;sepetToplamYaz();
 const sn=$('#servis-not');if(sn&&sn.value!==servisNot)sn.value=servisNot;
 $$('[data-odeme]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.odeme===odemeTip));
}
function sepetUyari(){const d=DR(),uy=[];if(!navigator.onLine)uy.push(T('Sayfa çevrimdışı. Sipariş için internet bağlantısı gerekir.'));if(!d.acik)uy.push(T('Şu an kapalıyız. Mesajınızı açılınca görürüz.'));else{if(d.mutfak<=0&&sepet.some(s=>s.a!==undefined))uy.push(T('Mutfak kapandı. Atıştırmalıklar için barmene sorun.'));if(d.bar<=0&&sepet.some(s=>s.a===undefined))uy.push(T('Barın son sipariş saati geçti.'))}const el=$('#not'),y=uy.join(' ');if(el.textContent!==y)el.textContent=y}
function sepetToplamYaz(){const top=sepet.reduce((t,s)=>t+sTut(s)*s.n,0),I=sepet.reduce((t,s)=>t+indirim(s),0),ib=$('.ind');ib.hidden=!I;ib.children[0].textContent='Happy Hour %'+(S.firsat?.oran||'');ib.children[1].textContent='−'+lira(I);$('#top').textContent=lira(top-I);sepetUyari();waGuncelle()}
$('.sepet ul').onclick=e=>{const d=e.target.dataset;if(d.t){const s=sepet[d.j],k=+d.t,l=(s.not||[]).filter(x=>x!==k);if(l.length===(s.not||[]).length){if(s.a!==undefined&&k<2){const j=l.indexOf(1-k);if(j>=0)l.splice(j,1)}l.push(k)}l.sort();if(l.length)s.not=l;else delete s.not;sepetYaz();return}if(!d.n)return;const s=sepet[d.j];s.n+=+d.n;if(s.n<1)sepet.splice(d.j,1);sepetYaz()};
$('.sepet ul').addEventListener('input',e=>{if(!e.target.classList.contains('kimin-in'))return;const s=sepet[+e.target.dataset.j];const v=e.target.value.trim();if(v)s.kimin=v;else delete s.kimin;sakla('bar-sepet2',sepet);waGuncelle()});
const snEl=$('#servis-not');if(snEl)snEl.oninput=()=>{servisNot=snEl.value;sakla('bar-snot',servisNot);waGuncelle()};
$$('[data-odeme]').forEach(b=>b.onclick=()=>{odemeTip=odemeTip===b.dataset.odeme?'':b.dataset.odeme;sakla('bar-odeme',odemeTip);sepetYaz()});
$('#onay').onclick=e=>{sepetToplamYaz();if(!navigator.onLine){e.preventDefault();return}if(!masaGecerli()){e.preventDefault();$('#not').textContent=T('Lütfen geçerli bir masa numarası girin.');$('.sepet [data-masa]').focus();return}if(!S.whatsapp){e.preventDefault();$('#not').textContent=T('WhatsApp numarası yazılınca sipariş oraya gider.')}};
const D=$('.sepet'),temizleOnay=$('#temizle-onay');$('#sepetac').onclick=()=>{sepetToplamYaz();D.showModal()};$('#kapat').onclick=()=>D.close();D.onclick=e=>{if(e.target===D)D.close()};D.addEventListener('close',()=>{temizleOnay.hidden=true});$('#sepet-temizle').onclick=()=>{temizleOnay.hidden=false;$('#temizle-hayir').focus()};$('#temizle-hayir').onclick=()=>{temizleOnay.hidden=true;$('#sepet-temizle').focus()};$('#temizle-evet').onclick=()=>{sepet=[];servisNot='';odemeTip='';sakla('bar-snot','');sakla('bar-odeme','');temizleOnay.hidden=true;sepetYaz();$('#kapat').focus();bildirim(T('Sepet temizlendi.'))};window.addEventListener('online',sepetUyari);window.addEventListener('offline',sepetUyari);
const duz=i=>kok(U[i])?{i,buz:1,tarif:0,cik:[],ekler:[]}:{i,boy:0,sut:sutYok(U[i])?S.sutler.length-1:0,buz:sutYok(U[i])?2:1,tat:2,ekler:[]};
let filtre=typeof gorunum?.filter==='string'?gorunum.filter:'all';const aramaNorm=x=>String(x).toLocaleLowerCase('tr-TR').replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'').trim();
const suz=(k=filtre,q=$('#menu-ara')?.value||'')=>{
 const l=LI(),aranan=aramaNorm(q);let gorunen=0;
 $$('.kart').forEach((e,i)=>{
  const u=U[i],o=SO.urunler[i],grupUygun=l.includes(i);
  const katUygun=k==='all'?true:k==='fav'?favlar.includes(i):k==='cat:'+o.kategori;
  const oz=[o.ad,o.tur,o.aciklama,o.kategori,...(o.etiketler||[]),...(o.icinde||[]).flat()].filter(Boolean);const metin=aramaNorm([...oz,...oz.map(x=>EN[x]||x)].join(' '));
  e.hidden=!(grupUygun&&katUygun&&(!aranan||aranan.split(/\s+/).every(k=>metin.includes(k))));
  if(!e.hidden)gorunen++;
 });
 const bos=$('#menu-bos');bos.textContent=T(k==='fav'&&!aranan?'Favori içecek bulunamadı.':'Aramanıza uygun içecek bulunamadı.');bos.hidden=gorunen>0;
};
const szYaz=()=>{const l=LI(),kat=[['all',T('Hepsi')],['fav',T('Favorilerim')],...new Map(l.map(i=>['cat:'+SO.urunler[i].kategori,U[i].kategori]))];if(!kat.some(([k])=>k===filtre))filtre='all';$('.sz').innerHTML=kat.map(([k,a])=>`<button type="button" data-filter="${kac(k)}" aria-pressed="${k===filtre}">${kac(a)}</button>`).join('');suz(filtre)};
if(typeof gorunum?.search==='string')$('#menu-ara').value=gorunum.search.slice(0,120);$('#menu-ara').addEventListener('input',()=>suz(filtre));
$('.kartlar').innerHTML=U.map((u,i)=>`<article class="kart" data-k="${kac(u.kategori)}" data-ka="${kac(SO.urunler[i].kategori)}" style="${renk(u)}"><button type="button" class="fav-btn" data-fav="${i}" aria-pressed="${favlar.includes(i)}" aria-label="${kac(T(favlar.includes(i)?'Favorilerden çıkar':'Favorilere ekle')+' · '+u.ad)}">♥</button><b aria-hidden="true">${u.dev}</b><div class="kr">${urun(u,'',true)}<img src="img/${u.ucusan[0]}.webp" alt="" loading="lazy" decoding="async"><img src="img/${u.ucusan[1]}.webp" alt="" loading="lazy" decoding="async"></div>${u.rozet?`<span class="rz">${kac(u.rozet)}</span>`:''}<div class="st"><h3>${kac(u.ad)}</h3><b>${lira(u.fiyat)}</b></div><p>${kac(u.tur)}</p><div class="fl">${kok(u)?`${T('Alkolsüz')} <b>${lira(S.alkolsuzKokteyl)}</b>`:S.boylar.map(b=>`<span>${kac(b[0])} <b>${lira(u.fiyat+b[1])}</b></span>`).join('')}</div>${u.sir?`<button type="button" class="ib2" data-sir="${i}" aria-label="${T('Barmenin notu')}">i</button>`:''}<div class="al"><button class="dg bos" data-git="${i}">${T('Yakından bak')}</button><button class="dg" data-ekle="${i}">${T('Ekle')}</button></div></article>`).join('');
$('.sz').onclick=e=>{const b=e.target.closest('button');if(!b)return;filtre=b.dataset.filter;$$('.sz button').forEach(x=>x.setAttribute('aria-pressed',x===b));suz(filtre)};
$('.kartlar').onclick=e=>{const d=e.target.dataset;if(d.fav!==undefined){favToggle(+d.fav);return}if(d.git){V.scrollIntoView();git(+d.git)}if(d.ekle)koy(duz(+d.ekle),1)};
const mlzYaz=()=>{const l=LI();$('.mlz').innerHTML=S.malzemeler.filter(m=>l.includes(m[3])).map(m=>`<div style="${renk(U[m[3]])}"><img src="img/${m[0]}.webp" alt="" loading="lazy" decoding="async"><h3>${kac(m[1])}</h3><p>${kac(m[2])}</p></div>`).join('')};
const GR=$$('.gr'),yas=$('.yas');let yasTamam=false;try{yasTamam=sessionStorage.getItem('yas')==='1'}catch{}
const grYaz=()=>GR.forEach(g=>g.innerHTML=S.gruplar.map(([k,a])=>`<button type="button" data-g="${k}" aria-pressed="${k===G}">${kac(a)}</button>`).join('')+(S.atistirma&&g.closest('.vitrin')?'<a href="#atistirmalik">'+T('Atıştırmalıklar')+'</a>':''));
function grupAc(k){if(k===G||!S.gruplar.some(g=>g[0]===k))return;window.bsN++;if(k===S.yasSor&&!yasTamam){yas.dataset.g=k;yas.showModal();return}const y=S.gruplar.findIndex(g=>g[0]===k)>S.gruplar.findIndex(g=>g[0]===G)?1:-1;if(B)bitir(p>.5);G=k;grYaz();seciciYaz();szYaz();mlzYaz();seritYaz();ruhYaz();altYaz();akYaz();git(LI()[0],y)}
if(S.gruplar){V.classList.add('gruplu');grYaz();GR.forEach(g=>g.onclick=e=>{const b=e.target.closest('button');b&&grupAc(b.dataset.g)});
 yas.onclick=e=>{const c=e.target.dataset.y;if(!c)return;yas.close();if(c==='1'){yasTamam=true;try{sessionStorage.setItem('yas','1')}catch{}grupAc(yas.dataset.g)}}}else GR.forEach(g=>g.remove());
const RB=$('.ruh');let rS=0,rK=0;const ruhYaz=(s=0)=>{if(!S.ruh)return;rK=s===rS?rK+1:0;rS=s;const l=S.ruh[G],ad=l[s][1][rK%l[s][1].length],i=U.findIndex(u=>u.ad===ad),u=U[i];RB.style.cssText=renk(u);
 $('.rs').innerHTML=l.map((x,j)=>`<button type="button" data-r="${j}" aria-pressed="${j===s}">${kac(x[0])}</button>`).join('');
 oneriYaz(i,-1)};
let sonOneri=null;function oneriYaz(i,a){sonOneri=[i,a];const u=U[i],x=a>=0?S.atistirma[a]:null;RB.style.cssText=renk(u);
 $('.ro').innerHTML=`<b aria-hidden="true">${u.dev}</b>${urun(u)}<img src="img/${u.ucusan[0]}.webp" alt=""><img src="img/${u.ucusan[3]}.webp" alt="">`;
 $('.rm').innerHTML=`<small>${T(x?'Barmenin seçimi':'Önerimiz')}</small><h3>${kac(u.ad)}</h3><p>${kac(u.aciklama)}</p>${x?`<div class="by2"><img src="${x[5]}" alt="" loading="lazy"><span><small>${T('Yanına')}</small><b>${kac(x[0])}</b>${lira(x[2])}</span></div>`:u.notu?`<div class="bn"><b>${T('Barmenden not')}</b>${kac(u.notu)}</div>`:''}<div class="od"><button type="button" class="dg" data-git="${i}">${T('Yakından bak')}</button>${x?`<button type="button" class="dg bos" data-iki="${i},${a}">${T('İkisini sepete ekle')}</button>`:''}</div>`;
 if(!sakin)$('.ro .kahraman').animate([{transform:'translate(-50%,-50%) rotate(12deg) scale(.7)',opacity:0},{transform:'translate(-50%,-50%) rotate(-5deg) scale(1)',opacity:1}],{duration:600,easing:'cubic-bezier(.2,1.3,.4,1)'})}
if(S.ruh)RB.onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.bs)return;window.bsN++;if(b.dataset.iki){const[i,a]=b.dataset.iki.split(',').map(Number);koy(duz(i),1);koy({a},1);b.textContent=T('Eklendi');return}if(b.dataset.r){const r=+b.dataset.r;ruhYaz(r);$(`[data-r="${r}"]`).focus({preventScroll:true})}else if(b.dataset.git){V.scrollIntoView();git(+b.dataset.git)}};else RB.remove();
szYaz();mlzYaz();rS=-1;ruhYaz();
const RK=['#ffd84d','#ffb3c6','#d3e86b','#8fd8ff','#ffa64d'],cik=t=>t.split(' ').map((k,i)=>`<i style="--c:${RK[i%5]};--n:${i};--e:${[-4,2,-2,4,-3][i%5]}deg">${kac(k)}</i>`).join(' ');
const akYaz=()=>{if(!S.atistirma)return;$('.ak').innerHTML=S.atistirma.map((a,k)=>{const u=es(k);return`<article class="at"><img src="${a[5]}" alt="${kac(a[0])}" width="960" height="600" loading="lazy"><div><h3>${kac(a[0])}</h3><p>${kac(a[1])}</p><button type="button" class="yn" data-git="${U.indexOf(u)}">${T('Yanına')}: ${kac(u.ad)}</button><div class="af"><b>${lira(a[2])}</b><button type="button" class="dg" data-a="${k}">${T('Ekle')}</button></div></div></article>`}).join('')};
if(S.atistirma){akYaz();$('.ak').onclick=e=>{const d=e.target.dataset;if(d.git){V.scrollIntoView();git(+d.git)}if(d.a)koy({a:+d.a},1)}}else{$('.atis').remove();$('nav [href="#atistirmalik"]').remove();$('.bosl').textContent='Sepet boş. Vitrinden bir içecek seçin.'}
const altYaz=()=>{if(!S.kapanis)return;const l=LI(),k=[0,1,2,3,4,5].map(i=>U[l[i%l.length]]);$('.ks').innerHTML=k.map((u,i)=>bardak(u,'',`--n:${i};--bo:${(u.boy||100)/100}`)).join('')};
if(S.kapanis){$('.alt').classList.add('canli');$('.kn').innerHTML=`<h2>${cik(S.kapanis[0])}</h2><button type="button" class="dg">${kac(S.kapanis[1])}</button>`;$('.kn button').onclick=()=>V.scrollIntoView();altYaz()}
const CP=$('.cephe');if(S.cephe){CP.innerHTML=`<img src="${S.cephe[0]}" srcset="${S.cephe[1]} 1152w, ${S.cephe[0]} 2304w" sizes="100vw" alt="${kac(S.cephe[2])}" loading="lazy" width="2304" height="1540">`;const f=()=>{if(sakin)return;const r=CP.getBoundingClientRect(),q=sin((innerHeight-r.top)/(innerHeight+r.height));CP.firstChild.style.transform=`scale(${1.14-.14*q})`};addEventListener('scroll',f,{passive:true});f()}else CP.remove();
$('#hb').textContent=S.hikaye[0];$('#hy').textContent=S.hikaye[1];$('.adim').innerHTML=S.adimlar.map(a=>`<li><h3>${kac(a[0])}</h3><span>${kac(a[1])}</span></li>`).join('');
$$('[data-m]').forEach(e=>{if(S.logo){e.classList.add('lg');e.innerHTML=`<img src="${e.closest('.ust')?S.logoKucuk||S.logo:S.logo}" alt="${kac(S.marka)}">`}else e.textContent=S.marka});document.body.classList.toggle('logolu',!!S.logo);$$('[data-s]').forEach(e=>e.textContent=S.slogan);$('#yer').textContent=S.adres+' · '+T('Her gün')+' '+nk(S.saat.acilis+' – '+S.saat.kapanis);document.title=S.marka+' | '+T('Dijital Menü');
const bf=$('.alt .buyuk');bf.style.fontSize=`min(${92/(S.marka.length*.47)}vw,300px)`;
const PR=$('.perde');let perdeGoruldu=!!gorunum;try{perdeGoruldu=perdeGoruldu||sessionStorage.getItem('bar-intro-seen')==='1'||sessionStorage.getItem('bar-yer')!==null;sessionStorage.setItem('bar-intro-seen','1')}catch{}if(S.acilis&&!sakin&&!perdeGoruldu){PR.classList.add('ac');PR.removeAttribute('aria-hidden');const[a,b]=S.acilis;PR.innerHTML=`<s></s><s></s><s></s>${bardak(U[2],'pb sol')}${bardak(U[3],'pb sag')}${['cekirdek','cilek','portakal','lime','ananas','yaprak'].map((n,i)=>`<img class="pm" style="--n:${i}" src="img/${n}.webp" alt="">`).join('')}<div class="po"><div class="ps"><b>${kac(a[0])}</b><img src="${S.logo}" alt=""><b>${kac(a[1])}</b></div><p>${cik(b)}</p></div><button type="button" class="dg acilis-atla">${T('Atla')}</button>`;PR.onclick=()=>PR.style.animation='perde .5s cubic-bezier(.7,0,.2,1) forwards';$('.acilis-atla',PR).onclick=e=>{e.stopPropagation();PR.remove()};PR.onanimationend=e=>{if(e.target===PR)PR.remove()}}else PR.remove();
ac();sepetYaz();
