(async()=>{
 await BB.init();
 for(const name of ['dil','motor','efekt','zaman','siparis','bar','siparis-live'])await new Promise((ok,fail)=>{let e=document.createElement('script');e.src=name+'.js?v='+(['motor','bar','siparis','siparis-live'].includes(name)?25:name==='zaman'?21:14);e.onload=ok;e.onerror=fail;document.body.append(e)});
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js?v=25',{updateViaCache:'none'}).catch(()=>{})
})().catch(e=>{console.error(e);const n=document.createElement('p');n.className='menu-load-error';n.textContent='Menü yüklenemedi. Sayfayı yenileyip tekrar deneyin. / Menu could not load. Please refresh.';n.setAttribute('role','alert');document.querySelector('main')?.prepend(n)});
