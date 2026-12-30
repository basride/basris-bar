/* Örnek menüler (ornek-kafe.html, ornek-restoran.html) sunucuya hiç bağlanmaz: fiyat ve stok içerik dosyasından gelir, sipariş kimseye gitmez. */
(()=>{
 'use strict';
 const B=window.BB,S=window.SITE,tur=document.documentElement.dataset.ornek;
 B.tenant='ornek-'+tur;B.ornek=tur;B.kapali=new Set(['yarisma','istek','diller','yilbasi','su','eve']);B.kapali.forEach(k=>document.documentElement.classList.add('oz-yok-'+k));
 const h=x=>x+':00',ayar={id:1,opening:h(S.saat.acilis),closing:h(S.saat.kapanis),kitchen_cutoff:h(S.saat.mutfak),bar_cutoff:h(S.saat.bar),happy_start:'15:00:00',happy_end:'17:00:00',happy_rate:0,virgin_price:1,orders_enabled:true};
 const urun=(id,ad,fiyat,kind)=>({id,name:ad,price:fiyat,kind,available:true,archived:false,extras_version:null});
 const liste=[...S.urunler.map((u,i)=>urun('i'+i,u.ad,u.fiyat,'drink')),...S.atistirma.map((a,i)=>urun('a'+i,a[0],a[2],'snack'))];
 const promo=()=>({venue:B.tenant,settings:ayar,products:liste,campaigns:[],pairs:[],server_now:new Date().toISOString(),happy:{start:ayar.happy_start,end:ayar.happy_end,rate:0,virgin_price:1,orders_enabled:true}});
 B.refreshPromo=async()=>{B.promo=promo();B.promoReady=true;B.promoClock=0;return true};
 B.init=async()=>{await B.refreshPromo();B.products=Object.fromEntries(liste.map(p=>[p.id,p]));B.settings={...ayar};B.initialSignature=B.signature(liste);B.extraVersions={};B.token=null;B.ready=true};
 B.rpc=B.rest=B.request=async()=>{throw Error('ORNEK')};
 window.BBBrand={name:S.marka,live:true,data:null,instagram:'',load:async()=>{},footer(){}};
 document.documentElement.classList.add('brand-no-wa');
 // Türkçe yazıların işletmeye göre değişen karşılıkları
 let cev=x=>x;Object.defineProperty(window,'CEVIR',{configurable:true,get:()=>x=>S.sozler?.[x]??cev(x),set:v=>{cev=v}});
})();
