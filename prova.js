'use strict';
// The rehearsal receives only a read-only snapshot loader. No order, stock or payment API.
window.setupRehearsal=({$,E,money,load,go})=>{
 const box=document.createElement('dialog');
 box.id='rehearsal';box.className='bill-dialog';box.setAttribute('aria-labelledby','rv-title');
 box.innerHTML='<header><div><small>PROVA · KAYITSIZ</small><h2 id="rv-title">Servis provası</h2></div><button id="rv-close">Kapat</button></header><p>Bu prova yalnızca bu pencerede çalışır. Ekibe sipariş gitmez, stok ve kasa değişmez.</p><div id="rv-body"></div>';
 document.body.append(box);
 const body=$('rv-body'),phases=['Sepet','Hazırlık','Servis','Adisyon','Sonuç'];
 let generation=0,menu=[],tables=[],cart=new Map(),station={},step=0,table='',item=0,live=false,paid=0;
 const total=()=>[...cart].reduce((s,[i,n])=>s+n*menu[i].cents,0);
 const price=c=>money(c/100);
 const action=(id,label,main=false,disabled=false)=>'<button type="button" data-rv="'+id+'"'+(main?' class="primary"':'')+(disabled?' disabled':'')+'>'+E(label)+'</button>';
 const row=(a,b)=>'<div class="rv-line"><span>'+a+'</span><strong>'+b+'</strong></div>';
 const lines=area=>[...cart].filter(([i])=>!area||menu[i].area===area).map(([i,n])=>
  row(n+' × '+E(menu[i].name),price(n*menu[i].cents)+(step===0?'<button type="button" data-minus="'+i+'" aria-label="'+E(menu[i].name)+' bir azalt">−</button>':''))).join('');
 function clear(){
  generation++;cart.clear();menu=[];tables=[];station={};step=item=paid=0;table='';live=false;body.replaceChildren()
 }
 function reset(){if(box.open)box.close();clear()}
 function show(html){
  body.innerHTML=html;
  const h=body.querySelector('h3');
  if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  box.scrollTop=0
 }
 async function start(){
  clear();const seq=generation;
  show('<p role="status">Menü ve masalar okunuyor…</p>');
  try{
   const data=await load();
   if(seq!==generation||!box.open)return;
   if(!Array.isArray(data.products)||!Array.isArray(data.tables)||typeof data.live!=='boolean')throw Error();
   menu=data.products.filter(p=>p.available&&!p.archived&&Number(p.price)>0).map(p=>({name:p.name,cents:Math.round(p.price*100),area:p.kind==='snack'?'Mutfak':'Bar'}));
   tables=data.tables.filter(t=>t.active).map(t=>String(t.table_no));
   live=data.live;table=tables[0]||'';draw()
  }catch{
   if(seq===generation&&box.open)show('<h3>Menü veya masalar alınamadı</h3><p>Bağlantını kontrol edip yeniden dene.</p>'+action('restart','Tekrar dene',true))
  }
 }
 function draw(){
  const balance=total()-paid;
  let html='<div class="rv-track" aria-hidden="true">'+phases.map((_,i)=>'<i class="'+(i<=step?'on':'')+'"></i>').join('')+'</div>'+
   '<h3>Adım '+(step+1)+'/5 · '+phases[step]+(step?' · Masa '+E(table):'')+'</h3>';
  if(step===0){
   html+='<div class="rv-meta">'+menu.length+' ürün · '+tables.length+' aktif masa · Sipariş ayarı '+(live?'açık':'kapalı')+'</div>';
   if(!menu.length||!tables.length){
    return show(html+'<p>Prova için satışta bir ürün ve aktif bir masa gerekiyor.</p>'+(!menu.length?action('products','Menüye git'):'')+(!tables.length?action('tables','Masalara git'):'')+action('restart','Yenile'))
   }
   html+='<p>Liste fiyatları kullanılır. Ekstralar, kampanyalar ve çalışma saatleri uygulanmaz.</p>'+
    '<label>Masa<select id="rv-table">'+tables.map(t=>'<option value="'+E(t)+'"'+(t===table?' selected':'')+'>Masa '+E(t)+'</option>').join('')+'</select></label>'+
    '<label>Ürün<select id="rv-item">'+menu.map((p,i)=>'<option value="'+i+'"'+(i===item?' selected':'')+'>'+E(p.name)+' · '+price(p.cents)+' · '+p.area+'</option>').join('')+'</select></label>'+
    action('add','+ Sepete ekle',false,(cart.get(item)||0)>=20)+
    (cart.size?lines()+row('Toplam',price(total())):'<p>Sepete bir ürün ekle. Barı ve mutfağı birlikte denemek için içecek ve atıştırmalık seç.</p>')+
    action('prep','Hazırlığa geç',true,!cart.size)
  }else if(step===1){
   for(const [key,n] of Object.entries(station)){
    html+='<section><h4>'+key+' · '+['Yeni','Hazırlanıyor','Hazır ✓'][n]+'</h4>'+lines(key)+
     (n<2?action(key,n?'Hazır işaretle':'Hazırlamaya başla'):'')+'</section>'
   }
   html+='<p>Her bölüm hazır olduğunda servise geçebilirsin.</p>'+action('serve','Servise geç',true,Object.values(station).some(n=>n!==2))
  }else if(step===2){
   html+=lines()+row('Toplam',price(total()))+'<p>Ürünleri masayla karşılaştırıp servisi onayla.</p>'+action('bill','Prova servisini tamamla',true)
  }else if(step===3){
   html+=row('Adisyon',price(total()))+row('Ödenen',price(paid))+row('Kalan',price(balance))+
    '<form id="rv-pay"><label>Örnek tutar (₺)<input type="number" name="amount" min="0.01" step="0.01" max="'+balance/100+'" required value="'+balance/100+'"></label><p>Kısmi ödeme için kalan tutardan daha düşük bir tutar gir.</p><button class="primary">Ödemeyi canlandır</button></form>'
  }else{
   html+='<div class="rv-meta">Prova tamamlandı · Kalan 0 ₺</div>'+lines()+row('Örnek ödeme',price(paid))+
    '<p>Gerçek sipariş veya ödeme kaydı oluşmadı. Sahada masa QR kodunu, personel ekranına teslimi ve servis sonucunu ayrıca doğrula.</p>'+
    action('restart','Yeni prova',true)
  }
  if(step>0&&step<4)html+=action('restart','Baştan başla');
  show(html)
 }
 body.onchange=e=>{
  if(e.target.id==='rv-table')table=e.target.value;
  if(e.target.id==='rv-item'){item=Number(e.target.value);body.querySelector('[data-rv=add]').disabled=(cart.get(item)||0)>=20}
 };
 body.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!box.open)return;
  const a=b.dataset.rv;
  if(a==='restart')return start();
  if(a==='products'||a==='tables'){reset();go(a);return}
  if(step===0&&b.hasAttribute('data-minus')){
   const i=Number(b.dataset.minus),n=cart.get(i);if(n>1)cart.set(i,n-1);else cart.delete(i)
  }else if(step===0&&a==='add'&&menu[item]&&(cart.get(item)||0)<20)cart.set(item,(cart.get(item)||0)+1);
  else if(step===0&&a==='prep'&&cart.size&&tables.includes(table)){
   for(const i of cart.keys())station[menu[i].area]=0;
   step=1
  }else if(step===1&&Object.hasOwn(station,a)&&station[a]<2)station[a]++;
  else if(step===1&&a==='serve'&&Object.values(station).every(n=>n===2))step=2;
  else if(step===2&&a==='bill')step=3;
  else return;
  draw()
 };
 body.onsubmit=e=>{
  e.preventDefault();if(step!==3||e.target.id!=='rv-pay'||!box.open)return;
  const amount=Math.round(e.target.elements.amount.valueAsNumber*100);
  if(!Number.isSafeInteger(amount)||amount<1||amount>total()-paid)return;
  paid+=amount;if(paid===total())step=4;draw()
 };
 $('rv-open').hidden=false;
 $('rv-open').onclick=()=>{if(!box.open){box.showModal();start()}};
 $('rv-close').onclick=reset;box.onclose=()=>{if(!box.open)clear()};
 return {reset}
};
