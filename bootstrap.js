(async()=>{
 await Promise.all([BB.init(),BBBrand.load()]);
 for(const name of ['dil','motor','efekt','zaman','siparis','bar','siparis-live'])await new Promise((ok,fail)=>{let e=document.createElement('script');e.src=name+'.js?v='+(['bar','siparis','siparis-live'].includes(name)?27:name==='motor'?26:name==='zaman'?21:14);e.onload=ok;e.onerror=fail;document.body.append(e)});
 BBBrand.footer();
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js?v=27',{updateViaCache:'none'}).catch(()=>{})
})().catch(e=>{console.error(e);const n=document.createElement('p');n.className='menu-load-error';n.textContent='Menü yüklenemedi. Sayfayı yenileyip tekrar deneyin. / Menu could not load. Please refresh.';n.setAttribute('role','alert');document.querySelector('main')?.prepend(n)});
