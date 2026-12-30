/* Menü araması: ürün adından başka "tatlı ama hafif", "sütsüz kahve" gibi tarifleri de anlar; tek harflik yazım hatasını affeder.
   Yazılan her dili tanır (TR, EN, DE, RU, AR). Yeni özellik eklemek için KAV satırına kelimeyi, OZ satırına ürünleri yazın. */
const ARAMA=(()=>{
 const n=x=>String(x).toLocaleLowerCase('tr-TR').replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'').trim();
 const KAV={
  tatli:/^(tatli|sekerli|sweet|suss|сладк|حلو)/,eksi:/^(eksi|sour|sauer|кисл|حامض)/,aci:/^(aci(?!sim)|acimsi|bitter|горьк|مر$)/,ferah:/^(ferah|serin|soguk|fresh|refresh|cool|frisch|kuhl|свеж|прохлад|منعش)/,
  hafif:/^(hafif|yumusak|light|soft|mild|leicht|легк|мягк|خفيف)/,sert:/^(sert|guclu|yogun|agir|strong|stark|kraftig|крепк|قوي)/,kahveli:/^(kahve|coffee|kaffee|кофе|قهوة)/,meyveli:/^(meyve|fruit|frucht|obst|фрукт|فواكه)/,
  kremali:/^(krema|creamy|cream$|cremig|sahne|сливоч|сливк|كريم)/,kopuklu:/^(kopuklu|gazli|bubbl|sparkl|spritzig|игрист|فوار)/,uyandiran:/^(uyandir|enerji|kafein|energy|caffein|wach|бодр|منبه)/,cikolatali:/^(cikolata|chocolate|schoko|шоколад|شوكولا)/,
  sutlu:/^(sutlu|milky|milchig|молочн)/,sutsuz:/^(sutsuz|laktozsuz|vegan|dairy|milchfrei|laktosefrei|безмолоч)/,alkolsuz:/^(alkolsuz|virgin|alkoholfrei|безалкогол)/,kahvesiz:/^(kahvesiz|kafeinsiz|decaf|koffeinfrei)/,sekersiz:/^(sekersiz|sugarfree|zuckerfrei)/,tuzlu:/^(tuzlu|salty|salzig|солен|مالح)/};
 const OZ={'Yeşil Bahçe':'hafif ferah kremali sutlu uyandiran kahvesiz','Karamel Bulutu':'tatli hafif kahveli kremali sutlu uyandiran','Pembe Haziran':'tatli ferah hafif meyveli kremali sutlu kahvesiz','Güney Rüzgârı':'ferah hafif eksi meyveli sutsuz kahvesiz','Mor Uyku':'hafif tatli meyveli sutlu kremali kahvesiz','Gece Vardiyası':'sert kahveli cikolatali kremali sutlu uyandiran',
  'Aperol Spritz':'hafif ferah aci kopuklu meyveli sutsuz kahvesiz','Piña Colada':'tatli hafif meyveli kremali kahvesiz','Espresso Martini':'sert kahveli uyandiran sutsuz','Sex on the Beach':'tatli hafif meyveli sutsuz kahvesiz','White Russian':'tatli kahveli kremali sutlu uyandiran','Mojito':'ferah hafif eksi kopuklu sutsuz kahvesiz','Margarita':'eksi sert ferah tuzlu sutsuz kahvesiz','Negroni':'aci sert sutsuz kahvesiz','Blue Lagoon':'eksi ferah sutsuz kahvesiz meyveli'};
 const BOS=new Set('ama fakat ve veya ile bir biraz birazcik cok az daha sey seyler icecek icki icmek istiyorum isterim olsun olan gibi bana var mi mu icin ne lutfen hem but and a an the some something drink with i want not too und aber etwas ein eine einen getrank mit ich mochte и но с что то нибудь напиток хочу مشروب شيء و لكن أريد'.split(' ').map(n));
 const DEGIL=/^(olmayan|olmasin|degil|istemiyorum|istemem|haric|olmadan)$/,ONCE=/^(no|without|ohne|kein|keine|nicht|не|без|بدون)$/;
 const oz=o=>{const t=n([o.ad,o.tur,o.aciklama,...(o.etiketler||[])].filter(Boolean).join(' '));
  if(OZ[o.ad])return new Set((OZ[o.ad]+' alkolsuz').split(' '));
  const s=new Set(['alkolsuz']);for(const[k,r]of Object.entries(KAV))if(t.split(/[^\p{L}]+/u).some(w=>r.test(w)))s.add(k);if(o.sutsuz)s.add('sutsuz');if(!s.has('kahveli')&&!/espresso|latte|mocha|moka/.test(t))s.add('kahvesiz');return s};
 const yakin=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,f=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++f>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return f+(a.length-i)+(b.length-j)<=1};
 const coz=q=>{const w=n(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean),c=[];let ters=false;
  for(let i=0;i<w.length;i++){const x=w[i];if(DEGIL.test(x)){if(c.length)c.at(-1).ters=true;continue}if(ONCE.test(x)){ters=true;continue}if(BOS.has(x))continue;c.push({x,k:Object.keys(KAV).find(k=>KAV[k].test(x)),ters});ters=false}return c};
 let onQ,onC;
 return{n,uygun(q,o,metin){if(q!==onQ){onQ=q;onC=coz(q)}if(!onC.length)return true;const s=oz(o),kel=metin.split(/[^\p{L}\p{N}]+/u);
  return onC.every(({x,k,ters})=>{const v=k?s.has(k)||(!OZ[o.ad]&&metin.includes(x)):metin.includes(x)||x.length>=5&&/l[iu]$/.test(x)&&metin.includes(x.slice(0,-2))||x.length>=5&&kel.some(y=>yakin(x,y.slice(0,Math.max(x.length,y.length===x.length+1?y.length:x.length))));return ters?!v:v})}};
})();
