'use strict';
window.BBRecovery=({rpc,refresh,epoch})=>{
 const $=id=>document.getElementById('bk-'+id);
 const el=(tag,t)=>{const n=document.createElement(tag);n.textContent=t;return n};
 const reasons={manual:'Elle oluşturuldu',initial:'İlk yedek',before_restore:'Geri yükleme öncesi'};
 const date=v=>new Date(v).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'medium'});
 const size=v=>v<1048576?(v/1024).toFixed(1)+' KB':(v/1048576).toFixed(1)+' MB';
 const root=document.getElementById('recovery');
 let busy=false,points=[],pending=null;
 const msg=(s,err=false)=>{$('msg').classList.toggle('error',err);$('msg').textContent=s};
 function controls(){
  root.querySelectorAll('button,select').forEach(n=>n.disabled=busy||(!points.length&&n!==$('create')));
  $('apply').disabled=busy||!pending;
 }
 function clear(){
  busy=false;pending=null;points=[];if($('confirm').open)$('confirm').close();
  for(const k of ['date','size','counts','changes','list','pick','when','msg'])$(k).replaceChildren();
  $('date').textContent='—'; controls()
 }
 const errors={BACKUP_STALE:'Önizlemeden sonra ayarlar değişti. Tekrar inceleyin.',BACKUP_MISSING:'Yedek bulunamadı. Listeyi yenileyin.',BACKUP_LIMIT:'12 MB sınırı aşıldı. Tam arşiv için teknik destek gerekiyor.',BACKUP_INCOMPATIBLE:'Ürün listesi yedekle uyuşmuyor.',BACKUP_UNCHANGED:'Değişiklik yok.',FORBIDDEN:'Yönetici yetkisi gerekiyor.',EMPTY:'Bu yedekte seçilen içerik için kayıt yok.'};
 async function run(action,id=null,expected=null,done){
  if(busy)return;
  const generation=epoch();busy=true;controls();msg('İşlem sürüyor…');
  try{
   const data=await rpc('bb_admin_recovery',{p_action:action,p_id:id,p_expected:expected});
   if(generation!==epoch())return;
   if(!data)throw Error();
   msg('');await done(data,generation)
  }catch(e){
   if(generation===epoch())msg(errors[e.message]||(action==='restore'||action==='create'?'İşlem sonucu doğrulanamadı. Tekrar denemeden önce paneli yenileyin.':'İşlem tamamlanamadı. Bağlantıyı kontrol edip yenileyin.'),true)
  }finally{if(generation===epoch()){busy=false;controls()}}
 }
 function render(data){
  points=data.points;
  $('list').replaceChildren();$('pick').replaceChildren();$('counts').replaceChildren();
  const last=points[0];
  $('date').textContent=last?date(last.at):'Henüz yedek yok';
  $('size').textContent=last?reasons[last.reason]+' · '+size(last.bytes)+' · '+Object.keys(last.counts).length+' tablo':'İlk yedeği oluşturun.';
  if(!last)return;
  for(const [k,title] of [['bb_products','Ürün'],['bb_orders','Sipariş'],['payments','Ödeme']]){
   const s=el('span',title);s.prepend(el('b',last.counts[k]));$('counts').append(s)
  }
  for(const p of points){
   $('pick').add(new Option(date(p.at)+' · '+reasons[p.reason],p.id));
   const row=el('div',''),meta=el('div',''),actions=el('div','');
   row.className='bk-row';actions.className='bk-actions';
   meta.append(el('strong',date(p.at)),el('small',reasons[p.reason]+' · '+size(p.bytes)));
   for(const [label,fn] of [['JSON indir',()=>{if(confirm('Arşiv, personel ve sipariş bilgileri içerebilir. Şifresiz dosyayı güvenli bir cihaza indirmek istiyor musunuz?'))download(p.id,'json')}],['Geri yükle…',()=>preview(p)]]){
    const b=el('button',label);b.onclick=fn;actions.append(b)
   }
   row.append(meta,actions);$('list').append(row)
  }
 }
 const load=()=>run('list',null,null,render);
 $('create').onclick=()=>run('create',null,null,d=>{render(d);msg('Yedek sunucuya kaydedildi.')});
 const settingNames={opening:'Açılış',closing:'Kapanış',bar_cutoff:'Bar son sipariş',kitchen_cutoff:'Mutfak son sipariş',happy_start:'Happy Hour başlangıç',happy_end:'Happy Hour bitiş',happy_rate:'İndirim (%)',virgin_price:'Alkolsüz kokteyl (₺)'};
 function preview(point){
  run('preview',point.id,null,({current,target})=>{
   const changes=$('changes');changes.replaceChildren();
   function diff(title,a,b){
    if(a===b)return;
    const row=el('div','');row.className='bk-row';row.append(el('strong',title),el('span',a+' → '+b));changes.append(row)
   }
   const byId=new Map(current.products.map(p=>[p.id,p]));
   const availability=x=>x?'Satışta':'Kapalı';
   for(const p of target.products){
    const now=byId.get(p.id);
    diff(now.name,now.price+' ₺',p.price+' ₺');
    diff(now.name,availability(now.available),availability(p.available))
   }
   for(const [k,label] of Object.entries(settingNames))diff(label,current.settings[k],target.settings[k]);
   if(!changes.childElementCount){msg('Bu yedekte fiyat, satış durumu veya ayar farkı yok.');return}
   pending={id:point.id,current};$('when').textContent=date(point.at)+' · '+changes.childElementCount+' değişiklik';
   $('confirm').showModal()
  })
 }
 $('cancel').onclick=()=>$('confirm').close();
 $('confirm').onclose=()=>{pending=null;$('changes').replaceChildren();controls()};
 $('apply').onclick=()=>{
  if(!pending||busy)return;
  const {id,current}=pending;$('confirm').close();
  run('restore',id,current,async(d,g)=>{
   if(!d.saved)throw Error();
   try{await refresh();if(g!==epoch())return;
    const data=await rpc('bb_admin_recovery',{p_action:'list'});
    if(g===epoch()){render(data);msg('Geri yükleme tamamlandı. Önceki durum yedeklendi.')}
   }catch{if(g===epoch())msg('Geri yükleme tamamlandı. Güncel verileri görmek için paneli yenileyin.',true)}
  })
 };
 const exports={
  bb_products:[['name','Ürün'],['category','Kategori'],['price','Fiyat (TL)'],['available','Satışta'],['id','Kod']],
  inventory_materials:[['name','Malzeme'],['category','Kategori'],['unit','Birim'],['qty','Miktar'],['low_qty','Kritik seviye'],['unit_cost','Birim maliyet (TL)']],
  bb_orders:[['created_at','Tarih (İstanbul)'],['table_no','Masa'],['status','Durum'],['total','Toplam (TL)'],['id','Sipariş kodu']],
  payments:[['recorded_at','Tarih (İstanbul)'],['method','Yöntem'],['amount','Tutar (TL)'],['bill_id','Adisyon kodu']]
 };
 function download(id,fmt){
  const kind=$('kind').value;
  run('download',id,null,d=>{
   if(d.id!==id||d.format!=='BB-2.3')throw Error();
   let blob;
   if(fmt==='json')blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'});
   else{
    const cols=exports[kind],items=d.tables[kind];if(!items.length)throw Error('EMPTY');
    const value=(k,x)=>k.endsWith('_at')?date(x):typeof x==='boolean'?x?'Evet':'Hayır':x??'';
    const rows=[cols.map(c=>c[1]),...items.map(r=>cols.map(([k])=>value(k,r[k])))];
    const cell=x=>typeof x==='number'?String(x).replace('.',','):'"'+(/^[\s\u0000-\u001f]*[=+@-]/.test(x)?"'":"")+String(x).replaceAll('"','""')+'"';
    blob=fmt==='csv'?new Blob(['\ufeff',rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}):workbook(rows)
   }
   const a=el('a','');a.href=URL.createObjectURL(blob);a.download='basris-'+(fmt==='json'?'arsiv':kind)+'-'+d.at.slice(0,10)+'-'+id.slice(0,8)+'.'+fmt;
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);msg('Dosya hazırlandı. İndirilenleri kontrol edin.')
  })
 }
 for(const fmt of ['csv','xlsx'])$(fmt).onclick=()=>download($('pick').value,fmt);
 clear();return {clear,load};

 // Minimal OOXML with inline strings, no formula evaluation and no external services.
 function workbook(rows){
  const ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',ss=ns+'spreadsheetml/2006/main';
  const esc=v=>String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const sheet=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map(v=>typeof v==='number'?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>').join('')+'</row>').join('');
  const relationship=(type,path)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>';
  const files={
   '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
   '_rels/.rels':relationship('officeDocument','xl/workbook.xml'),
   'xl/workbook.xml':'<workbook xmlns="'+ss+'" xmlns:r="'+rel+'"><sheets><sheet name="Veriler" sheetId="1" r:id="rId1"/></sheets></workbook>',
   'xl/_rels/workbook.xml.rels':relationship('worksheet','worksheets/sheet1.xml'),
   'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ss+'"><cols><col min="1" max="5" width="28" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData></worksheet>'
  };
  const enc=new TextEncoder(),u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)],parts=[],central=[];
  let offset=0;
  for(const [path,xml] of Object.entries(files)){
   const name=enc.encode(path),data=enc.encode(xml);let crc=-1;
   for(const byte of data){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
   const core=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0];
   const header=Uint8Array.from([80,75,3,4,...core,...name]);parts.push(header,data);
   central.push(80,75,1,2,20,0,...core,...Array(10).fill(0),...u32(offset),...name);offset+=header.length+data.length
  }
  const count=Object.keys(files).length;
  parts.push(Uint8Array.from([...central,80,75,5,6,0,0,0,0,...u16(count),...u16(count),...u32(central.length),...u32(offset),0,0]));
  return new Blob(parts,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
 }
};
