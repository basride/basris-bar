/* Ürün kimliği. Menülerdeki işletme adları ve QR bağlantıları bağımsızdır. */
(() => {
 const brand=Object.freeze({
  name:'Masavya',
  email:'basridmrdn@gmail.com',
  slogan:'İşletmenin tüm kontrolü sende.',
  color:'#f85b2a',
  mark:'M1 31 10 7a5 5 0 0 1 9 0l3 8 3-8a5 5 0 0 1 9 0l9 24H33l-4-12-4.4 12h-5.2L15 19l-4 12Z'
 });
 window.MasavyaBrand=brand;
 if(document.currentScript?.hasAttribute('data-identity-only'))return;
 const mail='mailto:'+brand.email;
 for(const a of document.querySelectorAll('[data-email]')){
  a.href=mail;a.textContent=brand.email;
 }
 for(const a of document.querySelectorAll('[data-offer],[data-trial]')){
  const plan=a.dataset.offer;
  const topic=plan?plan+' paketi için teklif':'Deneme hesabı talebi';
  const message=plan?plan+' paketinin aylık ücreti ve koşulları hakkında bilgi almak istiyorum.':'İşletmem için 14 günlük deneme hesabı talep ediyorum.';
  const body='Merhaba,\r\n\r\n'+message+'\r\n\r\nİşletme adı ve türü\r\n';
  a.href=mail+'?subject='+encodeURIComponent(brand.name+' · '+topic)+'&body='+encodeURIComponent(body);
 }
 const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 36"><path fill="'+brand.color+'" d="'+brand.mark+'"/></svg>';
 const src='data:image/svg+xml,'+encodeURIComponent(icon);
 document.documentElement.style.setProperty('--accent',brand.color);
 document.title=brand.name+' · '+document.title;
 const ico=document.createElement('link');ico.rel='icon';ico.href=src;document.head.append(ico);
 for(const el of document.querySelectorAll('[data-brand]'))el.textContent=brand.name;
 for(const el of document.querySelectorAll('[data-mark]'))el.src=src;
 for(const el of document.querySelectorAll('[data-slogan]')){
  const parts=brand.slogan.trim().split(/\s+/);
  const strong=document.createElement('em');strong.textContent=parts.pop();
  el.replaceChildren(parts.join(' ')+' ',strong);
 }
})();
