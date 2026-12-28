'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const toggle=el('toggle'),nav=el('nav'),login=el('login'),slug=el('slug');
 function menu(open){
  toggle.setAttribute('aria-expanded',String(open));
  toggle.setAttribute('aria-label',open?'Menüyü kapat':'Menüyü aç');
  nav.classList.toggle('open',open);
 }
 toggle.onclick=()=>menu(!nav.classList.contains('open'));
 document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);toggle.focus()}
 });
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu(false)});
 for(const a of document.querySelectorAll('[data-login]'))a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();login.showModal();slug.focus();
 };
 el('close').onclick=()=>login.close();
 login.addEventListener('click',e=>{
  if(e.target===login){const r=login.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)login.close()}
 });
 slug.oninput=()=>slug.setCustomValidity('');
 el('lookup').onsubmit=e=>{
  e.preventDefault();
  const value=slug.value.trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(value)||value.includes('--')){
   slug.setCustomValidity('3–40 karakterlik bağlantı adını yaz. İngilizce harf, rakam ve arada tek tire kullan.');slug.reportValidity();return;
  }
  const url=new URL('yonetim.html',location.href);
  if(value!=='basris-bar')url.searchParams.set('isletme',value);
  location.assign(url.href);
 };
 const next=el('advance'),desc=el('step-text'),phase=el('phase');
 const flow=[
  [phase.textContent,next.textContent,desc.textContent],
  ['2 / 4 · Hazırlanıyor','Hazır olarak işaretle','İçecek barda, patates mutfakta hazırlanıyor. Her ekip kendi ekranında ürünleri ve misafirin notlarını görüyor.'],
  ['3 / 4 · Hazır','Servis et','Sipariş hazır. Servis ekibi hangi masaya ne götüreceğini görüyor. Masaya ulaştığında servisi tamamla.'],
  ['4 / 4 · Servis edildi','Yeniden dene','Servis tamamlandı. Sipariş artık günün satış raporuna dahil. Gerçek serviste adisyonu ödeme aldığında kapatabilirsin.']
 ];
 let current=0;
 next.hidden=false;
 next.onclick=()=>{
  current=(current+1)%flow.length;
  [phase.textContent,next.textContent,desc.textContent]=flow[current];
  document.querySelectorAll('.progress i').forEach((n,i)=>n.classList.toggle('lit',i<=current));
 };
})();
(()=>{
 const button=document.getElementById('copy-email'),address=document.querySelector('[data-email]'),status=document.getElementById('copy-note');
 if(!address.textContent)return;
 button.hidden=false;
 button.onclick=async()=>{
  try{await navigator.clipboard.writeText(address.textContent);status.textContent='E-posta adresi kopyalandı.'}
  catch{
   const range=document.createRange();range.selectNodeContents(address);
   const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
   status.textContent='Seçilen e-posta adresini kopyalayabilirsin.';
  }
 };
})();
