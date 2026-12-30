(async()=>{
 await Promise.all([BB.init(),BBBrand.load()]);
 if(BB.tenant&&(!BB.ready||!BBBrand.live)){BB.block();return}
 let dil='';try{if(!BB.acik('diller'))BB.local.removeItem('bar-dil');dil=BB.local.getItem('bar-dil')}catch{}
 if(['de','ru','ar'].includes(dil))await new Promise(ok=>{const e=document.createElement('script');e.src='dil-'+dil+'.js?v=400';e.onload=e.onerror=ok;document.body.append(e)});
 for(const name of ['dil','motor','efekt','zaman','arama','siparis','bar','siparis-live','yardimci','gece','baglanti'])await new Promise((ok,fail)=>{let e=document.createElement('script');e.src=name+'.js?v=400';e.onload=ok;e.onerror=fail;document.body.append(e)});
 if(!BB.tenant&&SITE.yilbasi&&BB.acik('yilbasi'))await new Promise(ok=>{const e=document.createElement('script');e.src='yilbasi.js?v=400';e.onload=e.onerror=ok;document.body.append(e)});
 BBBrand.footer();document.documentElement.style.visibility='visible';
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js?v=400',{updateViaCache:'none'}).catch(()=>{})
})().catch(e=>{console.error(e);if(BB.tenant){BB.block();return}const n=document.createElement('p');n.className='menu-load-error';n.textContent='Menü yüklenemedi. Sayfayı yenileyip tekrar deneyin. / Menu could not load. Please refresh.';n.setAttribute('role','alert');document.querySelector('main')?.prepend(n)});
