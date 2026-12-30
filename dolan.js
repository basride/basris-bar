/* Sipariş ilerledikçe dolan bardak. Rengi siparişteki ilk içecekten alır; yiyecekse sıcak bir altın rengi olur.
   Alındı: dipte biraz · Hazırlanıyor: tahmini süreye göre yavaş yavaş yükselir · Hazır: tam dolu ve süslü · Servis: buhar yerine yıldızlar */
window.Dolan=(()=>{
 const NS=136;let son='',veri=null,kutu=null;
 function renk(r){for(const i of r.items||[]){const m=/^i(\d+)$/.exec(String(i.id||'')),u=m&&window.SITE?.urunler?.[+m[1]];if(u?.renk)return[u.renk[0],u.renk[1],!!u.icinde]}return['#ffd37a','#d9822b',false]}
 function oran(r){
  if(r.status==='ready'||r.status==='served')return 1;if(r.status==='cancelled')return 0;if(r.status==='new')return .16;
  const bas=Date.parse(r.preparing_at||r.created_at),sure=Math.max(2,Number(r.eta_max)||10)*6e4;return .28+.56*Math.min(1,Math.max(0,(Date.now()-bas)/sure));
 }
 function kur(r){
  const [a,b,kok]=renk(r);
  // iki bardak biçimi: kokteyl için ince uzun, diğerleri için geniş
  const yol=kok?'M34 14 L41 146 Q42 156 52 156 H88 Q98 156 99 146 L106 14 Z':'M26 18 L37 146 Q38 156 48 156 H92 Q102 156 103 146 L114 18 Z';
  kutu.innerHTML='<svg viewBox="0 0 140 176"><defs><clipPath id="dl-k"><path d="'+yol+'"/></clipPath><linearGradient id="dl-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs>'
   +'<g class="dl-sus"><path d="M84 30 L104 -6" stroke="#fff6e6" stroke-width="5" stroke-linecap="round"/></g>'
   +'<g clip-path="url(#dl-k)"><rect width="140" height="176" fill="#ffffff12"/><g class="dl-sivi"><path class="dl-dalga" d="M-140 8 q17.5 -9 35 0 t35 0 t35 0 t35 0 t35 0 t35 0 t35 0 t35 0 V200 H-140 Z" fill="url(#dl-r)"/></g>'
   +'<g class="dl-buz" fill="#ffffff30" stroke="#ffffff66"><rect x="50" y="4" width="20" height="20" rx="5" transform="rotate(-14 60 14)"/><rect x="74" y="8" width="18" height="18" rx="5" transform="rotate(17 83 17)"/></g>'
   +'<g class="dl-kabar" fill="#ffffff80">'+[52,64,76,88,58,82].map((x,i)=>'<circle cx="'+x+'" cy="150" r="'+(1.6+i%3*.7)+'" style="--n:'+i+'"/>').join('')+'</g></g>'
   +'<path d="'+yol+'" fill="none" stroke="#fff6e6" stroke-width="3.4" stroke-linejoin="round"/>'
   +'<g class="dl-sus"><circle cx="'+(kok?104:111)+'" cy="24" r="15" fill="#d6e85c" stroke="#7fa52b" stroke-width="3"/><path d="M'+(kok?104:111)+' 11 v26 m-13 -13 h26 m-22 -9 l18 18 m0 -18 l-18 18" stroke="#7fa52b" stroke-width="1.6"/></g></svg><b></b>';
 }
 function guncelle(){
  if(!veri||!kutu)return;const o=oran(veri),y=156-o*(veri.status==='ready'||veri.status==='served'?126:120);
  kutu.style.setProperty('--y',(y-8)+'px');kutu.dataset.durum=veri.status;kutu.querySelector('b').textContent=veri.status==='cancelled'?'':veri.status==='served'?'Afiyet olsun':'%'+Math.round(o*100);
 }
 setInterval(guncelle,5000);
 return{ciz(k,r){const s=JSON.stringify([r.id,(r.items||[]).map(i=>i.id)]);kutu=k;veri=r;if(s!==son){son=s;kur(r);kutu.getBoundingClientRect()}guncelle()}};
})();
