if(new URLSearchParams(location.search).has('isletme')){
 document.documentElement.style.visibility='hidden';
 setTimeout(()=>{if(document.documentElement.style.visibility==='hidden'){
  if(window.BB?.block)window.BB.block();
  else{document.body.textContent='İşletme yüklenemedi. Bağlantınızı kontrol edin.';document.documentElement.style.visibility='visible'}
 }},15000);
}
