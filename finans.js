(()=>{
'use strict';
// Small uncompressed OOXML workbook. Only inline text and numeric cells, no formulas or remote assets.
function workbook(sheets){
 const enc=new TextEncoder(),parts=[],index=[];
 let offset=0;
 const block=(length,fields)=>{
  const bytes=new Uint8Array(length),view=new DataView(bytes.buffer);
  for(const [at,value,size] of fields)size===2?view.setUint16(at,value,true):view.setUint32(at,value,true);
  return bytes;
 };
 function file(name,xml){
  const path=enc.encode(name),body=enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml);
  let crc=-1;
  for(const b of body){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const size=body.length;
  const local=block(30,[[0,0x04034b50],[4,20,2],[12,33,2],[14,~crc],[18,size],[22,size],[26,path.length,2]]);
  index.push(block(46,[[0,0x02014b50],[4,20,2],[6,20,2],[14,33,2],[16,~crc],[20,size],[24,size],[28,path.length,2],[42,offset]]),path);
  parts.push(local,path,body);offset+=30+size+path.length;
 }
 const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const types='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const relationships=rows=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rows.map(([type,to],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+to+'"/>').join('')+'</Relationships>';
 const xml=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const names=sheets.map((s,i)=>'worksheets/sheet'+(i+1)+'.xml');
 file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+[['workbook.xml','sheet.main'],['styles.xml','styles'],...names.map(n=>[n,'worksheet'])].map(([path,t])=>'<Override PartName="/xl/'+path+'" ContentType="'+types+t+'+xml"/>').join('')+'</Types>');
 file('_rels/.rels',relationships([['officeDocument','xl/workbook.xml']]));
 file('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
 file('xl/_rels/workbook.xml.rels',relationships([...names.map(n=>['worksheet',n]),['styles','styles.xml']]));
 file('xl/styles.xml','<styleSheet xmlns="'+main+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00 &quot;₺&quot;"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF18665B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
 sheets.forEach(({rows,widths,currency},i)=>{
  const cols=widths.map((w,k)=>'<col min="'+(k+1)+'" max="'+(k+1)+'" width="'+w+'" customWidth="1"/>').join('');
  const cells=rows.map((row,j)=>'<row r="'+(j+1)+'" ht="'+(j?20:26)+'" customHeight="1">'+row.map((v,k)=>{
   const cell=String.fromCharCode(65+k)+(j+1);
   return typeof v==='number'?'<c r="'+cell+'" s="'+(currency(j,k)?2:0)+'"><v>'+v+'</v></c>':'<c r="'+cell+'" t="inlineStr" s="'+(j?0:1)+'"><is><t>'+xml(v)+'</t></is></c>';
  }).join('')+'</row>').join('');
  file('xl/'+names[i],'<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+cells+'</sheetData></worksheet>');
 });
 const len=index.reduce((n,x)=>n+x.length,0);
 return new Blob([...parts,...index,block(22,[[0,0x06054b50],[8,index.length/2,2],[10,index.length/2,2],[12,len],[16,offset]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
window.setupFinance=({$,rpc,epoch,canView,getDay,plans,money,date,E})=>{
 const modal=$('fin'),year=$('fin-year'),month=$('fin-month'),demo=$('fin-demo'),reload=$('fin-reload'),save=$('fin-export'),note=$('fin-note'),out=$('fin-output');
 const names=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
 const categories={...plans,other:'Paket belirtilmedi'};
 const pad=n=>String(n).padStart(2,'0'),fmt=n=>money(n/100);
 const sum=(a,key)=>a.reduce((s,r)=>s+r[key],0);
 const yearOf=s=>Number(s.slice(0,4)),monthOf=s=>Number(s.slice(5,7));
 let data=null,monthly=false,sample=false,seq=0,report=null,points=[];
 function generate(y,d,history=true){
  const end=yearOf(d)===y?d:y+'-12-31';
  const months=[],cash=[],years=[],scale=Math.max(0.2,1-(yearOf(d)-y)*0.14);
  for(let n=1;n<=monthOf(end);n++){
   const prefix=y+'-'+pad(n)+'-',last=n===monthOf(end)?Number(end.slice(-2)):new Date(Date.UTC(y,n,0)).getUTCDate();
   months.push({n,cutoff:prefix+pad(last),active:8+n,expected:Math.round((480000+n*62000)*scale),lost:n%4===0?1:0,lost_ytd:Math.floor(n/4)});
   Object.keys(categories).forEach((plan,i)=>{
    const qty=i===3?(n%2):[2+Math.floor(n/3),3+Math.floor(n/4),1+n%2][i];
    for(let k=0;k<qty;k++)cash.push({paid:prefix+pad(1+(n+7*k+i*5)%last),plan,qty:1,cents:Math.round([35000,65000,89000,12550][i]*scale)});
   });
  }
  if(history)for(let i=Math.max(2000,y-4);i<=y;i++)years.push({yr:i,cents:sum(i===y?cash:generate(i,d,false).cash,'cents')});
  return {year:y,today:d,end,months,years,cash};
 }
 function reset(){
  ++seq;data=report=null;points=[];sample=monthly=false;
  if(modal.open)modal.close();
  out.hidden=true;save.disabled=true;note.textContent='';
  for(const key of ['kpi','chart','point','table','plans','history'])$('fin-'+key).replaceChildren();
  $('fin-more').open=$('fin-method').open=false;
  year.replaceChildren();month.replaceChildren();
 }
 function validate(r,y){
  const safe=n=>Number.isSafeInteger(n)&&n>=0;
  if(r?.year!==y||!r.today||yearOf(r.end)!==y||!Array.isArray(r.months)||r.months.length!==monthOf(r.end)||!r.months.length||
   !r.months.every((x,k)=>x.n===k+1&&[x.active,x.lost,x.lost_ytd,x.expected].every(safe))||
   !Array.isArray(r.cash)||!r.cash.every(x=>Object.hasOwn(categories,x.plan)&&safe(x.cents)&&safe(x.qty)&&yearOf(x.paid)===y&&x.paid<=r.end)||
   !Array.isArray(r.years)||!r.years.every(x=>safe(x.yr)&&safe(x.cents))||r.years.at(-1)?.yr!==y||
   r.years.at(-1).cents!==sum(r.cash,'cents')||!safe(sum(r.months,'expected')))throw Error('DATA');
 }
 function tools(){
  $('fin-annual').setAttribute('aria-pressed',String(!monthly));$('fin-monthly').setAttribute('aria-pressed',String(monthly));
  month.hidden=!monthly;demo.textContent=sample?'Gerçek verilere dön':'Örnekleri gör';
  reload.hidden=sample;save.textContent=sample?'Örnek Excel ↓':'Excel indir ↓';
 }
 async function load(){
  if(!canView()||!modal.open)return;
  const my=++seq,ep=epoch(),y=Number(year.value),old=Number(month.value);
  report=data=null;points=[];save.disabled=true;out.hidden=true;month.disabled=true;tools();
  note.className='';note.textContent='Rapor hazırlanıyor…';
  try{
   const r=sample?generate(y,getDay()):await rpc('bb_platform_finance',{p_year:y});
   if(my!==seq||ep!==epoch()||!modal.open||!canView())return;
   validate(r,y);data=r;
   month.innerHTML=r.months.map(x=>'<option value="'+x.n+'">'+names[x.n-1]+'</option>').join('');
   month.value=String(old&&old<=r.months.length?old:r.months.length);month.disabled=false;
   render();
  }catch(e){
   if(my!==seq||ep!==epoch()||!modal.open)return;
   data=report=null;out.hidden=true;note.className='failed';save.disabled=true;
   note.textContent=e.message==='FORBIDDEN'?'Bu rapor için yetkin yok.':'Rapor doğrulanamadı. Bağlantını kontrol edip yenile.';
  }
 }
 function point(index){
  const p=points[index];if(!p)return;
  $('fin-point').textContent=p.label+' · Tahsilat '+fmt(p.cents)+' · '+p.qty+' işlem'+(monthly?'':' · Beklenen '+fmt(p.expected));
  for(const b of $('fin-chart').children)b.setAttribute('aria-pressed',String(+b.dataset.index===index));
 }
 function graph(){
  const chart=$('fin-chart'),max=Math.max(1,...points.map(p=>Math.max(p.cents,p.expected||0)));
  const bar=n=>'<i style="height:'+(n?Math.max(1,n/max*100):0)+'%"></i>';
  chart.classList.toggle('daily',monthly);
  chart.innerHTML=points.map((p,i)=>{
   const desc=p.label+' · '+fmt(p.cents)+(monthly?'':' / '+fmt(p.expected));
   const tick=monthly?(i===points.length-1||(i%5===0&&i<points.length-3)?i+1:''):names[i].slice(0,3);
   return '<button type="button" title="'+E(desc)+'" aria-label="'+E(desc)+'" data-index="'+i+'">'+bar(p.cents)+(monthly?'':bar(p.expected))+'<span>'+tick+'</span></button>';
  }).join('');
  point(Math.max(0,points.findLastIndex(p=>p.cents>0||p.expected>0)));
 }
 function breakdown(root,rows,base){
  $(root).innerHTML=rows.map(([key,value,extra])=>'<div class="fin-row"><span>'+E(key)+'</span><b>'+fmt(value)+(extra?' · '+extra:'')+'</b></div><div class="fin-track"><div style="width:'+(base?value/base*100:0)+'%"></div></div>').join('');
 }
 function render(){
  tools();if(!data)return;
  const y=data.year,m=monthly?Number(month.value):0,snap=m?data.months[m-1]:data.months.at(-1);
  const label=(m?names[m-1]+' ':'')+y;
  const cash=data.cash.filter(x=>!m||monthOf(x.paid)===m),actual=sum(cash,'cents'),qty=sum(cash,'qty');
  const expected=m?snap.expected:sum(data.months,'expected'),lost=m?snap.lost:snap.lost_ytd;
  const cutoff=date(snap.cutoff);
  const kpi=[['Tahsil edilen',fmt(actual),qty+' ödeme'],['Beklenen',fmt(expected),m?'Aylık ücret toplamı':'Aylık tutarların toplamı'],['Aktif müşteri',snap.active,cutoff+' itibarıyla'],['Kaybedilen',lost,'Süresi dolan müşteri']];
  $('fin-kpi').innerHTML=kpi.map(([k,v,t])=>'<div><small>'+k+'</small><b>'+v+'</b><span>'+t+'</span></div>').join('');
  const details=Object.entries(categories).map(([key,name])=>{const list=cash.filter(x=>x.plan===key);return [name,sum(list,'cents'),sum(list,'qty')]});
  const pct=n=>actual?(100*n/actual).toLocaleString('tr-TR',{maximumFractionDigits:1}):'0';
  breakdown('fin-plans',details.map(([name,c])=>[name,c,'%'+pct(c)]),actual);
  breakdown('fin-history',data.years.map(x=>[x.yr+(x.yr===yearOf(data.today)?' · bugüne kadar':''),x.cents]),Math.max(...data.years.map(x=>x.cents)));
  $('fin-est-key').hidden=monthly;
  $('fin-plot-title').textContent=label+(m?' · Günlük tahsilat':' · Aylık karşılaştırma');
  if(m){
   points=Array.from({length:Number(snap.cutoff.slice(-2))},(_,i)=>{
    const day=y+'-'+pad(m)+'-'+pad(i+1),rows=cash.filter(x=>x.paid===day);
    return {label:date(day),cents:sum(rows,'cents'),qty:sum(rows,'qty')};
   });
  }else points=data.months.map(x=>{
   const rows=cash.filter(r=>monthOf(r.paid)===x.n);
   return {...x,label:names[x.n-1],cents:sum(rows,'cents'),qty:sum(rows,'qty')};
  });
  graph();
  const headers=['Dönem','Tahsilat','İşlem',...(m?[]:['Beklenen','Aktif','Kayıp'])];
  const rows=points.map(x=>[x.label,x.cents/100,x.qty,...(m?[]:[x.expected/100,x.active,x.lost])]);
  $('fin-table').innerHTML='<table><thead><tr>'+headers.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,k)=>'<td>'+((k===1||k===3)?money(x):E(x))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  report={label,y,m,cutoff,actual,qty,expected,lost,active:snap.active,details,headers,rows};
  note.className=sample?'example':'';
  note.textContent=sample?'ÖRNEK VERİ · Tutarlar ve müşteri sayıları kurgusaldır.':label+' · '+cutoff+' itibarıyla. '+(!qty?'Bu dönemde geçerli tahsilat yok. ':'')+'Beklenen tutar tahmindir. İptaller hariçtir.';
  out.hidden=false;save.disabled=false;
 }
 function download(){
  if(!canView()||!data||!report||!modal.open)return;
  const r=report,tag=sample?'ÖRNEK VERİ':'Masavya',label=tag+' · '+r.label;
  const sheets=[
   {name:'Özet',widths:[32,94],currency:(j,k)=>k===1&&(j===2||j===3),rows:[
    [label,'Abonelik finans raporu'],['Dönem sonu',r.cutoff],['Tahsil edilen',r.actual/100],['Beklenen',r.expected/100],
    ['İşlem adedi',r.qty],['Aktif ücretli müşteri',r.active],['Kaybedilen müşteri',r.lost],
    ['Tahsilat','Ödeme tarihine göre geçerli tahsilatlar. İptaller hariçtir.'],
    ['Beklenen','Ay sonlarında aktif ücretlerin toplamı. İçinde bulunulan ay için bugün esas alınır.'],
    ['Kayıp',r.m?'Önceki ay sonunda ücretli olup dönem sonunda süresi dolan işletmeler.':'Önceki aralık veya yıl içinde ay sonunda ücretli olup dönem sonunda süresi dolan işletmeler.'],
    ['Kapsam','Ana işletme, askıdaki hesaplar ve denemeler müşteri sayılarına dahil edilmez.']]},
   {name:'Dönemler',widths:[24,22,15,22,15,15].slice(0,r.headers.length),currency:(j,k)=>k===1||k===3,rows:[r.headers,...r.rows]},
   {name:'Paketler',widths:[30,24,18,16],currency:(j,k)=>k===1,rows:[['Paket','Tahsilat','İşlem','Pay (%)'],...r.details.map(([p,c,q])=>[p,c/100,q,r.actual?Number((100*c/r.actual).toFixed(2)):0])]},
   {name:'Yıllar',widths:[30,24],currency:(j,k)=>k===1,rows:[['Yıl','Tahsilat'],...data.years.map(x=>[x.yr+(x.yr===yearOf(data.today)?' · '+date(data.today):''),x.cents/100])]}
  ];
  try{
   const url=URL.createObjectURL(workbook(sheets)),a=document.createElement('a');
   a.href=url;a.download='Masavya-'+(sample?'ORNEK-':'')+'Finans-'+r.y+(r.m?'-'+pad(r.m):'')+'.xlsx';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch{note.textContent='Excel raporu oluşturulamadı. Tekrar deneyin.'}
 }
 $('fin-open').onclick=()=>{
  if(!canView()||modal.open)return;
  reset();const y=yearOf(getDay());
  year.innerHTML=Array.from({length:y-1999},(_,i)=>'<option>'+ (y-i)+'</option>').join('');
  modal.showModal();modal.scrollTop=0;load();
 };
 $('fin-close').onclick=()=>modal.close();
 modal.onclose=()=>{if(!modal.open)reset()};
 $('fin-year').onchange=reload.onclick=load;
 month.onchange=render;
 $('fin-annual').onclick=()=>{monthly=false;render()};
 $('fin-monthly').onclick=()=>{monthly=true;render()};
 demo.onclick=()=>{sample=!sample;load()};
 save.onclick=download;
 const highlight=e=>{const b=e.target.closest('[data-index]');if(b)point(+b.dataset.index)};
 $('fin-chart').onclick=$('fin-chart').onfocusin=$('fin-chart').onmouseover=highlight;
 return {reset};
};
})();
