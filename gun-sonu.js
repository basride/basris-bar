/* Kapanış özeti ve yarına hazırlık. Yeni kayıt oluşturmaz; var olan rapor, analiz ve stok bilgisini tek ekranda toplar.
   Akıllı analiz paketi olmayan işletmede temel raporla, stok paketi olmayan işletmede malzeme listesi olmadan çalışır. */
window.setupDayTools=({$,E,rpc,num,money,isoDay,daysBefore,notice,go,epoch,state,can,liste})=>{
 const GUN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'],n0=x=>Number(x)||0;
 const wd=d=>new Date(d+'T12:00:00Z').getUTCDay(),kisa=d=>d.slice(8,10)+'.'+d.slice(5,7);
 const saat=()=>+new Date().toLocaleString('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',hour12:false}).slice(0,2)%24;
 const box=document.createElement('dialog');box.id='gun-dialog';box.className='gun-dialog';box.setAttribute('aria-labelledby','gun-baslik');document.body.append(box);
 let seq=0;
 box.addEventListener('close',()=>{seq++;box.replaceChildren()});box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-gun-kapat]'))box.close();const g=e.target.closest('[data-gun-git]');if(g){box.close();if(g.dataset.gunGit==='liste')liste('close');else go(g.dataset.gunGit)}});
 const cerceve=(b,alt,ic)=>{box.innerHTML='<div class="gun-bas"><div><h2 id="gun-baslik">'+E(b)+'</h2><p class="muted">'+alt+'</p></div><button type="button" data-gun-kapat aria-label="Kapat">×</button></div>'+ic};
 const sayi=(k,v,alt='',c='')=>'<div class="gun-sayi '+c+'"><small>'+E(k)+'</small><strong>'+E(v)+'</strong>'+(alt?'<span>'+E(alt)+'</span>':'')+'</div>';
 const satir=(a,b,c='')=>'<li class="'+c+'"><span>'+a+'</span><b>'+E(b)+'</b></li>';
 /* tek dönem: önce ayrıntılı analiz, olmazsa temel rapor */
 async function donem(a,b){
  if(can('analytics'))try{const d=await rpc('bb_admin_analytics',{p_start:a,p_end:b}),c=d.current;
   return{tam:true,ciro:n0(c.sales),servis:n0(c.served),alinan:n0(c.received),iptal:n0(c.cancelled),adet:n0(c.units),nakit:n0(c.cash),kart:n0(c.card),tahsil:n0(c.paid),urun:d.products.map(p=>({ad:p.name,adet:n0(p.units),tutar:n0(p.sales)}))}}catch(e){if(e.message!=='PLAN_REQUIRED')throw e}
  const r=await rpc('bb_admin_report',{p_start:a,p_end:b});
  return{tam:false,ciro:n0(r.period_total),servis:n0(r.period_served),alinan:n0(r.period_orders),urun:(r.top_products||[]).map(p=>({ad:p.name,adet:n0(p.quantity),tutar:n0(p.total)}))};
 }
 const stok=async()=>{if(!can('inventory'))return null;try{return await rpc('bb_admin_inventory',{})}catch{return null}};
 /* ---- Günü kapat ---- */
 async function kapat(hangi){
  const bugun=isoDay(),gece=saat()<6;hangi??=gece?'gece':'bugun';
  const [a,b,ad]=hangi==='dun'?[daysBefore(bugun,1),daysBefore(bugun,1),'Dün']:hangi==='gece'?[daysBefore(bugun,1),bugun,'Dün akşamdan şu ana kadar']:[bugun,bugun,'Bugün'];
  const my=++seq,ep=epoch();
  const sec='<div class="segmented gun-sec">'+[...(gece?[['gece','Bu gece']]:[]),['bugun','Bugün'],['dun','Dün']].map(([k,t])=>'<button type="button" data-gun-donem="'+k+'" class="'+(k===hangi?'selected':'')+'" aria-pressed="'+(k===hangi)+'">'+t+'</button>').join('')+'</div>';
  cerceve('Kapanış özeti',E(ad+' · '+(a===b?kisa(a)+' '+GUN[wd(a)]:kisa(a)+' – '+kisa(b))),sec+'<p class="muted gun-bekle" role="status">Rakamlar toplanıyor…</p>');
  if(!box.open)box.showModal();
  box.querySelectorAll('[data-gun-donem]').forEach(x=>x.onclick=()=>kapat(x.dataset.gunDonem));
  try{
   const [d,o,inv,kl]=await Promise.all([donem(a,b),a===b?donem(daysBefore(a,7),daysBefore(b,7)).catch(()=>null):null,stok(),hangi==='dun'?null:rpc('bb_checklist',{op:'list',data:{}}).catch(()=>null)]);
   if(my!==seq||ep!==epoch())return;
   const klEksik=(kl?.items||[]).filter(x=>x.kind==='close'&&!x.done_at).length;const s=state(),biten=s.products.filter(p=>!p.archived&&p.available===false).map(p=>p.name),acik=s.bills?.open||[],bekleyen=s.orders.length,az=(inv?.materials||[]).filter(m=>+m.qty<=+m.low_qty).sort((x,y)=>+x.qty-+y.qty);
   const en=d.urun.filter(p=>p.adet>0).sort((x,y)=>y.adet-x.adet||y.tutar-x.tutar).slice(0,5),fark=o&&o.ciro>0?Math.round((d.ciro/o.ciro-1)*100):null;
   const uyari=[...(bekleyen?[[num(bekleyen)+' sipariş hâlâ açık','orders']]:[]),...(acik.length?[[num(acik.length)+' masanın hesabı kapanmadı · kalan '+money(acik.reduce((t,x)=>t+n0(x.due),0)),'tables']]:[]),...(klEksik?[['Kapanış listesinde '+num(klEksik)+' madde işaretlenmedi','liste']]:[])];
   const govde='<div class="gun-ciro"><small>Servis edilen satış</small><strong>'+E(money(d.ciro))+'</strong>'+(fark===null?'':'<span class="'+(fark>=0?'green':'red')+'">Geçen '+E(GUN[wd(a)].toLocaleLowerCase('tr'))+' gününe göre %'+Math.abs(fark)+(fark>=0?' fazla':' az')+'</span>')+'</div>'
    +'<div class="gun-izgara">'+sayi('Servis edilen',num(d.servis)+' sipariş')+sayi('Ortalama sipariş',money(d.servis?Math.round(d.ciro/d.servis):0))+(d.tam?sayi('Nakit',money(d.nakit))+sayi('Kart',money(d.kart))+sayi('Satılan ürün',num(d.adet)+' adet')+sayi('İptal',num(d.iptal),'',d.iptal?'red':''):sayi('Alınan',num(d.alinan)+' sipariş'))+'</div>'
    +(uyari.length?'<div class="gun-uyari"><b>Kapatmadan önce</b>'+uyari.map(([t,g])=>'<button type="button" data-gun-git="'+g+'">'+E(t)+' →</button>').join('')+'</div>':'')
    +'<div class="gun-iki"><section><h3>En çok satanlar</h3>'+(en.length?'<ol class="gun-liste">'+en.map(p=>satir(E(p.ad),num(p.adet)+' adet')).join('')+'</ol>':'<p class="muted">Bu dönemde servis edilen ürün yok.</p>')+'</section>'
    +'<section><h3>Biten ve azalanlar</h3>'+(biten.length||az.length?'<ul class="gun-liste">'+biten.map(x=>satir(E(x),'Satışta değil','red')).join('')+az.slice(0,8).map(m=>satir(E(m.name),num(m.qty)+' '+m.unit,+m.qty<=0?'red':'gold')).join('')+'</ul>':'<p class="muted">'+(inv?'Her şey yeterli görünüyor.':'Kapalı ürün yok. Malzeme takibi için stok paketi gerekir.')+'</p>')+'</section></div>'
    +'<div class="gun-alt"><button type="button" id="gun-kopya">Metni kopyala</button><button type="button" id="gun-yazdir">Yazdır</button><button type="button" class="primary" id="gun-yarin">Yarına hazırlan →</button></div>';
   box.querySelector('.gun-bekle').outerHTML=govde;
   const metin=['Kapanış özeti · '+(a===b?kisa(a)+' '+GUN[wd(a)]:kisa(a)+' – '+kisa(b)),'Satış: '+money(d.ciro)+' ('+num(d.servis)+' sipariş)',...(d.tam?['Nakit: '+money(d.nakit)+' · Kart: '+money(d.kart)]:[]),...(en.length?['En çok satan: '+en.map(p=>p.ad+' '+num(p.adet)).join(', ')]:[]),...(biten.length||az.length?['Biten/azalan: '+[...biten,...az.slice(0,8).map(m=>m.name)].join(', ')]:[])].join('\n');
   $('gun-kopya').onclick=async e=>{const t=e.currentTarget;try{await navigator.clipboard.writeText(metin);t.textContent='Kopyalandı ✓'}catch{notice('Kopyalanamadı.',true)}};
   $('gun-yazdir').onclick=()=>{document.body.classList.add('gun-yaz');window.print();setTimeout(()=>document.body.classList.remove('gun-yaz'),500)};
   $('gun-yarin').onclick=yarin;
  }catch(e){if(my===seq){const p=box.querySelector('.gun-bekle');if(p)p.textContent='Özet alınamadı. Bağlantıyı kontrol edip yeniden açın.'}}
 }
 /* ---- Yarına hazırlık ----
    Tahmin = son 4 haftanın aynı günü (ağırlık 0,6) + son 28 günün satış olan günleri (0,4). Malzeme payı %15 fazlasıyla yazılır. */
 async function yarin(){
  const bugun=isoDay(),hedef=saat()<6?bugun:daysBefore(bugun,-1),g=wd(hedef),my=++seq,ep=epoch();
  cerceve('Yarına hazırlık',E(kisa(hedef)+' '+GUN[g]+' için tahmin'),'<p class="muted gun-bekle" role="status">Son 4 hafta inceleniyor…</p>');if(!box.open)box.showModal();
  try{
   const ayni=[1,2,3,4].map(i=>daysBefore(hedef,7*i));
   const [gunler,genel,rapor,inv]=await Promise.all([Promise.all(ayni.map(x=>donem(x,x))),donem(daysBefore(hedef,28),daysBefore(hedef,1)),rpc('bb_admin_report',{p_start:daysBefore(hedef,28),p_end:daysBefore(hedef,1)}),stok()]);
   if(my!==seq||ep!==epoch())return;
   const dolu=gunler.filter(x=>x.servis>0),acikGun=(rapor.daily||[]).filter(x=>n0(x.count)>0).length;
   if(genel.servis<10||acikGun<3){box.querySelector('.gun-bekle').outerHTML='<div class="gun-uyari"><b>Tahmin için henüz erken</b><p>Son 4 haftada '+num(genel.servis)+' servis var. En az 3 ayrı günde toplam 10 servis birikince burada yarının listesi çıkar. Uydurma bir sayı göstermek istemedik.</p></div>';return}
   const hepsi=new Map();const kat=(l,pay)=>{for(const p of l)hepsi.set(p.ad,(hepsi.get(p.ad)||0)+p.adet*pay)};
   const w=dolu.length?.6:0;dolu.forEach(x=>kat(x.urun,w/dolu.length));kat(genel.urun,(1-w)/acikGun);
   const liste=[...hepsi].map(([ad,x])=>({ad,adet:Math.round(x)})).filter(x=>x.adet>0).sort((x,y)=>y.adet-x.adet),sip=Math.round((dolu.length?w*dolu.reduce((t,x)=>t+x.servis,0)/dolu.length:0)+(1-w)*genel.servis/acikGun);
   let mal='';
   if(inv){
    const id=new Map(inv.products.map(p=>[p.name,p.id])),ihtiyac=new Map();let tarifsiz=0;
    for(const p of liste){const r=inv.recipes.find(r=>r.product_id===id.get(p.ad)&&!r.variant);if(!r?.lines?.length){tarifsiz++;continue}for(const l of r.lines)ihtiyac.set(l.material_id,(ihtiyac.get(l.material_id)||0)+p.adet*n0(l.qty)*1.15)}
    const sat=[...ihtiyac].map(([k,q])=>({m:inv.materials.find(m=>m.id===k),q})).filter(x=>x.m).map(x=>({...x,eksik:x.q-n0(x.m.qty)})).sort((x,y)=>y.eksik/y.q-x.eksik/x.q),yuv=x=>num(x>=20?Math.ceil(x):Math.ceil(x*10)/10);
    mal='<section><h3>Malzeme</h3>'+(sat.length?'<ul class="gun-liste gun-mal">'+sat.map(x=>'<li class="'+(x.eksik>0?'red':'')+'"><span>'+E(x.m.name)+'<small>Gereken '+yuv(x.q)+' · elde '+num(x.m.qty)+' '+E(x.m.unit)+'</small></span><b>'+(x.eksik>0?(/^(g|gr|kg|ml|cl|l|lt)$/i.test(x.m.unit)?yuv(x.eksik):num(Math.ceil(x.eksik)))+' '+E(x.m.unit)+' al':'Yeterli')+'</b></li>').join('')+'</ul>':'<p class="muted">Reçete girilince gereken malzeme burada hesaplanır.</p>')+(tarifsiz?'<p class="muted">'+num(tarifsiz)+' ürünün reçetesi yok, malzemeye katılmadı.</p>':'')+'</section>';
   }else mal='<section><h3>Malzeme</h3><p class="muted">Alışveriş listesi için stok ve reçete paketi gerekir.</p></section>';
   box.querySelector('.gun-bekle').outerHTML='<div class="gun-ciro"><small>Beklenen</small><strong>Yaklaşık '+num(sip)+' sipariş</strong><span class="muted">'+(dolu.length?num(dolu.length)+' '+E(GUN[g].toLocaleLowerCase('tr'))+' ve ':'')+num(acikGun)+' iş gününe bakıldı. Tatil ve hava durumu hesaba katılmaz.</span></div><div class="gun-iki"><section><h3>Tahmini satış</h3><ol class="gun-liste">'+liste.slice(0,10).map(p=>satir(E(p.ad),'≈ '+num(p.adet))).join('')+'</ol></section>'+mal+'</div><div class="gun-alt"><button type="button" data-gun-git="inventory">Stok ekranı</button><button type="button" id="gun-yazdir">Listeyi yazdır</button></div>';
   $('gun-yazdir').onclick=()=>{document.body.classList.add('gun-yaz');window.print();setTimeout(()=>document.body.classList.remove('gun-yaz'),500)};
  }catch(e){if(my===seq){const p=box.querySelector('.gun-bekle');if(p)p.textContent='Tahmin alınamadı. Bağlantıyı kontrol edip yeniden açın.'}}
 }
 $('gs-open').onclick=()=>kapat();$('yh-open').onclick=yarin;
 return{close:()=>{if(box.open)box.close()}};
};
