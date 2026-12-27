/* Saate bağlı her şey: açık/kapalı, son 45 dakika uyarısı, Happy Hour, akşam sırası. Saatler icerik.js içindeki "saat" satırından gelir.
   Hep Türkiye saatine bakar, ziyaretçinin telefonu başka saatte olsa da. Denemek için adresin sonuna ?saat=18:00 yazılabilir. */
const PRM=new URLSearchParams(location.search),dk=s=>{const[a,b]=s.split(':');return a*60+ +b},nk=s=>LANG==='en'?s:s.replaceAll(':','.');
const TRS=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',hourCycle:'h23',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const o=PRM.get('saat');return{m:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(o||'')?dk(o):p.hour*60+ +p.minute,y:+p.year,a:+p.month,g:+p.day,h:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday)}};
/* açılıştan sonraki dakikaya çevirir: gece yarısını geçen saatler ertesi güne sayılır */
const DR=()=>{const s=S.saat,ac=dk(s.acilis),k=x=>{const v=typeof x==='string'?dk(x):x;return v<ac?v+1440:v},n=k(TRS().m),bit=k(s.kapanis),d={n,acik:n<bit,mutfak:k(s.mutfak)-n,bar:k(s.bar)-n,kap:bit-n};
 const f=S.firsat;d.firsat=!!f&&n>=k(f.bas)&&n<k(f.bit);d.firsatKalan=d.firsat?k(f.bit)-n:0;const a=k(S.aksam);d.aksam=n>=a&&n<bit;
 const az=[];if(d.mutfak>0&&d.mutfak<=45)az.push(T('Mutfağın kapanmasına {} dakika kaldı').replace('{}',d.mutfak));if(d.bar>0&&d.bar<=45)az.push(T('Barın son siparişine {} dakika kaldı').replace('{}',d.bar));if(d.bar<=0&&d.kap>0&&d.kap<=45)az.push(T('Kapanışa {} dakika kaldı').replace('{}',d.kap));d.az=az.join(' · ');return d};
/* Happy Hour indirimi yalnız alkolsüz içeceklere uygulanır */
const indirim=s=>S.firsat&&s.a===undefined&&(!U[s.i].icinde||s.tarif)&&DR().firsat?Math.round(tutar(U[s.i],s)*S.firsat.oran/100)*s.n:0;
/* WhatsApp'a hazır mesaj. Mesajlar işletmeye gittiği için hep Türkçedir */
const wa=t=>S.whatsapp?'https://wa.me/'+S.whatsapp+'?text='+encodeURIComponent(t):'#';
/* grup sırası akşam değişir; bu yüzden her içeceğe kendi grubunu yazarız */
U.forEach(u=>u.grup??=S.gruplar[0][0]);
let masa='';try{masa=(localStorage.getItem('bar-masa')||'').replace(/\D/g,'').slice(0,3).replace(/^0+/,'')}catch{}
const _masaPrm=PRM.get('masa')||'';if(/^[1-9]\d{0,2}$/.test(_masaPrm)){masa=_masaPrm;try{localStorage.setItem('bar-masa',masa)}catch{}}
const masaYazi=()=>masa?`Masa ${masa}: `:'';
