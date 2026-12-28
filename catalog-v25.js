'use strict';
window.BBCatalog = ({$, E, rpc, ensureSession, epoch, notice, refresh, fallback}) => {
 const ui=k=>$('cat-'+k), editor=ui('editor'), groups=ui('groups'), list=$('product-list');
 const bulk=ui('bulk'), extras=ui('extras');
 let shown=[], batch=[];
 const kinds={drink:'Alkolsüz içecek',cocktail:'Kokteyl',snack:'Atıştırmalık'};
 let rows=[], names=[], site, current, photo, localURL, busy=false;
 const options=()=>names.map(n=>'<option value="'+E(n)+'">'+E(n)+'</option>').join('');
 const picture=p=>BB.photoURL(p?.photo)||fallback(p)||'img/logo-k.webp';
 const description=p=>p?.description??(p?.id?.startsWith('a')?SITE.atistirma[+p.id.slice(1)]?.[1]:SITE.urunler[+p?.id?.slice(1)]?.aciklama)??'';
 function render(){
  const q=$('search').value.trim().toLocaleLowerCase('tr'), cat=ui('filter').value, view=ui('view').value;
  shown=rows.filter(p=>p.archived===(view==='archive')&&(!cat||cat===p.category)&&(view!=='on'||p.available)&&(view!=='off'||!p.available)&&(p.name+' '+p.category).toLocaleLowerCase('tr').includes(q));
  ui('bulk-open').disabled=view==='archive'||!shown.length;
  ui('count').textContent=shown.length+' ürün gösteriliyor · '+names.length+' kategori · '+rows.filter(p=>p.archived).length+' arşivde';
  list.innerHTML=shown.map(p=>'<div class="product-row" data-product="'+E(p.id)+'"><div class="product-name"><img src="'+E(picture(p))+'" loading="lazy" alt=""><div><b>'+E(p.name)+'</b><small>'+E(p.category)+(p.category===kinds[p.kind]?'':' · '+kinds[p.kind])+'</small></div></div>'+
    (p.archived?'<b>'+p.price+' ₺</b><button data-act="restore">Geri al</button>':
    '<label>Fiyat (₺)<input type="number" min="1" max="100000" required value="'+p.price+'" aria-label="'+E(p.name)+' fiyat"></label><label class="stock"><input type="checkbox" '+(p.available?'checked':'')+'> Satışta</label><button class="primary" data-act="save">Kaydet</button><button data-act="edit">Düzenle</button><button data-act="archive">Arşivle</button>')+'</div>').join('')||'<div class="empty">Bu görünümde ürün yok.</div>';
 }
 function load(d){
  rows=d.products;names=d.categories.sort((a,b)=>a.localeCompare(b,'tr'));site=d.site;
  const old=ui('filter').value;
  ui('filter').innerHTML='<option value="">Tüm kategoriler</option>'+options();
  if(names.includes(old))ui('filter').value=old;
  render();
 }
 $('search').oninput=ui('filter').onchange=ui('view').onchange=render;
 function release(){if(localURL)URL.revokeObjectURL(localURL);localURL=null}
 function reset(){
  release();bulk.close();shown=[];batch=[];extras.replaceChildren();ui("preview-list").replaceChildren();editor.close();groups.close();rows=[];names=[];current=null;site=null;busy=false;
  ui('form').reset();ui('group-form').reset();ui('view').value='active';$('search').value='';
  for(const k of ['filter','category','original'])ui(k).replaceChildren();
  ui('preview').removeAttribute('src');
 }
 for(const d of [editor,groups,bulk]){
  d.querySelector('[data-dismiss]').onclick=()=>d.close();
  d.oncancel=e=>{if(busy)e.preventDefault()};
 }
 editor.onclose=release;
 ui('kind').onchange=()=>{
  const k=ui('kind').value;
  if(!current&&!ui('filter').value){
   const suggestion=rows.find(p=>p.kind===k&&!p.archived);
   if(suggestion)ui('category').value=suggestion.category;
  }
  extras.classList.toggle('with-alcohol',k==='cocktail');
  ui('extra-note').textContent=k==='snack'?'Müşteri sepette Düzenle ile seçebilir.':k==='cocktail'?'Alkol içeren seçenekleri yalnız alkollü tarif için işaretleyin.':'Müşteri üründe veya sepette seçim yapabilir.';
  ui('milk-row').hidden=!!current||k!=='drink';
  ui('price-label').firstElementChild.textContent=k==='drink'?'Küçük boy fiyatı (₺)':'Fiyat (₺)';
  ui('note').textContent=k==='drink'?'Orta boy +50 ₺, büyük boy +100 ₺.':k==='cocktail'?'Alkolsüz seçeneğinde genel kokteyl fiyatı geçerli.':'Mutfak sipariş saatleri geçerli.';
 };
 function edit(p){
  ui('form').reset();extras.replaceChildren();ui('extra-add').disabled=false;(p?.extras||[]).forEach(addExtra);
  current=p;photo=p?.photo||null;release();
  ui('title').textContent=p?'Ürünü düzenle':'Yeni ürün';
  ui('category').innerHTML=options();ui('category').value=p?.category||ui('filter').value||names[0];
  ui('kind').disabled=!!p;ui('kind').value=p?.kind||'drink';ui('kind').onchange();
  ui('name').value=p?.name||'';ui('price').value=p?.price||'';ui('desc').value=description(p);
  ui('available').checked=p?.available??false;ui('preview').src=p?picture(p):'img/logo-k.webp';
  editor.querySelector('.cat-error').textContent='';editor.showModal();ui('name').focus();
 }
 ui('add').onclick=()=>edit(null);
 ui('manage').onclick=()=>{
  ui('original').innerHTML='<option value="">Yeni kategori oluştur</option>'+options();
  ui('new').value='';groups.querySelector('.cat-error').textContent='';groups.showModal();
 };
 ui('original').onchange=()=>ui('new').value=ui('original').value;
 ui('clear').onclick=()=>{release();ui('file').value='';photo=null;ui('preview').src=(current&&fallback(current))||'img/logo-k.webp';editor.querySelector('.cat-error').textContent=''};
 function valid(file){return file.size>0&&file.size<=8388608&&['image/jpeg','image/png','image/webp'].includes(file.type)}
 ui('file').onchange=()=>{
  const file=ui('file').files[0];release();
  editor.querySelector('.cat-error').textContent=file&&!valid(file)?'En fazla 8 MB JPG, PNG veya WebP seçin.':'';
  ui('preview').src=file&&valid(file)?(localURL=URL.createObjectURL(file)):BB.photoURL(photo)||(current&&fallback(current))||'img/logo-k.webp';
 };
 async function upload(file,token){
  if(!site)throw Error('FORBIDDEN');
  if(!valid(file))throw Error('BAD_FILE');
  const img=await createImageBitmap(file).catch(()=>{throw Error('BAD_FILE')});
  const canvas=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(img.width,img.height));
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
  const blob=await new Promise(done=>canvas.toBlob(done,'image/webp',.84));
  if(!blob||blob.type!=='image/webp'||blob.size>1048576)throw Error('BAD_FILE');
  const key=site+'/'+crypto.randomUUID()+'.webp',auth=await ensureSession();
  if(epoch()!==token)throw Error('FORBIDDEN');
  const r=await fetch(BB_CONFIG.url+'/storage/v1/object/bb-menu/'+key,{method:'POST',headers:{apikey:BB_CONFIG.key,Authorization:'Bearer '+auth,'Content-Type':'image/webp'},body:blob,signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error('INVALID_PHOTO');
  return key;
 }
 function addExtra(x=['',0]){
  if(extras.children.length>=12)return;
  const row=document.createElement('div');row.className='opt-row';
  row.innerHTML='<label>Seçenek adı<input maxlength="48" required placeholder="Örn. Vanilya"></label><label>Ek ücret (₺)<input type="number" required min="0" max="99999" step="1" inputmode="numeric"></label><button type="button" aria-label="Seçeneği kaldır">×</button><label class="opt-alcohol"><input type="checkbox"> Yalnız alkollü tarifte</label>';
  const [name,price,flag]=row.querySelectorAll('input');
  name.value=x[0];price.value=x[1];flag.checked=!!x[2];
  row.querySelector('button').onclick=()=>{row.remove();ui('extra-add').disabled=false};
  extras.append(row);ui('extra-add').disabled=extras.children.length>=12;
  return name;
 }
 ui('extra-add').onclick=()=>addExtra()?.focus();
 function readExtras(){
  return [...extras.children].map(row=>{
   const [name,price,flag]=row.querySelectorAll('input'),a=[name.value.trim(),price.valueAsNumber];
   if(ui('kind').value==='cocktail'&&flag.checked)a.push(1);
   return a;
  });
 }
 function preview(){
  const mode=ui('mode').value,v=ui('amount').valueAsNumber;
  const changes=[];let invalid=0,selected=0;
  for(const [i,row] of [...ui('preview-list').children].entries()){
   const p=batch[i],base=p.price;
   const next=Math.round(({up:base+base*v/100,down:base-base*v/100,add:base+v,sub:base-v,set:v})[mode]);
   const valid=ui('amount').validity.valid&&next>=1&&next<=100000;
   const mark=row.querySelector('strong');mark.textContent=valid?next.toLocaleString('tr-TR')+' ₺':v>0?'Geçersiz':'—';
   mark.classList.toggle('cat-error',!valid&&v>0);
   if(!row.querySelector('input').checked)continue;
   selected++;
   if(!valid)invalid++;
   else if(next!==base)changes.push({id:p.id,revision:p.revision,price:next});
  }
  ui('all').indeterminate=selected>0&&selected<batch.length;
  ui('all').checked=selected===batch.length;
  ui('summary').textContent=selected+' ürün seçili · '+(invalid&&v>0?invalid+' geçersiz fiyat':changes.length+' fiyat değişecek');
  ui('apply').disabled=busy||invalid>0||!changes.length||changes.length>500;
  return changes;
 }
 ui('bulk-open').onclick=()=>{
  if(busy||!shown.length||ui('view').value==='archive')return;
  batch=shown.slice();ui('bulk-form').reset();bulk.querySelector('.cat-error').textContent='';
  ui('preview-list').innerHTML=batch.map(p=>'<label><input type="checkbox" checked><span>'+E(p.name)+'<small>'+E(p.category)+'</small></span><span>'+p.price.toLocaleString('tr-TR')+' ₺ →</span><strong></strong></label>').join('');
  preview();bulk.showModal();ui('amount').focus();
 };
 ui('bulk-form').oninput=e=>{
  if(e.target===ui('all'))for(const c of ui('preview-list').querySelectorAll('input'))c.checked=e.target.checked;
  preview();
 };
 ui('bulk-form').onsubmit=e=>{
  e.preventDefault();const changes=preview();
  if(ui('apply').disabled||!confirm(changes.length+' ürünün baz fiyatı önizlemedeki gibi güncellensin mi?'))return;
  save('bulk_prices',{changes},bulk);
 };

 const messages={BAD_EXTRAS:'Ekstra adlarını ve ücretlerini kontrol edin. Aynı adı iki kez kullanmayın.',BAD_PRICES:'Fiyatları kontrol edin. En fazla 500 ürün seçebilirsiniz.',INVALID_PRODUCT:'Ürün türü, açıklama ve fiyatı kontrol edin.',BAD_NAME:'Geçerli bir ad girin. < ve > işaretlerini kullanmayın.',BAD_CATEGORY:'Kategori değişmiş. Listeyi yenileyin.',INVALID_PHOTO:'Fotoğraf yüklenemedi. Bağlantıyı ve dosyayı kontrol edin.',BAD_FILE:'Geçerli bir JPG, PNG veya WebP seçin (en fazla 8 MB).',ALREADY_EXISTS:'Bu ad zaten kullanılıyor.',STALE_PRODUCT:'Kayıt başka bir cihazda değişti. Listeyi yenileyip tekrar deneyin.',LAST_DRINK:'Vitrin için en az bir alkolsüz içecek menüde kalmalı.',FORBIDDEN:'Yönetici oturumu gerekli.'};
 async function save(op,data,d,file){
  if(busy)return;
  const token=epoch(),err=d?.querySelector('.cat-error'),btns=[...(d||list).querySelectorAll('button')];
  busy=true;btns.forEach(b=>b.disabled=true);if(err)err.textContent='Kaydediliyor…';
  let saved=false;
  try{
   if(file)data.photo=await upload(file,token);
   if(token!==epoch())return;
   await rpc('bb_admin_catalog',{op,data});saved=true;
   if(token!==epoch())return;
   d?.close();
   if(op==='save'&&!data.id||op==='restore'){$('search').value='';ui('filter').value='';ui('view').value='active'}
   await refresh();
   if(token===epoch())notice(({bulk_prices:data.changes?.length+' ürünün fiyatı güncellendi.',archive:'Ürün arşivlendi.',restore:'Ürün geri alındı. Satışa açmak için Satışta seçeneğini işaretleyip kaydedin.',category:'Kategori kaydedildi.',save:'Ürün kaydedildi.'})[op]);
  }catch(e){
   if(token!==epoch())return;
   const msg=saved?'Kaydedildi. Listeyi yenileyin.':messages[e.message]||'İşlem doğrulanamadı. Tekrar denemeden önce listeyi yenileyin.';
   if(err&&d.open)err.textContent=msg;else notice(msg,true);
  }finally{busy=false;btns.forEach(b=>b.disabled=false);if(bulk.open)preview();if(editor.open)ui('extra-add').disabled=extras.children.length>=12}
 }
 ui('group-form').onsubmit=e=>{e.preventDefault();save('category',{category:ui('original').value||null,name:ui('new').value.trim()},groups)};
 ui('form').onsubmit=e=>{
  e.preventDefault();
  const choices=readExtras();
  if(choices.some(([name])=>!name||/[<>,]/.test(name))||new Set(choices.map(([name])=>name.toLocaleLowerCase('tr'))).size!==choices.length){
   editor.querySelector('.cat-error').textContent='Benzersiz bir ad girin. Virgül, < ve > kullanmayın.';return;
  }
  save('save',{extras:choices,id:current?.id,revision:current?.revision,name:ui('name').value.trim(),category:ui('category').value,kind:ui('kind').value,price:+ui('price').value,available:ui('available').checked,milkless:!ui('milk').checked,photo,description:ui('desc').value.trim()},editor,ui('file').files[0]);
 };
 list.onclick=e=>{
  const b=e.target.closest('[data-act]');if(!b||busy)return;
  const r=b.closest('[data-product]'),p=rows.find(x=>x.id===r.dataset.product),op=b.dataset.act;
  if(op==='edit')return edit(p);
  if(op==='save'){
   const price=r.querySelector('[type=number]');if(!price.reportValidity())return;
   return save(op,{...p,price:+price.value,available:r.querySelector('[type=checkbox]').checked});
  }
  if(op==='archive'&&!confirm(p.name+' menüden kaldırılıp arşivlensin mi? Geçmiş siparişler korunur.'))return;
  save(op,{id:p.id,revision:p.revision});
 };
 return {load,reset,upload};
};
