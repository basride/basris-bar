/* Her içeceğin kendi bağlantısı: ?icecek=mojito menüde o içeceği açar. "Bağlantı" düğmesi, WhatsApp'ta fotoğraf ve adla görünen sayfayı paylaşır.
   Sayfalar icecek klasöründedir ve araclar/icecek-sayfalari.py ile üretilir. */
(()=>{
 'use strict';
 Object.assign(EN,{'Bağlantı':'Link','Bağlantı kopyalandı.':'Link copied.'});
 const slug=x=>x.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const adres=i=>BB.tenant||BB.ornek||SO.urunler[i].custom?(()=>{const u=new URL(BB.ornek?location.pathname:BB.link('./'),location.href);u.searchParams.set('icecek','i'+i);return u.href})():new URL('icecek/'+slug(window.ILK_AD?.[i]||SO.urunler[i].ad)+'.html',location.href).href;
 $$('.kart').forEach((k,i)=>{const p=$('.paylas-btn',k);if(!p)return;const b=document.createElement('button');b.type='button';b.className='paylas-btn bag-btn';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg><span>'+kac(T('Bağlantı'))+'</span>';
  b.onclick=async()=>{const url=adres(i);if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:U[i].ad+' · '+S.marka,url});return}catch(e){if(e.name==='AbortError')return}}try{await navigator.clipboard.writeText(url);bildirim(T('Bağlantı kopyalandı.'))}catch{prompt(T('Bağlantı'),url)}};const w=document.createElement('div');w.className='pay-satir';p.before(w);w.append(p,b)});
 /* gelen bağlantı */
 const istek=PRM.get('icecek')||'';let i=/^i\d+$/.test(istek)?+istek.slice(1):istek?U.findIndex((u,j)=>slug(SO.urunler[j].ad)===istek):-1;
 if(!U[i]||BB.products['i'+i]?.archived)return;
 const goster=()=>{if(su!==i&&LI().includes(i))git(i,1);V.scrollIntoView()},grupU=U[i].grup||ilkGrup;
 try{const u=new URL(location.href);u.searchParams.delete('icecek');history.replaceState(null,'',u)}catch{}
 if(grupU===G)return setTimeout(goster,400);
 grupAc(grupU);if(G===grupU)setTimeout(goster,700);else yas.addEventListener('close',()=>setTimeout(()=>{if(G===grupU)goster()},500),{once:true});
})();
