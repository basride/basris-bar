/* Canlı fiyat ve stok. Bağlantı yoksa fiyat hiç yazılmaz; eski fiyat gösterilmez. */
(async()=>{
 const id=document.body.dataset.id,el=document.getElementById('fiyat');
 try{
  const r=await fetch('https://patyfnlzohfciaiwsyts.supabase.co/rest/v1/rpc/bb_campaigns_public',{method:'POST',headers:{apikey:'sb_publishable_5mY8NI5kofr9IQBZPxOHMA_epgnaoVQ','Content-Type':'application/json'},body:'{}'});if(!r.ok)return;
  const d=await r.json(),p=d.products.find(x=>x.id===id),tl=n=>n.toLocaleString('tr-TR')+' ₺';if(!p||p.archived)return;
  if(p.available===false){el.textContent='Bu akşam bitti';return}
  el.textContent=tl(p.price);if(p.kind==='cocktail'){const s=document.createElement('small');s.textContent='Alkolsüz '+tl(d.settings.virgin_price);el.append(s)}
 }catch{}
})();
