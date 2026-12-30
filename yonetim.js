(()=>{
'use strict';
const $=id=>document.getElementById(id),B=BB,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=n=>Number(n||0).toLocaleString('tr-TR',{maximumFractionDigits:0})+' ₺',num=n=>Number(n||0).toLocaleString('tr-TR'),labels={new:'Yeni',preparing:'Hazırlanıyor',ready:'Hazır',served:'Servis edildi',cancelled:'İptal'},next={new:'preparing',preparing:'ready',ready:'served'},tabNames={venues:'İşletmeler',overview:'Genel bakış',orders:'Siparişler',prep:'Bar ve mutfak',requests:'Masa çağrıları',tables:'Masalar & adisyon',products:'Menü & fiyatlar',inventory:'Stok & maliyet',history:'Sipariş geçmişi',reports:'Satış raporları',analytics:'Akıllı satış analizi',campaigns:'Kampanyalar & öneriler',staff:'Personel & yetkiler',settings:'Ayarlar',recovery:'Yedekleme'};
const time=x=>new Date(x).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'});
function isoDay(x=new Date()){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(x).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}
function daysBefore(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-n);return x.toISOString().slice(0,10)}
function range(p){let d=isoDay();return {p_start:p==='day'?d:p==='month'?d.slice(0,7)+'-01':daysBefore(d,6),p_end:d}}
const fmtDay=x=>x.slice(8,10)+'.'+x.slice(5,7);
let session=null,epoch=0,tab='overview',poll=null,refreshing=null,refreshTokenPromise=null,settings=null,products=[],tables=[],orders=[],summary=null,report=null,period='week',orderFilter='',historyPage=0,historySize=25,historySeq=0,historyCount=0,reportSeq=0,reportRange=null,lastOrderSig='',lastTableSig='',seen=null,audio=null,soundEnabled=false,noticeTimer=0,qrTable=null,bills=null,selectedTable=null,billDetail=null,billDetailSeq=0,billDetailKey='',billListKey='',paymentContext=null,transferContext=null,billBusy=false,requests=[],seenRequests=null,lastRequestSig='',resolving=new Set(),stationTickets=[],stationMode='bar',stationOK=false,stationClock=0,stationSig='',stationBusy=new Set(),seenLate=null;
const badge=s=>'<span class="status-badge '+E(s)+'"><span class="mini-dot"></span>'+E(labels[s]||s)+'</span>';
const empty=s=>'<div class="empty">'+E(s)+'</div>';
const metric=(k,v,cl='',hint='')=>'<div class="metric '+cl+'"><span class="metric-label">'+E(k)+'</span><strong>'+E(v)+'</strong>'+(hint?'<small>'+E(hint)+'</small>':'')+'</div>';
function notice(s,error=false){clearTimeout(noticeTimer);const n=$('status');n.textContent=s;n.classList.toggle('error',error);n.hidden=!s;if(s&&!error)noticeTimer=setTimeout(()=>{n.hidden=true},5500)}
function connection(s,cl=''){const el=$('connection');el.className='connection '+cl;el.innerHTML='<i></i>'+E(s)}
function setSession(x){session={...x,expires_at:x.expires_at||Math.floor(Date.now()/1000)+(x.expires_in||3600)}}
async function ensureSession(){if(!session)throw Error('Oturum kapalı.');if(session.expires_at>Date.now()/1000+45)return session.access_token;if(refreshTokenPromise)return refreshTokenPromise;
 const my=epoch,rt=session.refresh_token;
 refreshTokenPromise=(async()=>{try{if(!rt)throw Error('Oturum süresi doldu.');const x=await B.request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:rt}});if(my!==epoch)throw Error('Oturum kapalı.');setSession(x);return session.access_token}catch(e){if(my===epoch){localLogout();$('login-msg').textContent='Oturum süresi doldu. Tekrar giriş yap.'}throw e}finally{if(my===epoch)refreshTokenPromise=null}})();return refreshTokenPromise
}
async function api(path,opts={}){const auth=await ensureSession();return B.rest(path,{...opts,auth})}
async function rpc(name,body){const auth=await ensureSession();return B.rpc(name,body,auth)}
async function update(path,body){const rows=await api(path,{method:'PATCH',body,prefer:'return=representation'});if(!Array.isArray(rows)||rows.length!==1)throw Error('Kayıt değişmedi; yenileyip tekrar deneyin.');return rows[0]}
function friendly(e){if(e instanceof TypeError&&!/fetch|network|load failed/i.test(e.message)){BB.bildir?.('js',e.message);return 'Bilgi eksik geldi. Paneli yenileyip tekrar deneyin.'}return ({PLAN_REQUIRED:'Paketin bu özelliği kapsamıyor. Paneli yenileyin.',INVALID_STATUS_TRANSITION:'Sipariş başka bir cihazda değişmiş. Listeyi yenileyin.',FORBIDDEN:'Bu işlem için yetkiniz yok.',INVALID_RANGE:'Rapor tarih aralığı geçersiz.',INVALID_FILTER:'Filtreleri kontrol edin.',BILL_PENDING:'Ödeme kaydından önce siparişler servis edilmeli veya iptal edilmeli.',BILL_OPEN:'Açık adisyon kapanmadan masa boş yapılamaz.',BILL_CHANGED:'Adisyon başka bir işlemle değişti. Yenileyip tekrar deneyin.',BILL_CLOSED:'Adisyon zaten kapatılmış.',INVALID_PAYMENT:'Ödeme tutarı veya yöntemi geçersiz.',INVALID_TARGET:'Hedef masa boş ve aktif olmalı.',BILL_NOT_FOUND:'Adisyon bulunamadı.',STATION_CHANGED:'Hazırlık fişi başka bir cihazda değişti. Listeyi yenileyin.',STATION_WAITING:'Siparişin diğer bölümü henüz hazır değil.',INVALID_STATION_STEP:'Geçersiz hazırlık adımı.'})[e.message]||e.message||'Bağlantıyı kontrol edin.'}
function fail(e){if(session)notice('İşlem tamamlanamadı: '+friendly(e),true)}
const recovery=window.BBRecovery?.({rpc,refresh:refreshSettingsProducts,epoch:()=>epoch});
// v2.32 · Only aggregate diagnostics stay in memory for the current login.
const clearSafety=(()=>{
 let errors=0,last='',seq=0,busy=false;
 const request=B.request,box=$('safe-box'),body=$('safe-body'),form=$('safe-form'),msg=$('safe-msg');
 if(!box||!form||!$('safe-open'))return ()=>{};
 const record=label=>{if(session){errors++;last=label+' · '+time(Date.now())}};
 B.request=async(path,options)=>{
  const ep=epoch;
  try{return await request(path,options)}
  catch(e){if(ep===epoch&&options?.auth&&path.startsWith('/rest/'))record('Veri isteği');throw e}
 };
 window.addEventListener('error',()=>record('Panel'));
 window.addEventListener('unhandledrejection',()=>record('İşlem'));
 window.addEventListener('offline',()=>record('Bağlantı'));
 const labels={admins:'Yönetici',staff_members:'Personel',venues:'İşletme',restore_points:'Yedek',bb_settings:'Ayarlar',subscriptions:'Abonelik'};
 const verbs={INSERT:'Eklendi',UPDATE:'Güncellendi',DELETE:'Silindi',initial:'İlk kopya',manual:'Elle oluşturuldu',restore:'Geri yükleme öncesi kopya',enabled:'Açıldı',disabled:'Kapatıldı',role:'Yetki düzenlendi'};
 const tile=(title,value,warn)=>'<div style="padding:12px;background:var(--bg);border-radius:12px"><small class="muted">'+title+'</small><b style="font-size:16px;color:var(--'+(warn?'gold':'green')+')">'+E(value)+'</b></div>';
 async function load(){
  const my=++seq,start=performance.now();
  body.textContent='Veritabanı kontrol ediliyor…';
  try{
   const d=await rpc('bb_safety_report',{});
   if(my!==seq||!box.open)return;
   if(!Array.isArray(d?.events)||!d.checked)throw Error();
   const c=d.coverage,valid=d.valid===true,stale=d.late||!valid;
   const status=!d.backup?'Yedek yok':!valid?'Kontrol başarısız':d.late?'7 günü geçti':'Güncel';
   body.innerHTML='<div class="ob-grid">'+tile('Yanıt süresi',Math.round(performance.now()-start)+' ms',false)+tile('RLS açık',d.guarded+'/4 tablo',d.guarded!==4)+tile('Son yedek',status,stale)+tile('Oturum hatası',errors,errors)+'</div>'+
    '<p class="muted">Kontrol · '+E(time(d.checked))+' · İstanbul<br>Menü, ayarlar, masa ve sipariş tablolarında satır güvenliği kontrol edilir.'+(last?'<br>Son hata · '+E(last):'')+'</p>'+
    '<div class="card" style="padding:14px;margin:14px 0"><b>Bu işletmenin yedeği</b><p>'+(d.backup?E(time(d.backup))+' · '+(valid?'Boyut ve kayıt sayıları tutarlı.':'Boyut veya kayıt yapısı uyuşmuyor.'):'Henüz kayıtlı kopya yok.')+'</p>'+
    (stale?'<p style="color:var(--gold)">Yedekleme ekranından yeni bir kopya oluştur.</p>':'')+
    (c?'<p class="muted">Platform · '+E(c.total)+' aktif işletmenin '+E(c.late)+' tanesinde son 7 güne ait yedek yok.'+(c.oldest?.length?'<br>Öncelikli · '+E(c.oldest.join(', ')):'')+'</p>':'')+'</div>'+
    '<div class="ob-line"><b>İşlem geçmişi</b><select aria-label="İşlem türü" style="max-width:100%"><option value="">Tüm işlemler</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></div><p class="muted">Son 60 kayıt · '+(c?'Tüm işletmeler':'Bu işletme')+'</p><div id="safe-list"></div>';
   const filter=body.querySelector('select');
   filter.onchange=()=>$('safe-list').innerHTML=d.events.filter(x=>!filter.value||x.area===filter.value).map(x=>'<div style="border-top:1px solid var(--line);padding:10px 0"><div class="ob-line"><b>'+E(labels[x.area])+' · '+E(verbs[x.kind]||verbs[x.op])+'</b><small>'+E(time(x.at))+'</small></div><small class="muted">'+E(x.venue||'—')+' · '+E(({self:'Sen',other:'Diğer hesap',system:'Sistem'})[x.who])+'</small></div>').join('')||'Henüz işlem yok.';
   filter.onchange();
  }catch{if(my===seq)body.textContent='Kontrol tamamlanamadı. Bağlantını ve yetkini kontrol edip yenile.'}
 }
 function clean(){seq++;box.querySelector('details').open=false;body.replaceChildren();form.reset();msg.textContent='';busy=false;form.querySelector('button').disabled=false}
 $('safe-open').onclick=()=>{box.showModal();load()};
 $('safe-refresh').onclick=load;
 $('safe-close').onclick=()=>{if(!busy)box.close()};
 box.oncancel=e=>{if(busy)e.preventDefault()};
 box.onclose=clean;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(!session||busy)return;
  const ep=epoch,pw=$('safe-new').value,old=$('safe-old').value;
  if(pw.trim().length<12||pw===old||pw!==$('safe-again').value){msg.textContent='En az 12 karakterli farklı bir şifre seç ve iki alana aynı şifreyi yaz.';return}
  busy=true;form.querySelector('button').disabled=true;msg.textContent='Hesap doğrulanıyor…';
  let fresh,changing=false;
  try{
   const token=await ensureSession();
   const user=await B.request('/auth/v1/user',{auth:token});
   if(ep!==epoch||!user?.id||!user.email_confirmed_at||!user.email)throw Error();
   fresh=await B.login(user.email,old);
   if(ep!==epoch||!fresh?.access_token||fresh.user?.id!==user.id)throw Error();
   changing=true;
   const changed=await B.request('/auth/v1/user',{method:'PUT',auth:fresh.access_token,body:{password:pw,current_password:old}});
   if(changed?.id!==user.id)throw Error();
   if(ep===epoch){localLogout();$('login-msg').textContent='Şifren değişti. Yeni şifrenle giriş yap.'}
  }catch{if(ep===epoch)msg.textContent=changing?'Değişiklik doğrulanamadı. Yeniden giriş yaparak kontrol et.':'Hesap doğrulanamadı. Mevcut şifreni ve bağlantını kontrol et.'}
  finally{
   if(fresh?.access_token)B.request('/auth/v1/logout?scope=local',{method:'POST',auth:fresh.access_token}).catch(()=>{});
   if(ep===epoch){busy=false;form.reset();form.querySelector('button').disabled=false}
  }
 };
 return ()=>{if(box.open)box.close();clean();errors=0;last=''};
})();
// v2.37 · Catalog import and operating statement
const clearOps=(()=>{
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
 const box=document.createElement('dialog');
 box.id='ops';box.className='bill-dialog';box.setAttribute('aria-labelledby','ops-title');
 box.style.cssText='width:min(820px,calc(100% - 22px));overflow-wrap:anywhere';
 document.body.append(box);
 const style=document.createElement('style');
 style.textContent='#ops .card{padding:15px;margin:12px 0}#ops .ob-line{margin:9px 0}#ops .ob-grid>div{padding:12px;background:var(--bg);border-radius:12px}#ops b{font-size:16px}#ops summary{cursor:pointer;color:var(--gold);font-weight:700}#ops :is(input,select,button){min-width:0;max-width:100%}#ops input,#ops select{width:100%}#ops label{display:grid;gap:6px;font-size:13px}#ops form{margin-top:14px}#ops .ops-row{border-top:1px solid var(--line);padding:10px 0}#ops [role=status]{color:var(--gold)}#ops [hidden]{display:none!important}';
 document.head.append(style);
 const button=(before,id,label,fn)=>{const el=document.createElement('button');el.id=id;el.type='button';el.textContent=label;el.onclick=fn;el.setAttribute('aria-haspopup','dialog');$(before).before(el)};
 const call=(op,data)=>rpc('bb_operations',{op,data});
 const row=(a,b)=>'<div class="ob-line ops-row"><span>'+E(a)+'</span><strong>'+E(b)+'</strong></div>';
 const card=(a,b)=>'<div><small class="muted">'+E(a)+'</small><b>'+E(b)+'</b></div>';
 const details=(title,html)=>'<details class="card"><summary>'+E(title)+'</summary>'+html+'</details>';
 let seq=0,busy=false;
 function clear(){seq++;busy=false;box.replaceChildren();if(box.open)box.close()}
 box.oncancel=e=>{if(busy)e.preventDefault()};
 box.onclose=()=>{if(!box.open)clear()};
 function open(title,html){
  box.innerHTML='<div class="ob-line"><h2 id="ops-title">'+title+'</h2><button id="ops-close" aria-label="Kapat">×</button></div>'+html;
  $('ops-close').onclick=()=>{if(!busy)clear()};
  box.showModal();box.scrollTop=0;return ++seq
 }
 function lock(x){busy=x;box.querySelectorAll('button,input,select').forEach(el=>el.disabled=x)}
 const errors={ALREADY_EXISTS:'Bu ürün zaten var. Güncellemek için menüyü yeniden indir.',STALE_PRODUCT:'Ürün değişmiş. Güncel Excel dosyasını indir.',DUPLICATE_ROW:'Aynı belge ve kalem daha önce kaydedilmiş.',INVENTORY_CHANGED:'Stok değişti. Ekranı tekrar aç.',BAD_INPUT:'Alanları ve tutarları kontrol et.',PLAN_REQUIRED:'Stok için Profesyonel veya üzeri paket gerekli.'};
 const explain=e=>errors[e.message]||'Sonuç doğrulanamadı. Tekrarlamadan önce kayıtları yenile.';
 const head=['Ürün','Kategori','Tür','Fiyat','Kod','Sürüm'],types={drink:'İçecek',snack:'Atıştırmalık',cocktail:'Kokteyl'};
 function download(rows){
  const url=URL.createObjectURL(workbook([{name:'Menü',rows:[head,...rows],widths:[32,24,20,14,12,42],currency:()=>false}]));
  const a=document.createElement('a');a.href=url;a.download=rows.length?'Masavya-Menu.xlsx':'Masavya-Sablon.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 async function sheet(file){
  const check=x=>{if(!x)throw Error('Dosya okunamadı. Tek sayfalı .xlsx şablonunu kullan. Formülleri değer olarak yapıştır.')};
  check(file&&file.size<=1048576);
  const buf=await file.arrayBuffer(),v=new DataView(buf),u=i=>v.getUint16(i,true),n=i=>v.getUint32(i,true),decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
  const end=buf.byteLength-22;check(end>0&&n(end)===0x06054b50&&u(end+10)<150);
  let pos=n(end+16),strings=[],doc;
  for(let i=0;i<u(end+10);i++){
   check(n(pos)===0x02014b50);
   const name=decode(buf.slice(pos+46,pos+46+u(pos+28))),start=n(pos+42),method=u(pos+10),size=n(pos+24),len=n(pos+20);
   pos+=46+u(pos+28)+u(pos+30)+u(pos+32);
   if(!/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(name))continue;
   check(size<=2097152&&[0,8].includes(method)&&n(start)===0x04034b50);
   const j=start+30+u(start+26)+u(start+28);
   let bytes=new Uint8Array(buf,j,len);
   if(method===8){
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    bytes=new Uint8Array(size);let p=0;
    for(;;){const {done,value}=await reader.read();if(done)break;if(p+value.length>size){await reader.cancel();check(false)}bytes.set(value,p);p+=value.length}
    check(p===size)
   }
   const xml=decode(bytes);check(bytes.length===size&&!/<!DOCTYPE|<!ENTITY/i.test(xml));
   const tree=new DOMParser().parseFromString(xml,'application/xml');
   check(!tree.querySelector('parsererror,f'));
   if(name.includes('sharedStrings'))strings=Array.from(tree.querySelectorAll('si'),s=>s.textContent);
   else{check(!doc&&name.endsWith('/sheet1.xml'));doc=tree}
  }
  check(doc);
  const rows=[];
  for(const r of doc.querySelectorAll('sheetData row')){
   const cells=['','','','','',''];
   for(const c of r.querySelectorAll('c')){
    const type=c.getAttribute('t'),a=c.getAttribute('r'),value=c.querySelector('v')?.textContent;
    if(!c.textContent.trim())continue;
    check(/^[A-F][1-9][0-9]*$/.test(a)&&[null,'s','n','inlineStr','str'].includes(type));
    const k=a.charCodeAt(0)-65;
    check(!cells[k]);cells[k]=(type==='s'?strings[Number(value)]:type==='inlineStr'?c.textContent:value).trim()
   }
   if(cells.some(Boolean))rows.push(cells)
  }
  check(rows.length&&rows.shift().join('|')===head.join('|'));return rows
 }
 button('cat-bulk-open','ops-menu','Excel ile düzenle',()=>{
  const id=open('Toplu menü düzenleme','<p class="muted">Yeni ürünlerde Kod ve Sürüm boş kalsın. Tür olarak İçecek, Kokteyl veya Atıştırmalık yaz. Yeni kategoriler otomatik açılır. Yeni ürünler satışa kapalı eklenir.</p><div class="ob-line"><button id="ops-template">Boş şablon ↓</button><button id="ops-export">Menüyü indir ↓</button></div><label class="card">Excel dosyası · 1 MB · 200 değişiklik<input id="ops-file" type="file" accept=".xlsx"></label><p role="status" id="ops-note"></p><div id="ops-preview"></div><button class="primary" id="ops-apply" hidden>Değişiklikleri kaydet</button>');
  const note=$('ops-note'),apply=$('ops-apply'),preview=$('ops-preview'),input=$('ops-file');
  let batch=[];
  $('ops-template').onclick=()=>download([]);
  $('ops-export').onclick=()=>download(products.filter(p=>!p.archived).map(p=>[p.name,p.category,types[p.kind],p.price,p.id,p.revision]));
  input.onchange=async()=>{
   const file=input.files[0];batch=[];preview.replaceChildren();apply.hidden=true;note.textContent='Okunuyor…';input.disabled=true;
   try{
    const rows=await sheet(file);if(id!==seq)return;
    const names=new Set(),ids=new Set();let idx=1,html='';
    for(const [name,category,t,price,code,revision] of rows){
     idx++;const kind=Object.keys(types).find(k=>types[k]===t),p=products.find(x=>x.id===code),key=name.toLocaleLowerCase('tr-TR');
     if(!name||name.length>80||!category||category.length>48||/[<>\x00-\x1f]/.test(name+category)||!kind||!/^[1-9]\d{0,5}$/.test(price)||+price>100000||names.has(key)||ids.has(code)||(!code&&revision))throw Error(idx+'. satırda eksik, geçersiz veya tekrarlanan değer var.');
     names.add(key);
     if(code){
      ids.add(code);if(!p||p.archived||p.revision!==revision||p.kind!==kind)throw Error(idx+'. satırın kodunu, türünü ve sürümünü kontrol et.');
      if(p.name===name&&p.category===category&&p.price===+price)continue
     }
     batch.push({name,category,kind,price:+price,id:code,revision});
     html+=row((p?'Düzenle · '+p.name+' → ':'Yeni · ')+name,category+' · '+t+' · '+price+' ₺')
    }
    if(batch.length>200)throw Error('Tek seferde en fazla 200 satır değiştirilebilir.');
    note.textContent=batch.length?batch.length+' değişiklik · Kaydetmeden önce listeyi incele.':'Değişiklik yok.';
    preview.innerHTML=html;apply.hidden=!batch.length
   }catch(e){note.textContent=e.name==='Error'?e.message:'Dosya okunamadı. Şablonu kullan.'}
   finally{input.disabled=false;input.value=''}
  };
  apply.onclick=async()=>{
   if(busy||apply.hidden)return;
   lock(true);note.textContent='Kaydediliyor…';
   try{
    const r=await call('import',{rows:batch});if(id!==seq)return;
    apply.hidden=true;preview.replaceChildren();note.textContent=r.added+' eklendi · '+r.changed+' güncellendi.';
    try{await refreshSettingsProducts()}catch{note.textContent+=' Menü için sayfayı yenile.'}
   }catch(e){if(id===seq)note.textContent=explain(e)}finally{if(id===seq)lock(false)}
  }
 });
 button('inv-add','ops-stock','Alış ve kârlılık',()=>{
  const id=open('Alış ve kârlılık','<div class="ob-line"><label>Dönem · İstanbul<input id="ops-month" type="month"></label><button id="ops-refresh">Yenile ↻</button></div><p id="ops-msg" role="status"></p><div id="ops-body"></div>');
  const month=$('ops-month'),msg=$('ops-msg'),out=$('ops-body'),today=isoDay().slice(0,7);
  month.value=month.max=today;
  async function load(success=''){
   if(busy||id!==seq)return;
   if(!month.value||!month.checkValidity()){msg.textContent='Geçerli bir ay seç.';out.replaceChildren();return}
   lock(true);out.replaceChildren();msg.textContent=success+' Yükleniyor…';
   try{
    const [r,inv]=await Promise.all([call('report',{month:month.value}),rpc('bb_admin_inventory',{})]);
    if(id!==seq)return;
    const s=r.stats,missing=s.incomplete+s.unknown_waste;
    out.innerHTML='<div class="ob-grid">'+card('Servis satışı',invMoney(s.revenue))+card('Ürün maliyeti',invMoney(s.cost))+card('Fire ve gider',invMoney(s.loss+s.expenses))+card('Tahmini sonuç',missing?'Eksik veri':invMoney(r.result))+'</div>'+
     '<p class="muted">Kayıtlı satışlardan ürün maliyeti, fire ve girilen giderler düşülür. Alışlar stokta izlenir. Vergi ve girilmemiş giderler hariçtir.</p>'+
     (missing?'<p style="color:var(--gold)">'+s.incomplete+' sipariş ve '+s.unknown_waste+' fire kaydının maliyeti eksik. Yalnızca bilinen tutarlar gösteriliyor.</p>':'')+
     (s.estimates?'<p>'+s.estimates+' kalemde baz reçete kullanıldı.</p>':'')+
     '<div class="ob-line"><span>Alış · '+invMoney(s.purchases)+'</span><span>Fire · '+invMoney(s.loss)+'</span><span>Gider · '+invMoney(s.expenses)+'</span></div>'+
     (month.value===today?details('Alış veya gider kaydet','<form id="ops-entry"><label>İşlem<select name="kind"><option value="buy">Stok alışı</option><option value="expense">Diğer gider</option></select></label><label><span id="ops-label">Tedarikçi</span><input name="party" list="ops-parties" required maxlength="90"></label><datalist id="ops-parties">'+r.suppliers.map(x=>'<option value="'+E(x.label)+'"></option>').join('')+'</datalist><div id="ops-buy"><label>Malzeme<select name="material" required><option value="">'+(inv.materials.length?'Malzeme seç':'Önce malzeme ekle')+'</option>'+inv.materials.map((x,i)=>'<option value="'+i+'">'+E(x.name)+' · '+E(x.unit)+'</option>').join('')+'</select></label><label>Miktar · malzeme birimi<input name="qty" type="number" step="0.001" min="0.001" required></label><small class="muted">Stok artar. Son alış fiyatı yeni birim maliyet olur.</small></div><label>Belge veya takip no<input name="ref" maxlength="60" required></label><label>Toplam tutar (₺)<input name="amount" type="number" min="0.01" step="0.01" max="1000000000" required></label><button class="primary">Kaydet</button><span role="status"></span></form>'):'<p class="muted">Yeni kayıt için bu ayı seç.</p>')+
     details('Dönem hareketleri · son 80 kayıt',r.entries.map(a=>row(time(a.created)+' · '+a.label+' · '+a.reference,(a.item?a.item+' × '+invNum(a.qty)+' '+a.unit:'Gider')+' · '+invMoney(a.amount))).join('')||'<p>Kayıt yok.</p>')+
     details('Tedarikçiler · tüm zamanlar',r.suppliers.map(a=>row(a.label,a.lines+' kalem · '+invMoney(a.amount))).join('')||'<p>İlk alışta tedarikçi kaydedilir.</p>')+
     details('Reçete kapasitesi · güncel stok','<p class="muted">Her reçete tek başına hesaplanır. Ortak malzemeler nedeniyle porsiyonları toplama.</p>'+ (r.capacity.map(a=>row(a.name+(a.variant?' · '+a.variant:''),invNum(a.portions)+' porsiyon · '+invMoney(a.cost)+' / porsiyon')).join('')||'<p>Önce bir reçete tanımla.</p>'));
    msg.textContent=success;
    const f=$('ops-entry');if(!f)return;
    const a=f.elements,warning=f.querySelector('span[role]');
    let request=crypto.randomUUID();
    a.kind.onchange=()=>{
     const buy=a.kind.value==='buy';$('ops-label').textContent=buy?'Tedarikçi':'Gider adı';
     $('ops-buy').hidden=!buy;a.material.required=a.qty.required=buy;a.party.value='';a.party.setAttribute('list',buy?'ops-parties':'')
    };
    f.onsubmit=async e=>{
     e.preventDefault();if(busy||id!==seq)return;
     const op=a.kind.value,m=inv.materials[a.material.value],data={label:a.party.value.trim(),ref:a.ref.value.trim(),amount:+a.amount.value,request};
     if(op==='buy')Object.assign(data,{material:m.id,qty:+a.qty.value,rev:m.rev});
     if(!confirm(data.label+' · '+data.ref+' · '+invMoney(data.amount)+(op==='buy'?' · '+m.name+' +'+data.qty+' '+m.unit:' gider')+' kaydedilsin mi?'))return;
     lock(true);warning.textContent='Kaydediliyor…';
     try{
      const result=await call(op,data);if(id!==seq)return;
      if(!result?.saved)throw Error();
      busy=false;box.scrollTop=0;loadInventory(true);await load(result.duplicate?'Kayıt zaten mevcut.':'Kayıt tamamlandı.')
     }catch(e){if(id===seq){lock(false);warning.textContent=explain(e)}}
    }
   }catch(e){if(id===seq)msg.textContent=success+' Rapor alınamadı. Yeniden dene.'}finally{if(id===seq)lock(false)}
  }
  month.onchange=()=>load();$('ops-refresh').onclick=()=>load();load()
 });
 return clear;
})();
// v2.42
const clearService=(()=>{
const d=document.createElement('dialog'),css=document.createElement('style');
d.id='svc';d.className='bill-dialog';d.setAttribute('aria-labelledby','sv-title');
css.textContent='#svc{width:min(710px,94vw);overflow-wrap:anywhere}#svc .ob-line,#svc p{margin:12px 0}#svc .card{padding:14px;margin:10px 0}#svc label{display:grid;gap:5px;min-width:0;flex:1 1 135px;color:var(--muted)}#svc input,#svc select{width:100%;min-width:0}#svc button{max-width:100%}#sv-msg,#svc output{color:var(--gold);font-weight:bold}#sv-map{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(100px,1fr))}#sv-map button{cursor:grab;padding:20px 8px}';
document.head.append(css);document.body.append(d);
let order=[],seq=0,busy=false,planSeq=0;
const call=(op,data={})=>rpc('bb_service',{op,data});
const btn=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;return b};
const opts=a=>a.map(([v,t])=>'<option value="'+E(v)+'">'+E(t)+'</option>').join('');
const line=s=>'<div class="ob-line">'+s+'</div>';
const card=s=>'<div class="card">'+s+'</div>';
const submit=t=>'<button class="primary">'+t+'</button>';
const msg=t=>{$('sv-msg').textContent=t;$('sv-msg').scrollIntoView({block:'nearest'})};
function open(title,html){
 d.innerHTML=line('<h2 id="sv-title">'+title+'</h2><button id="sv-x">Kapat</button>')+'<section id="sv-body">'+html+'</section><p role="status" id="sv-msg"></p>';
 $('sv-x').onclick=()=>d.close();if(!d.open)d.showModal();d.scrollTop=0
}
async function run(fn){
 if(busy)return;
 busy=true;const s=++seq;
 const wait=async(...args)=>{d.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);let r=await call(...args);if(seq!==s)throw Error();return r};
 try{await fn(wait)}catch(e){if(s===seq)msg(({OVERLAP:'Bu saat aralığında başka bir kayıt var.',STALE_PLAN:'Plan değişti. Kapatıp yeniden açın.',CHECK_BALANCE:'Bakiye yetersiz veya değişti. Tekrar sorgulayın.',DUPLICATE_ROW:'Bu işlem veya adisyon zaten kaydedilmiş.',BILL_CHANGED:'Adisyon değişti. Kapatıp tekrar kontrol edin.',BAD_INPUT:'Bilgileri kontrol edin.'})[e.message]||'İşlem doğrulanamadı. Tekrar denemeden önce kayıtları kontrol edin.')}
 finally{if(s===seq){busy=false;d.querySelectorAll('button,input,select').forEach(x=>x.disabled=false)}}
}
d.oncancel=e=>{if(busy)e.preventDefault()};
function schedule(kind,day=isoDay(),saved=false){
 const book=kind==='book';
 open(book?'Rezervasyonlar':'Vardiya planı','Yükleniyor…');
 run(async wait=>{
 const a=await wait('day',{day}),items=a.slots.filter(x=>x.kind===kind);
 const choices=book?tables.filter(t=>t.active).map(t=>[t.table_no,'Masa '+t.table_no]):a.members.map(m=>[m.id,m.name]);
 const span=x=>E(time(x.start))+' → '+(x.end?E(time(x.end)):'Devam ediyor');
 $('sv-body').innerHTML=line('<label>Gün · İstanbul<input type="date" id="sv-day" value="'+E(day)+'"></label><b>'+items.length+' kayıt</b>')+
 (choices.length?card('<form id="sv-new">'+line('<label>'+(book?'Masa':'Personel')+'<select name="key">'+opts(choices)+'</select></label>'+(book?'<label>Rezervasyon adı / kodu<input name="name" maxlength="50" required></label><label>Kişi<input name="guests" type="number" min="1" max="99" value="2" required></label>':''))+line('<label>Başlangıç<input name="at" type="time" required value="18:00"></label><label>Süre (dk)<input name="minutes" type="number" min="15" max="'+(book?480:960)+'" value="'+(book?90:480)+'" required></label>')+submit(book?'Rezervasyon ekle':'Vardiya ekle')+'</form>'):'<p>Aktif '+(book?'masa':'personel')+' bulunamadı.</p>')+
 '<p class="muted">'+(book?'Rezervasyon, masayı siparişe kapatmaz.':'Plan, personelin giriş ve çıkış kayıtlarını değiştirmez.')+'</p>'+
 items.map(x=>card('<strong>'+(book?'Masa '+E(x.key)+' · '+E(x.guests)+' kişi · ':'')+E(x.name)+'</strong><p>'+span(x)+'</p>'+(x.state==='arrived'?'Geldi':line((book?'<button data-sv="arrived" value="'+E(x.id)+'">Geldi</button>':'')+'<button data-sv="cancel" value="'+E(x.id)+'">İptal et</button>')))).join('')+
 (book?'':'<h3>Gerçekleşen vardiyalar</h3>'+(a.actual.map(x=>card(E(x.name)+' · '+span(x))).join('')||'Giriş kaydı yok.'));
 $('sv-day').onchange=e=>e.target.value?schedule(kind,e.target.value):e.target.value=day;
 const save=(op,data)=>run(async w=>{await w(op,data);busy=false;schedule(kind,day,true)});
 if($('sv-new'))$('sv-new').onsubmit=e=>{e.preventDefault();save(kind,{day,...Object.fromEntries(new FormData(e.target))})};
 d.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>{if(confirm(b.textContent+' işlemi onaylansın mı?'))save(b.dataset.sv,{id:b.value})});
 if(saved)msg('Plan güncellendi.')
 })
}
function apply(){for(const b of $('floor-list').children){const i=order.indexOf(+b.dataset.floor);b.style.order=i<0?order.length:i}}
new MutationObserver(apply).observe($('floor-list'),{childList:true});
new MutationObserver(async()=>{if(!$('tables').hidden&&session){const n=++planSeq;try{const r=await call('plan');if(n===planSeq&&r.layout){order=r.layout;apply()}}catch{notice('Masa sırası alınamadı.')}}}).observe($('tables'),{attributes:true,attributeFilter:['hidden']});
function layout(){
 open('Masa planı','Yükleniyor…');
 run(async wait=>{
 const r=await wait('plan'),all=tables.map(t=>t.table_no),a=r.layout.filter(x=>all.includes(x)).concat(all.filter(x=>!r.layout.includes(x)));
 $('sv-body').innerHTML='<p>Sürükleyin veya yer değiştirecek iki masaya dokunun. Masa numaraları ve adisyonlar korunur.</p><div id="sv-map"></div><p><button class="primary" id="sv-save">Sırayı kaydet</button></p>';
 let pick=-1;
 const swap=i=>{if(pick>=0){[a[i],a[pick]]=[a[pick],a[i]];pick=-1}else pick=i;draw()};
 function draw(){$('sv-map').replaceChildren(...a.map((t,i)=>{const b=btn('Masa '+t,()=>swap(i));b.draggable=true;b.className=i===pick?'primary':'';b.ondragstart=e=>{pick=i;e.dataTransfer.setData('text/plain',String(t))};b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(pick>=0)swap(i)};return b}))}
 draw();$('sv-save').onclick=()=>run(async w=>{const v=await w('layout',{layout:a,rev:r.rev});planSeq++;order=v.layout;apply();d.close();notice('Masa planı kaydedildi.')})
 })
}
function loyalty(){
 open('Sadakat puanları','<p>Ödenen her tam 100 ₺ için 1 puan. Her adisyon bir kez kullanılır. Hediye teslimini elle kaydedin.</p><form id="sv-query">'+line('<label>Üye kodu · 4–24 karakter<input name="code" placeholder="Örn. MV-1042" pattern="[a-zA-Z0-9\\-]{4,24}" required></label>'+submit('Sorgula'))+'</form><div id="sv-points"></div>');
 const q=$('sv-query');
 q.oninput=()=>{$('sv-points').innerHTML=''};
 q.onsubmit=e=>{e.preventDefault();const code=q.elements.code.value.toUpperCase();
 function load(op,data){run(async w=>{
 const r=await w(op,{code,...data}),closed=(bills?.closed||[]).filter(b=>b.paid>=100);
 $('sv-points').innerHTML=card('<h3>'+E(code)+' · '+num(r.balance)+' puan</h3>'+(closed.length?'<form id="sv-earn">'+line('<label>Son kapanan adisyonlar<select name="id">'+opts(closed.map(b=>[b.id,'Masa '+b.table_no+' · '+time(b.closed_at)+' · '+billMoney(b.paid)+' · #'+billShort(b.id)]))+'</select></label>'+submit('Puan ekle'))+'</form>':'<p>Uygun adisyon yok.</p>')+(r.balance?'<form id="sv-use">'+line('<label>Kullanılacak puan<input type="number" min="1" max="'+r.balance+'" name="points" required></label>'+submit('Hediye ver'))+'</form>':''))+r.events.map(x=>line(E(time(x.created))+'<b>'+(x.points>0?'+':'')+num(x.points)+' puan</b>')).join('');
 for(const f of [$('sv-earn'),$('sv-use')])if(f){const request=crypto.randomUUID();f.onsubmit=e=>{e.preventDefault();if(confirm(code+' için '+f.querySelector('button').textContent+' işlemi onaylansın mı?'))load(f.id==='sv-use'?'redeem':'earn',{request,balance:r.balance,...Object.fromEntries(new FormData(f))})}}
 $('sv-msg').textContent=op==='balance'?'':'Puan kaydı güncellendi.'
 })}
 load('balance',{})}
}
function split(){
 const c=paymentContext;if(!c||billBusy)return;
 const cents=Math.round(c.due*100),n=Math.min(12,Math.max(2,Math.trunc(+$('split-count').value)));
 if(cents<n)return alert('Kalan tutar yetersiz.');
 open('Paylı ödeme',line('Masa '+c.table+' · '+n+' kişi<b>'+billMoney(c.due)+'</b>')+'<form id="sv-parts">'+Array.from({length:n},(_,i)=>line('<label>'+(i+1)+'. kişi · ₺<input type="number" min="0.01" step="0.01" required value="'+((Math.floor(cents/n)+(i<cents%n?1:0))/100).toFixed(2)+'"></label><label>Yöntem<select><option value="cash">Nakit</option><option value="card">Kart</option></select></label>')).join('')+'<output></output><p>Yalnızca alınan ödemeleri kaydedin. Karttan para çekilmez.</p>'+submit('Kaydet ve adisyonu kapat')+'</form>');
 const f=$('sv-parts'),rows=()=>Array.from(f.querySelectorAll('input'),(x,i)=>({amount:+x.value,method:f.querySelectorAll('select')[i].value}));
 f.oninput=()=>{const diff=cents-rows().reduce((s,p)=>s+Math.round(p.amount*100),0);f.querySelector('output').textContent=diff?(diff<0?'Fazla ':'Eksik ')+billMoney(Math.abs(diff)/100):'Toplam doğru';return diff};
 f.oninput();f.onsubmit=e=>{e.preventDefault();if(f.oninput()||!confirm(billMoney(c.due)+' alındı ve adisyon kapatılsın mı?'))return;run(async w=>{await w('split',{id:c.id,table:c.table,due:c.due,parts:rows()});d.close();$('payment-dialog').close();paymentContext=null;await refreshLive(true);notice('Paylar kaydedildi. Adisyon kapandı.')})}
}
const bar=document.createElement('div');bar.className='ob-line';bar.style.margin='10px 0';
bar.append(btn('Rezervasyonlar',()=>schedule('book')),btn('Masa planı',layout),btn('Sadakat puanları',loyalty));
$('add-table').parentNode.after(bar);
$('staff-add').before(btn('Vardiya planı',()=>schedule('shift')));
$('split-calc').before(btn('Payları birlikte kaydet · 2–12 kişi',split));
return ()=>{seq++;planSeq++;busy=false;order=[];d.close();d.innerHTML=''}
})();
let dayTools=null,nightTools=null;
function localLogout(){epoch++;dayTools?.close();nightTools?.close();rehearsal?.reset();clearService();clearOps();clearSafety();platform.reset();catalog.reset();identity.reset();recovery?.clear();refreshTokenPromise=null;refreshing=null;historySeq++;reportSeq++;resetInventory();resetStaffAdmin();resetAnalytics();resetPromo();session=null;clearInterval(poll);poll=null;seen=null;seenRequests=null;requests=[];lastRequestSig='';resolving.clear();stationTickets=[];stationOK=false;stationClock=0;stationSig='';stationBusy.clear();seenLate=null;setPrepFocus(false);soundEnabled=false;$('sound').setAttribute('aria-pressed','false');$('sound').querySelector('span').textContent='Sesi aç';$('dashboard').hidden=true;$('login').hidden=false;$('password').value='';if($('qr-dialog').open)$('qr-dialog').close();lastOrderSig='';lastTableSig='';bills=null;selectedTable=null;billDetail=null;billDetailSeq++;billDetailKey='';billListKey='';paymentContext=null;transferContext=null;billBusy=false;for(const id of ['payment-dialog','transfer-dialog','closed-dialog'])if($(id).open)$(id).close();orders=[];tables=[];products=[];summary=null;report=null;settings=null;qrTable=null;const canvas=$('qr-canvas');canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);for(const id of ['overview-chart','metrics','recent-list','order-list','history-list','table-list','floor-list','bill-metrics','bill-panel','closed-bills','closed-detail','request-list','prep-board','prep-metrics','report-metrics','top-products','product-list','payment-context','transfer-context','transfer-target'])$(id)?.replaceChildren();document.title=BBBrand.name+' · Yönetim Paneli'}
$('logout').onclick=async()=>{const token=session?.access_token;localLogout();$('login-msg').textContent='Çıkış yapıldı.';if(token)try{await B.request('/auth/v1/logout?scope=local',{method:'POST',auth:token})}catch{}};
$('login-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter||e.target.querySelector('button'),my=++epoch;b.disabled=true;$('login-msg').textContent='Doğrulanıyor…';try{const a=await B.login($('email').value.trim(),$('password').value);if(my!==epoch)return;setSession(a);$('password').value='';if(await B.rpc('bb_is_admin',{},session.access_token)!==true)throw Error('Bu hesap yönetici olarak yetkilendirilmemiş.');if(my!==epoch)return;if(!B.tenant)platform.probe();$('login').hidden=true;$('dashboard').hidden=false;$('login-msg').textContent='';if(['#bar','#mutfak','#hazirlik'].includes(location.hash)){stationMode=location.hash==='#bar'?'bar':location.hash==='#mutfak'?'kitchen':'all';go('prep')}else go('overview');connection('Bağlanıyor','wait');await refreshAll(false);if(my===epoch&&session)poll=setInterval(()=>{if((!document.hidden||soundEnabled)&&session)refreshLive()},10000)}catch(e){if(my===epoch){localLogout();$('login-msg').textContent='Giriş yapılamadı. '+friendly(e)}}finally{b.disabled=false}};
async function refreshSettingsProducts(){const my=epoch;const [p,s]=await Promise.all([rpc('bb_admin_catalog',{op:'list',data:{}}),api('bb_settings?id=eq.1&select=*')]);if(my!==epoch)return;products=p.products;settings=s[0];catalog.load(p);renderSettings();renderLivePill();invLast=0;if(tab==='campaigns'&&promoData)renderPromo()}
async function refreshAll(showNotice=true){try{const [_,ok]=await Promise.all([refreshSettingsProducts(),refreshLive(true)]);if(ok===false)return;if(B.tenant)await platform.probe();if(tab==='venues')await platform.load();if(tab==='history')await loadHistory();if(tab==='reports')await loadReport();if(tab==='inventory')await loadInventory(true);if(tab==='staff')await loadStaffAdmin(true);if(tab==='analytics')await loadAnalytics(true);if(tab==='campaigns')await loadPromo(true);if(tab==='recovery')await recovery?.load();if(showNotice)notice('Panel güncellendi.')}catch(e){fail(e)}}
async function refreshLive(force=false){
 if(!session)return;if(refreshing){const ep=epoch,ok=await refreshing;if(ep!==epoch)return false;if(force&&session)return refreshLive(false);return ok}
 const my=epoch;refreshing=(async()=>{try{
  const [o,t,r,br,req,queue]=await Promise.all([api('bb_orders?select=id,table_no,status,total,items,note,payment,created_at,served_at&status=in.(new,preparing,ready)&order=created_at.asc,id.asc&limit=500'),api('bb_tables?select=table_no,token,active,occupied&order=table_no'),rpc('bb_admin_report',range('week')),rpc('bb_admin_bills',{}),rpc('bb_admin_requests',{}),rpc('bb_admin_station_queue',{})]);
  if(my!==epoch)return;
  const ids=new Set(o.map(x=>x.id));if(seen){const arrived=o.filter(x=>!seen.has(x.id)&&x.status==='new');if(arrived.length){playSound();notice(arrived.length===1?'Masa '+arrived[0].table_no+' yeni sipariş gönderdi.':arrived.length+' yeni sipariş geldi.');}}
  // Keep the current active set; served/cancelled orders cannot return to new.
  seen=ids;orders=o;tables=t;summary=r;bills=br;const incoming=seenRequests?req.filter(x=>!seenRequests.has(x.id)):[];if(incoming.length){playSound();notice(incoming.length===1?'Masa '+incoming[0].table_no+' · '+requestName(incoming[0].kind):incoming.length+' yeni masa çağrısı.')}seenRequests=new Set(req.map(x=>x.id));requests=req;stationTickets=queue.tickets||[];stationClock=Date.parse(queue.server_now)-Date.now();if(!Number.isFinite(stationClock))stationClock=0;stationOK=true;checkLate();nightTools?.tazele();
  renderOverview();renderOrders();renderTables();renderBills();renderRequests();renderPrep();connection('Bağlı');$('last-sync').textContent='Son güncelleme '+new Date().toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  if(tab==='inventory')loadInventory();if(tab==='staff')loadStaffAdmin();if(tab==='analytics')loadAnalytics();if(tab==='campaigns')loadPromo();if(tab==='reports'&&period==='week'){report=summary;reportRange=range('week');renderReport()}return true
 }catch(e){if(my===epoch){stationOK=false;renderPrep(true);connection('Bağlantı hatası','error');fail(e)}return false}finally{if(my===epoch)refreshing=null}})();return refreshing
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session){refreshLive(true);if(tab==='reports')loadReport()}});window.addEventListener('offline',()=>{if(session){stationOK=false;renderPrep(true);connection('Çevrimdışı','error');notice('İnternet bağlantısı kesildi. İşlem yapmadan önce bağlantıyı kontrol edin.',true)}});window.addEventListener('online',()=>{if(session)refreshAll(false)});
$('reload').onclick=()=>refreshAll(true);
function go(id){if(!platform.canOpen(id)){notice('Bu özellik için daha üst bir paket gerekiyor.',true);return}if(!tabNames[id]||(id==='venues'&&$('venue-nav').hidden))return;if(id==='venues')platform.load();tab=id;if(id!=='prep'){setPrepFocus(false);if(['#bar','#mutfak','#hazirlik'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)}document.querySelectorAll('.tab').forEach(x=>x.hidden=x.id!==id);document.querySelectorAll('[data-tab]').forEach(b=>{const yes=b.dataset.tab===id;b.classList.toggle('selected',yes);if(yes){b.setAttribute('aria-current','page');const n=b.parentElement;if(n.scrollWidth>n.clientWidth+4)n.scrollTo({left:b.offsetLeft-(n.clientWidth-b.offsetWidth)/2})}else b.removeAttribute('aria-current')});$('top-title').textContent=tabNames[id];if(id==='tables')renderBills(true);if(id==='requests')renderRequests(true);if(id==='prep'){setStationHash();renderPrep(true)}if(id==='history')loadHistory();if(id==='reports')loadReport();if(id==='settings')identity.open();if(id==='inventory')loadInventory(true);if(id==='staff')loadStaffAdmin(true);if(id==='analytics')loadAnalytics(true);if(id==='campaigns')loadPromo(true);if(id==='recovery'){if(recovery)recovery.load();else notice('Yedekleme modülü yüklenemedi. Sayfayı yenileyin.',true)}window.scrollTo({top:0,behavior:'instant'})}
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)go(b.dataset.tab)};
document.querySelector('main').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)});
function renderLivePill(){if(!settings)return;const el=$('live-pill');el.textContent=settings.orders_enabled?'● Canlı siparişler açık':'● Canlı siparişler kapalı';el.classList.toggle('open',settings.orders_enabled)}
function tableState(t){const p=summary?.by_table?.find(x=>x.table_no===t.table_no),bill=openBill(t.table_no);return p?.count?{name:'Bekleyen sipariş',cl:'orange',p,bill}:bill||t.occupied?{name:'Dolu',cl:'gold',p,bill}:!t.active?{name:'Kapalı',cl:'gray',p,bill}:{name:'Boş',cl:'green',p,bill}}
// v1.6: authoritative adisyon and payment history; only manual payment recording.
const billMoney=n=>Number(n||0).toLocaleString('tr-TR',{maximumFractionDigits:2,minimumFractionDigits:Number(n||0)%1?2:0})+' ₺';
const openBill=n=>bills?.open?.find(x=>Number(x.table_no)===Number(n));
const billLine=(k,v)=>'<div class="bill-line"><span>'+E(k)+'</span><strong>'+E(v)+'</strong></div>';
const billShort=id=>String(id).slice(0,8);
function renderBills(force=false){
 if(!bills||!session)return;
 const all=bills.open||[],today=bills.today||{},active=tables.filter(t=>t.active||t.occupied||openBill(t.table_no)),occupied=active.filter(t=>t.occupied||openBill(t.table_no)).length;
 $('bill-metrics').innerHTML=metric('Dolu masa',num(occupied)+' / '+num(active.length),'gold','Aktif veya dolu masa')+metric('Açık adisyon',billMoney(all.reduce((n,b)=>n+Math.round(Number(b.due)*100),0)/100),'',num(all.length)+' açık hesap · kalan')+metric('Bugün nakit',billMoney(today.cash),'green','Kaydedilen tahsilat')+metric('Bugün kart',billMoney(today.card),'green','Toplam: '+billMoney(today.total));
 if(!tables.some(t=>t.table_no===selectedTable))selectedTable=all[0]?.table_no??tables[0]?.table_no??null;
 const sig=JSON.stringify([selectedTable,tables.map(t=>[t.table_no,t.occupied,t.active,tableState(t).cl]),all,bills.closed,requests]);
 if(force||sig!==billListKey){billListKey=sig;
 $('floor-list').innerHTML=tables.length?tables.map(t=>{const st=tableState(t),b=openBill(t.table_no),label=tableRequestLabel(t.table_no)||st.name;return '<button class="floor-table '+st.cl+(tableRequestLabel(t.table_no)?' has-request':'')+(t.table_no===selectedTable?' is-selected':'')+'" data-floor="'+t.table_no+'" aria-pressed="'+(t.table_no===selectedTable)+'"><span class="floor-status">'+E(label)+'</span><span class="floor-main"><span><b>Masa '+String(t.table_no).padStart(2,'0')+'</b><small>'+(b?num(b.count)+' sipariş':t.active?'Bağlantı açık':'Bağlantı kapalı')+'</small></span><span class="table-drawing" aria-hidden="true"><i></i><i></i><span>'+String(t.table_no).padStart(2,'0')+'</span><i></i><i></i></span></span><strong>'+(b?billMoney(b.due):'—')+'</strong></button>'}).join(''):empty('Henüz masa eklenmedi. + Masa ekle ile başlayın.');
 $('closed-bills').innerHTML=(bills.closed||[]).length?(bills.closed||[]).map(b=>'<button class="closed-row" data-closed="'+E(b.id)+'"><span><b>Masa '+b.table_no+'</b><small>#'+E(billShort(b.id))+' · '+E(time(b.closed_at))+'</small></span><span class="status-badge served">Kapandı</span><strong>'+billMoney(b.paid)+'</strong><span aria-hidden="true">›</span></button>').join(''):empty('Henüz kapanan adisyon yok.');
 }
 const sel=selectedTable, b=openBill(sel);
 if(!sel){billDetail=null;billDetailKey='';$('bill-panel').innerHTML=empty('Yeni masa ekleyerek başlayın.');return}
 if(!b){const t=tables.find(x=>x.table_no===sel),key='empty:'+sel+':'+t?.active+':'+t?.occupied;if(force||billDetailKey!==key){billDetailKey=key;billDetail=null;billDetailSeq++;$('bill-panel').innerHTML='<div class="card-head"><h2>Masa '+sel+'</h2><span class="status-badge">'+E(tableState(t).name)+'</span></div>'+empty('Bu masada açık adisyon yok. Müşteri sipariş gönderdiğinde otomatik açılır.')+'<button class="primary" data-bill-action="qr">QR kodu göster</button> <button data-bill-action="links">Bağlantı ayarları</button>'}return}
 const key=JSON.stringify([b,orders.filter(o=>o.table_no===sel).map(o=>[o.id,o.status]),requests.filter(r=>r.table_no===sel)]);
 if(force||billDetailKey!==key){billDetailKey=key;loadBillDetail(b.id,sel,key)}
}
async function loadBillDetail(id,sel,key){
 const my=++billDetailSeq,ep=epoch;
 if(!billDetail||billDetail.id!==id){billDetail=null;$('bill-panel').innerHTML='<div class="card-head"><h2>Masa '+sel+' · Adisyon</h2></div>'+empty('Adisyon yükleniyor…')}
 try{const d=await rpc('bb_admin_bill_detail',{p_bill:id});if(my!==billDetailSeq||ep!==epoch||selectedTable!==sel||openBill(sel)?.id!==id)return;billDetail=d;renderBillDetail(d)}catch(e){if(my===billDetailSeq&&ep===epoch){billDetailKey='';billDetail=null;$('bill-panel').innerHTML=empty('Adisyon yüklenemedi. Yenile ile tekrar deneyin.');fail(e)}}
}
function billContents(d){
 const rows=(d.orders||[]).map(o=>'<div class="bill-order '+(o.status==='cancelled'?'cancelled-bill-order':'')+'"><div class="bill-order-head"><span>#'+E(billShort(o.id))+' · '+E(time(o.created_at))+'</span>'+badge(o.status)+'</div>'+o.items.map(i=>{const photo=productImage({id:i.id});return '<div class="bill-item">'+(photo?'<img src="'+E(photo)+'" alt="" loading="lazy">':'')+'<span class="bill-qty">'+num(i.n)+'×</span><div><b>'+E(i.name)+'</b>'+(i.details?'<small>'+E(i.details)+'</small>':'')+(i.kimin?'<small>'+E(i.kimin)+'</small>':'')+'</div><strong>'+billMoney(Number(i.n)*Number(i.unit_price))+'</strong></div>'}).join('')+(o.note?'<p class="note-box">Not: '+E(o.note)+'</p>':'')+'</div>').join('');
 const pay=(d.payments||[]).map(p=>billLine((p.method==='cash'?'Nakit':'Kart')+' · '+time(p.recorded_at),billMoney(p.amount))).join('');
 return '<div class="bill-orders">'+(rows||empty('Sipariş yok.'))+'</div>'+billLine('Adisyon toplamı',billMoney(d.total))+billLine('Tahsil edilen',billMoney(d.paid))+(pay?'<details class="payment-history"><summary>Ödeme kayıtları ('+d.payments.length+')</summary>'+pay+'</details>':'')+'<div class="bill-amount"><span>Kalan hesap</span><strong>'+billMoney(d.due)+'</strong></div>';
}
function renderBillDetail(d){
 const b=openBill(d.table_no),pending=Number(d.pending)>0,due=Number(d.due),closed=!!d.closed_at;
 $('bill-panel').innerHTML='<div class="card-head"><div><h2>Masa '+d.table_no+' · Adisyon</h2><p class="muted">Açılış '+E(time(d.opened_at))+' · #'+E(billShort(d.id))+'</p></div><span class="status-badge new">Açık</span></div>'+requestChips(d.table_no)+billContents(d)+(pending?'<p class="bill-wait">Ödeme kaydı için '+num(d.pending)+' siparişin servis edilmesi veya iptal edilmesi gerekiyor.</p>':'')+
 '<div class="bill-buttons"><button data-bill-action="split" '+(pending||due<=0?'disabled':'')+'>Hesabı böl</button><button data-bill-action="transfer">Masa değiştir</button></div>'+
 (due>0?'<div class="bill-buttons"><button class="primary" data-bill-action="cash" '+(pending?'disabled':'')+'>Nakit</button><button class="primary" data-bill-action="card" '+(pending?'disabled':'')+'>Kart</button></div>':'<button class="primary bill-wide" data-bill-action="close-empty" '+(pending?'disabled':'')+'>Ücretsiz / iptal adisyonunu kapat</button>')+'<div class="bill-buttons secondary-bill"><button data-bill-action="qr">QR kodu göster</button><button data-bill-action="links">Bağlantı ayarları</button></div><p class="muted small-bill">Son ödeme ile adisyon kapanır ve masa boşalır. Ödeme kaydı fiş veya çevrim içi ödeme değildir.</p>';
}
$('floor-list').onclick=e=>{const b=e.target.closest('[data-floor]');if(!b)return;selectedTable=+b.dataset.floor;renderBills(true);if(innerWidth<760)$('bill-panel').scrollIntoView({behavior:'smooth',block:'start'})};
$('bill-panel').onclick=async e=>{
 const b=e.target.closest('[data-bill-action]');if(!b||b.disabled||billBusy)return;const action=b.dataset.billAction,t=tables.find(t=>t.table_no===selectedTable);
 if(action==='links'){$('table-tools').open=true;$('table-tools').scrollIntoView({behavior:'smooth'});return}if(action==='qr'){if(t)showQR(t);return}
 const d=billDetail;if(!d||d.id!==openBill(selectedTable)?.id)return;
 if(action==='transfer'){openTransfer(d);return}
 if(action==='close-empty'){if(!confirm('Tutarı sıfır olan adisyon kapatılsın ve masa boşaltılsın mı?'))return;billBusy=true;b.disabled=true;try{await rpc('bb_admin_payment',{p_bill:d.id,p_request:crypto.randomUUID(),p_method:'none',p_amount:0,p_expected_due:0});await refreshLive(true);notice('Adisyon kapatıldı, masa boşaltıldı.')}catch(e){fail(e);await refreshLive(true)}finally{billBusy=false;b.disabled=false}return}
 openPayment(d,action);
};
function openPayment(d,action){
 const due=Number(d.due);if(d.pending>0||due<=0)return;
 paymentContext={id:d.id,due,table:d.table_no,intent:null};
 $('payment-title').textContent=action==='split'?'Hesabı böl':'Ödeme kaydet';$('payment-context').textContent='Masa '+d.table_no+' · #'+billShort(d.id);$('payment-due').textContent=billMoney(due);$('split-controls').hidden=action!=='split';$('split-count').value=2;const amount=$('payment-amount');amount.max=String(due);amount.value=due.toFixed(2);$('payment-method').value=action==='card'?'card':'cash';$('payment-error').textContent='';if(action==='split')calcSplit();$('payment-dialog').showModal();
}
function calcSplit(){if(!paymentContext)return;const n=+$('split-count').value;if(!Number.isInteger(n)||n<2||n>99){$('split-count').reportValidity();return}const cents=Math.round(paymentContext.due*100);if(cents<n){$('split-hint').textContent='Kalan tutar kişi sayısına bölünemeyecek kadar küçük.';return}const share=Math.floor(cents/n);$('payment-amount').value=(share/100).toFixed(2);$('split-hint').textContent=n+' kişiye yaklaşık '+billMoney(share/100)+'; son ödeme '+billMoney((cents-share*(n-1))/100)+'. Her kişinin ödemesini ayrı kaydedin.'}
$('split-calc').onclick=calcSplit;$('split-count').onchange=calcSplit;
$('payment-form').onsubmit=async e=>{
 e.preventDefault();const ctx=paymentContext;if(!ctx||billBusy)return;const amt=Number($('payment-amount').value),method=$('payment-method').value;if(!Number.isFinite(amt)||amt<=0||Math.round(amt*100)>Math.round(ctx.due*100))return;
 if(!confirm('Masa '+ctx.table+' için '+billMoney(amt)+' '+(method==='cash'?'nakit':'kart')+' ödeme kaydedilsin mi?'))return;
 const key=method+':'+amt;if(ctx.intent?.key!==key)ctx.intent={key,id:crypto.randomUUID()};
 billBusy=true;const b=$('payment-save');b.disabled=true;$('payment-error').textContent='';
 try{const r=await rpc('bb_admin_payment',{p_bill:ctx.id,p_request:ctx.intent.id,p_method:method,p_amount:amt,p_expected_due:ctx.due});$('payment-dialog').close();paymentContext=null;await refreshLive(true);notice(r.closed?'Ödeme kaydedildi. Adisyon kapandı, masa boşaltıldı.':'Kısmi ödeme kaydedildi.')}
 catch(e){$('payment-error').textContent=friendly(e)+'. Yeni ödeme girmeden önce kayıtları kontrol edin.';await refreshLive(true);if(['BILL_CHANGED','BILL_CLOSED','BILL_PENDING'].includes(e.message)){$('payment-dialog').close();notice(friendly(e),true)}}
 finally{billBusy=false;b.disabled=false}
};
function openTransfer(d){const candidates=tables.filter(t=>t.table_no!==d.table_no&&t.active&&!t.occupied&&!openBill(t.table_no));if(!candidates.length){notice('Aktif ve boş başka masa yok.',true);return}transferContext={id:d.id,source:d.table_no};$('transfer-context').textContent='Masa '+d.table_no+' · '+billMoney(d.due)+' kalan hesap';$('transfer-target').innerHTML=candidates.map(x=>'<option value="'+x.table_no+'">Masa '+x.table_no+'</option>').join('');$('transfer-error').textContent='';$('transfer-dialog').showModal()}
$('transfer-form').onsubmit=async e=>{e.preventDefault();const ctx=transferContext,target=+$('transfer-target').value,b=e.submitter;if(!ctx||billBusy||!target)return;if(!confirm('Masa '+ctx.source+' adisyonu Masa '+target+' numarasına taşınsın mı?'))return;billBusy=true;b.disabled=true;try{await rpc('bb_admin_transfer_bill',{p_bill:ctx.id,p_target:target});selectedTable=target;$('transfer-dialog').close();transferContext=null;await refreshLive(true);notice('Adisyon Masa '+target+' numarasına aktarıldı.')}catch(e){$('transfer-error').textContent=friendly(e);await refreshLive(true)}finally{billBusy=false;b.disabled=false}};
$('closed-bills').onclick=async e=>{const b=e.target.closest('[data-closed]');if(!b)return;const id=b.dataset.closed,ep=epoch;$('closed-title').textContent='Adisyon detayı';$('closed-detail').innerHTML=empty('Yükleniyor…');$('closed-dialog').showModal();try{const d=await rpc('bb_admin_bill_detail',{p_bill:id});if(ep!==epoch||!$('closed-dialog').open)return;$('closed-title').textContent='Masa '+d.table_no+' · kapanan adisyon';$('closed-detail').innerHTML='<p class="muted">#'+E(billShort(d.id))+' · '+E(time(d.closed_at))+'</p>'+billContents(d)}catch(e){$('closed-detail').textContent=friendly(e)}};
document.querySelectorAll('[data-close-bill]').forEach(b=>b.onclick=()=>{if(!billBusy)$(b.dataset.closeBill).close()});
for(const id of ['payment-dialog','transfer-dialog'])$(id).addEventListener('cancel',e=>{if(billBusy)e.preventDefault()});

function chart(target,data){
 const el=$(target),rows=data?.daily||[];
 if(!rows.length){el.innerHTML='<p class="muted">Bu dönem için günlük veri yok.</p>';delete el.dataset.signature;return}
 const sig=JSON.stringify(rows);
 if(el.dataset.signature===sig&&el.childElementCount)return;
 el.dataset.signature=sig;
 const before=el.querySelector('.mv-days')?.value;
 let selected=rows.findIndex(r=>r.day===before);
 if(selected<0)selected=rows.length-1;
 let mode=el.querySelector('[data-plot="count"][aria-pressed=true]')?'count':'total';
 const total=rows.reduce((s,r)=>s+Number(r.total||0),0),count=rows.reduce((s,r)=>s+Number(r.count||0),0);
 const full=x=>x.split('-').reverse().join('.');
 el.innerHTML='<div class="mv-plot-tabs"><button type="button" data-plot="total">Tutar</button><button type="button" data-plot="count">Sipariş adedi</button></div>'+
  '<div class="chart-summary"><strong>'+billMoney(total)+'</strong><span>'+num(count)+' servis</span></div>'+
  '<div class="mv-plot"></div><div class="mv-inspect"><select class="mv-days" aria-label="Grafikte günü seç">'+rows.map(r=>'<option value="'+E(r.day)+'">'+E(full(r.day))+'</option>').join('')+'</select><div aria-live="polite"></div></div>';
 const days=el.querySelector('.mv-days'),plot=el.querySelector('.mv-plot');
 function choose(i,reveal=false){
  selected=i;days.selectedIndex=i;const x=rows[i];
  el.querySelector('.mv-inspect div').textContent=billMoney(x.total)+' · '+num(x.count)+' servis'+(+x.count?' · Ort. '+billMoney(x.total/x.count):'');
  const bars=plot.querySelectorAll('.bar-col');
  bars.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  if(reveal){const b=bars[i],scroller=plot.querySelector('.chart-scroll');scroller.scrollLeft+=b.getBoundingClientRect().left-scroller.getBoundingClientRect().left-scroller.clientWidth/2}
 }
 function render(){
  const values=rows.map(x=>Number(x[mode])||0),peak=Math.max(0,...values);
  const scale=Math.pow(10,Math.floor(Math.log10(peak/4||1)));
  const step=Math.max(1,Math.ceil(peak/4/scale)*scale);
  const axis=[4,3,2,1,0].map(n=>'<span>'+num(n*step)+'</span>').join('');
  el.querySelectorAll('[data-plot]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plot===mode)));
  plot.innerHTML='<div class="chart-scroll"><div class="chart-wrap" style="min-width:'+Math.max(204,rows.length*37+52)+'px"><div class="axis" aria-hidden="true">'+axis+'</div><div class="chart-main"><div class="bars">'+rows.map((r,i)=>{
   const hint=E(full(r.day)+' · '+billMoney(r.total)+' · '+num(r.count)+' servis');
   return '<button type="button" class="bar-col" data-day="'+i+'" title="'+hint+'" aria-label="'+hint+'"><span class="bar '+(values[i]?'':'zero')+'" style="height:'+values[i]/(4*step)*100+'%"></span></button>'
  }).join('')+'</div><div class="chart-labels">'+rows.map(r=>'<span>'+E(fmtDay(r.day))+'</span>').join('')+'</div></div></div></div>'+
   '<p class="mv-peak">'+(peak?'En yüksek '+(mode==='total'?'tutar':'adet')+' · '+E(full(rows[values.indexOf(peak)].day))+' · '+(mode==='total'?billMoney(peak):num(peak)+' servis'):'Bu dönemde servis yok.')+'</p>';
  choose(selected,true)
 }
 days.onchange=()=>choose(days.selectedIndex,true);
 el.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.plot){mode=b.dataset.plot;render()}
  if(b.dataset.day!==undefined)choose(+b.dataset.day);
 };
 render()
}
// v1.7: requests follow the active bill, including table transfers.
const istekAd={bill:'Hesap istiyor',waiter:'Garson çağırıyor',napkin:'Peçete istiyor',ice:'Buz istiyor',water:'Su istiyor',glass:'Temiz bardak istiyor',ashtray:'Küllük istiyor'};
function requestName(k){return istekAd[k]||'Garson çağırıyor'}
function tableRequestLabel(n){const a=requests.filter(r=>r.table_no===n);return a.some(r=>r.kind==='bill')?'Hesap istedi':a.length?(a.some(r=>r.kind==='waiter')?'Garson çağrısı':'Servis isteği'):''}
function requestChips(n){const a=requests.filter(r=>r.table_no===n);return a.length?'<div class="call-chips">'+a.map(r=>'<button class="service-badge" data-go="requests">'+E(requestName(r.kind))+' →</button>').join('')+'</div>':''}
function renderRequests(force=false){
 const n=requests.length;for(const id of ['request-count','request-overview-count'])$(id).textContent=num(n);$('request-count').hidden=!n;$('requests-total').textContent=num(n)+' bekliyor';$('request-overview-label').textContent=n?'Bekleyen servis talepleri':'Bekleyen çağrı yok';$('request-overview').classList.toggle('has-request',!!n);
 const sig=JSON.stringify([requests,[...resolving]]);if(!force&&sig===lastRequestSig)return;lastRequestSig=sig;
 $('request-list').innerHTML=n?requests.map(r=>'<article class="card service-card '+E(r.kind)+'"><div class="card-head"><span class="service-icon" aria-hidden="true">'+(r.kind==='bill'?'▤':'♧')+'</span><span class="service-badge">Bekliyor</span></div><h2>Masa '+r.table_no+'</h2><p class="service-kind">'+requestName(r.kind)+'</p><p class="muted">'+E(time(r.created_at))+'</p><div class="service-actions"><button data-request-table="'+r.table_no+'">Adisyonu aç</button><button class="primary" data-resolve="'+E(r.id)+'" '+(resolving.has(r.id)?'disabled':'')+'>Tamamlandı</button></div></article>').join(''):empty('Bekleyen masa çağrısı yok.');
}
$('request-list').onclick=async e=>{
 const t=e.target.closest('[data-request-table]');if(t){selectedTable=+t.dataset.requestTable;go('tables');return}
 const b=e.target.closest('[data-resolve]');if(!b||resolving.has(b.dataset.resolve))return;const id=b.dataset.resolve,ep=epoch;resolving.add(id);renderRequests(true);
 try{await rpc('bb_admin_resolve_request',{p_id:id});if(ep!==epoch)return;await refreshLive(true);notice('Masa çağrısı tamamlandı.')}catch(e){fail(e)}finally{if(ep===epoch){resolving.delete(id);renderRequests(true)}}
};
// v1.8: preparation queue. Per-station progress is authoritative on the server.
const STATION_LABEL={bar:'Bar',kitchen:'Mutfak'},PREP_OPTS=[8,10,15,20,30],STATION_PHASE=['new','preparing','ready'];
const stationKey=t=>t.order_id+':'+t.station;
const waitMins=(from,to=Date.now()+stationClock)=>Math.max(0,Math.floor((to-Date.parse(from))/60000))||0;
let prepTarget=15;try{const n=+B.local.getItem('prep-target');if(PREP_OPTS.includes(n))prepTarget=n}catch{}
// Yeşil → sarı (hedefin %60'ı) → kırmızı (hedef doldu). Hedef süre bu cihazda saklanır.
const prepLevel=t=>{if(t.status==='ready')return '';const r=waitMins(t.created_at)/prepTarget;return r>=1?'late':r>=.6?'warn':''};
const delayTicket=t=>prepLevel(t)==='late';
function setStationHash(){const hash=stationMode==='bar'?'#bar':stationMode==='kitchen'?'#mutfak':'#hazirlik';if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash)}
function setPrepFocus(on){document.body.classList.toggle('prep-focus',on);$('prep-focus').setAttribute('aria-pressed',String(on));$('prep-focus').textContent=on?'× Odak görünümünden çık':'⛶ Odak görünümü'}
function checkLate(){const late=stationTickets.filter(delayTicket),keys=new Set(late.map(stationKey));if(seenLate){const newly=late.filter(t=>!seenLate.has(stationKey(t)));if(newly.length){playSound();notice(newly.length===1?'Masa '+newly[0].table_no+' · '+STATION_LABEL[newly[0].station]+' hazırlığı gecikti.':newly.length+' hazırlık fişi gecikti.')}}seenLate=keys}
function orderActionLabel(o){return stationTickets.filter(t=>t.order_id===o.id).length>1&&o.status!=='ready'?'Tümünü '+(o.status==='new'?'hazırlamaya al':'hazır işaretle'):labels[next[o.status]]}
function orderStationChips(id){const a=stationTickets.filter(t=>t.order_id===id);return a.length?'<div class="station-chips">'+a.map(t=>'<span class="station-chip '+E(t.status)+'">'+E(STATION_LABEL[t.station]+' · '+labels[t.status])+'</span>').join('')+'<button class="link-button" data-go="prep">Hazırlığa git →</button></div>':''}
function prepTicket(t){
 const late=delayTicket(t),warn=prepLevel(t)==='warn',ready=t.status==='ready',wait=waitMins(t.created_at,ready&&t.ready_at?Date.parse(t.ready_at):undefined),serviceWait=ready?waitMins(t.ready_at||t.created_at):0,other=stationTickets.filter(x=>x.order_id===t.order_id&&x.station!==t.station),wholeReady=t.order_status==='ready',key=stationKey(t),disabled=!stationOK||stationBusy.has(key)||(ready&&!wholeReady),action=t.status==='new'?'Hazırlamaya başla':t.status==='preparing'?'Hazır olarak işaretle':!wholeReady?'Diğer bölüm bekleniyor':other.length?'Tüm sipariş servis edildi':'Servis edildi';
 return '<article class="prep-ticket '+E(t.status)+(late?' late':warn?' warn':'')+'" data-prep-ticket="'+E(key)+'"><div class="prep-ticket-top"><div><span class="prep-station '+E(t.station)+'">'+E(STATION_LABEL[t.station])+'</span><h3>Masa '+String(t.table_no).padStart(2,'0')+'</h3><small>#'+E(t.order_id.slice(0,8).toUpperCase())+'</small></div><span class="prep-time '+(late?'late':warn?'warn':ready?'ready':'')+'">'+num(ready&&t.ready_at?serviceWait:wait)+' dk'+(late?' · Gecikti':warn?' · Az kaldı':ready&&t.ready_at?' · Servis bekliyor':'')+'</span></div>'+(ready?'':'<div class="prep-bar" aria-hidden="true"><i style="width:'+Math.min(100,Math.round(wait/prepTarget*100))+'%"></i></div>')+'<div class="prep-items">'+t.items.map(i=>'<div class="prep-item"><strong>'+E(i.n)+'×</strong><div><b>'+E(i.name)+'</b>'+(i.details?'<small>'+E(i.details)+'</small>':'')+(i.kimin?'<small>Kişi: '+E(i.kimin)+'</small>':'')+'</div></div>').join('')+'</div>'+(t.note?'<p class="prep-note"><strong>Sipariş notu:</strong> '+E(t.note)+'</p>':'')+(other.length?'<div class="prep-other">'+other.map(x=>'<span>'+E(STATION_LABEL[x.station]+' · '+labels[x.status])+'</span>').join('')+'</div>':'')+'<button class="'+(ready&&wholeReady?'prep-served':'primary')+'" data-prep-action="'+E(key)+'" '+(disabled?'disabled':'')+'>'+E(stationBusy.has(key)?'Güncelleniyor…':action)+(disabled?'':ready?' ✓':' →')+'</button></article>'
}
function renderPrep(force=false){
 const all=stationTickets,late=all.filter(delayTicket),pending=all.filter(t=>t.status!=='ready');
 $('prep-nav-count').textContent=num(pending.length);$('prep-nav-count').hidden=!pending.length;$('prep-overview-count').textContent=num(pending.length);$('prep-overview-label').textContent=late.length?num(late.length)+' geciken fiş · '+num(all.length)+' açık fiş':num(all.length)+' açık hazırlık fişi';$('prep-overview').classList.toggle('has-request',late.length>0);
 for(const [mode,id] of [['bar','prep-bar-count'],['kitchen','prep-kitchen-count'],['all','prep-all-count']])$(id).textContent=num(all.filter(t=>mode==='all'||t.station===mode).length);
 if(tab!=='prep')return;
 document.querySelectorAll('[data-station]').forEach(b=>{const active=b.dataset.station===stationMode;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});
 const visible=all.filter(t=>stationMode==='all'||t.station===stationMode),onlyLate=$('prep-late-only').checked,filtered=visible.filter(t=>!onlyLate||delayTicket(t)),counts=STATION_PHASE.map(s=>visible.filter(t=>t.status===s).length),lateCount=visible.filter(delayTicket).length;
 $('prep-metrics').innerHTML=metric('Yeni',num(counts[0]),'gold', 'Hazırlık sırası')+metric('Hazırlanıyor',num(counts[1]),'','Üzerinde çalışılıyor')+metric('Hazır',num(counts[2]),'green','Servis bekleyen fişler')+metric('Geciken',num(lateCount),lateCount?'prep-metric-late':'',prepTarget+' dk ve üzeri');
 $('prep-hint').textContent=stationOK?'Hazırlık hedefi '+prepTarget+' dk · Siparişin tüm bölümleri hazır olmadan servis kaydedilmez.':'Bağlantı bekleniyor. Son kayıtlar görüntüleniyor; işlemler geçici olarak kapalı.';
 const sig=JSON.stringify([stationMode,onlyLate,prepTarget,filtered.map(prepLevel),stationOK,filtered,all.map(t=>[t.order_id,t.station,t.status]),filtered.map(t=>[waitMins(t.created_at),delayTicket(t),t.status==='ready'?waitMins(t.ready_at||t.created_at):0]),[...stationBusy]]);
 if(!force&&sig===stationSig)return;stationSig=sig;const focus=document.activeElement?.dataset?.prepAction;
 $('prep-board').innerHTML=STATION_PHASE.map((s,i)=>{const tickets=filtered.filter(t=>t.status===s).sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));return '<section class="prep-lane '+s+'"><div class="prep-lane-head"><i></i><h2>'+E(labels[s])+'</h2><span>'+num(tickets.length)+'</span></div><div class="prep-lane-body">'+(tickets.length?tickets.map(prepTicket).join(''):empty(onlyLate?'Geciken fiş yok.':s==='new'?'Yeni fiş bekleniyor.':s==='preparing'?'Hazırlanan fiş yok.':'Servis bekleyen fiş yok.'))+'</div></section>'}).join('');
 if(focus)Array.from($('prep-board').querySelectorAll('[data-prep-action]')).find(b=>b.dataset.prepAction===focus&&!b.disabled)?.focus({preventScroll:true})
}
$('prep-filter').onclick=e=>{const b=e.target.closest('[data-station]');if(!b)return;stationMode=b.dataset.station;setStationHash();renderPrep(true)};
$('prep-late-only').onchange=()=>renderPrep(true);
$('prep-target').value=String(prepTarget);$('prep-target').onchange=e=>{prepTarget=+e.target.value;try{B.local.setItem('prep-target',prepTarget)}catch{}seenLate=null;checkLate();renderPrep(true)};
// Süreler sunucu yenilemesini beklemeden ilerler; geciken fiş varken 2 dakikada bir yeniden seslenir.
let lateChime=0;setInterval(()=>{if(!session||document.hidden&&!soundEnabled)return;checkLate();renderPrep();if(stationTickets.some(delayTicket)){if(Date.now()-lateChime>12e4){if(lateChime)playSound();lateChime=Date.now()}}else lateChime=0},15000);
$('prep-focus').onclick=()=>setPrepFocus(!document.body.classList.contains('prep-focus'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('prep-focus'))setPrepFocus(false)});
$('prep-board').onclick=async e=>{
 const b=e.target.closest('[data-prep-action]');if(!b||b.disabled||!stationOK)return;const t=stationTickets.find(t=>stationKey(t)===b.dataset.prepAction);if(!t||stationBusy.has(stationKey(t)))return;const key=stationKey(t),ep=epoch,nextStatus=next[t.status];if(nextStatus==='served'&&stationTickets.filter(x=>x.order_id===t.order_id).length>1&&!confirm('Bar ve mutfağın tüm ürünleri servis edildi mi?'))return;
 stationBusy.add(key);renderPrep(true);try{await rpc('bb_admin_station_step',{p_order:t.order_id,p_station:t.station,p_expected:t.status,p_next:nextStatus});if(ep!==epoch)return;if(await refreshLive(true))notice(nextStatus==='served'?'Siparişin tamamı servis edildi.':STATION_LABEL[t.station]+' hazırlık durumu güncellendi.')}catch(e){fail(e);await refreshLive(true)}finally{if(ep===epoch){stationBusy.delete(key);renderPrep(true)}}
};
function renderOverview(){if(!summary)return;const s=summary;$('today').textContent=new Date().toLocaleDateString('tr-TR',{dateStyle:'full',timeZone:'Europe/Istanbul'});$('metrics').innerHTML=metric('Bekleyen sipariş',num(s.active),'gold')+metric('Bugün alınan sipariş',num(s.today_orders))+metric('Bugün servis edildi',num(s.today_served))+metric('Bugün servis tutarı',money(s.today_total),'green','Ödeme kaydı değildir');
 const counts={green:0,gold:0,orange:0,gray:0};tables.forEach(t=>counts[tableState(t).cl]++);$('table-summary').innerHTML=[['Boş','green'],['Dolu','gold'],['Bekleyen sipariş','orange'],['Kapalı bağlantı','gray']].map(([name,cl])=>'<div class="table-summary-line"><span><i class="mini-dot '+cl+'"></i>'+name+'</span><strong class="'+cl+'">'+counts[cl]+'</strong></div>').join('');
 chart('overview-chart',s);$('nav-count').textContent=num(s.active);$('nav-count').hidden=Number(s.active)===0;document.title=(Number(s.active)+requests.length?'('+(Number(s.active)+requests.length)+') ':'')+BBBrand.name+' · Yönetim Paneli';$('recent-list').innerHTML=orders.length?orders.slice(0,5).map(o=>'<div class="recent-line"><div class="info"><b>Masa '+o.table_no+'</b><small>'+E(time(o.created_at))+' · '+o.items.reduce((a,x)=>a+Number(x.n),0)+' ürün</small></div>'+badge(o.status)+'<strong>'+money(o.total)+'</strong></div>').join(''):empty('Bekleyen sipariş yok.')}
function itemRows(o){return o.items.map(i=>'<div class="item-row"><div><b>'+num(i.n)+' × '+E(i.name)+'</b>'+(i.details?'<span>'+E(i.details)+'</span>':'')+(i.kimin?'<span>Kişi: '+E(i.kimin)+'</span>':'')+(i.promo_id?'<span class="promo-order-label">'+E(i.promo_title||'İndirim')+' · −'+money(Number(i.unit_discount)*Number(i.n))+'</span>':'')+'</div><b class="item-price">'+money(Number(i.n)*Number(i.unit_price))+'</b></div>').join('')}
function notes(o){return o.note||o.payment?'<div class="note-box">'+(o.note?'<div><b>Not:</b> '+E(o.note)+'</div>':'')+(o.payment?'<div>'+E(o.payment)+'</div>':'')+'</div>':''}
function orderCard(o){return '<article class="card order-card" data-state="'+E(o.status)+'"><div class="card-head"><h2>Masa '+o.table_no+'</h2>'+badge(o.status)+'</div><div class="order-time">'+E(time(o.created_at))+' · #'+E(o.id.slice(0,8))+'</div><div class="order-items">'+itemRows(o)+'</div>'+orderStationChips(o.id)+notes(o)+'<footer class="order-footer"><strong>'+money(o.total)+'</strong><div><button data-id="'+E(o.id)+'" data-current="'+E(o.status)+'" data-next="cancelled">İptal</button><button class="primary" data-id="'+E(o.id)+'" data-current="'+E(o.status)+'" data-next="'+next[o.status]+'">'+E(orderActionLabel(o))+'</button></div></footer></article>'}
function renderOrders(force=false){const filtered=orders.filter(o=>!orderFilter||o.status===orderFilter),sig=JSON.stringify([orderFilter,filtered,stationTickets.map(t=>[t.order_id,t.station,t.status])]);if(!force&&lastOrderSig===sig)return;lastOrderSig=sig;const focus=document.activeElement?.dataset?.id;$('order-list').innerHTML=filtered.length?filtered.map(orderCard).join(''):empty('Bu durumda açık sipariş yok.');if(focus)Array.from($('order-list').querySelectorAll('[data-id]')).find(b=>b.dataset.id===focus)?.focus({preventScroll:true})}
$('order-filter').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;orderFilter=b.dataset.filter;document.querySelectorAll('#order-filter button').forEach(x=>x.classList.toggle('selected',x===b));renderOrders(true)};
$('order-list').onclick=async e=>{const b=e.target.closest('[data-next]');if(!b)return;if(b.dataset.next==='cancelled'&&!confirm('Bu sipariş ve hazırlık fişleri iptal edilsin mi?'))return;const ot=stationTickets.filter(x=>x.order_id===b.dataset.id);if(ot.length>1&&['preparing','ready'].includes(b.dataset.next)&&!confirm('Bar ve mutfağın tüm fişleri '+(b.dataset.next==='ready'?'hazır':'hazırlanıyor')+' olarak işaretlensin mi? Bölümleri ayrı yönetmek için Bar ve mutfak ekranını kullanabilirsiniz.'))return;b.disabled=true;try{await update('bb_orders?id=eq.'+b.dataset.id+'&status=eq.'+b.dataset.current,{status:b.dataset.next});if(await refreshLive(true))notice('Sipariş durumu güncellendi.')}catch(e){fail(e);await refreshLive(true)}finally{b.disabled=false}};
function renderTables(force=false){const data=tables.map(t=>[t.table_no,t.active,t.occupied,t.token,tableState(t).p,openBill(t.table_no)?.id,tableRequestLabel(t.table_no)]),sig=JSON.stringify(data);if(!force&&sig===lastTableSig)return;lastTableSig=sig;const focus=document.activeElement?.dataset?.action,focusedTable=document.activeElement?.closest('[data-table]')?.dataset.table;
 $('table-list').innerHTML=tables.length?tables.map(t=>{const st=tableState(t);return '<article class="card table-card '+st.cl+'" data-table="'+t.table_no+'"><div class="card-head"><h2>Masa '+t.table_no+'</h2><span class="table-status '+st.cl+'"><i class="mini-dot"></i>'+E(st.name)+'</span></div><p>'+(st.p?.count?num(st.p.count)+' açık sipariş · '+money(st.p.total):!t.active?'Sipariş bağlantısı kapalı.':t.occupied?'Masa dolu olarak işaretlendi.':'Sipariş almaya hazır.')+'</p>'+requestChips(t.table_no)+'<div class="table-buttons"><button class="primary" data-action="qr">QR kodu göster</button><button data-action="copy">Linki kopyala</button><button data-action="occupied" '+(st.p?.count||st.bill?'disabled':'')+'>'+(t.occupied?'Boş yap':'Dolu yap')+'</button><button data-action="active">'+(t.active?'Bağlantıyı kapat':'Bağlantıyı aç')+'</button><button data-action="rotate" title="Eski QR ve bağlantı geçersiz olur">Linki yenile</button></div></article>'}).join(''):empty('Henüz masa eklenmedi.');
 if(focus&&focusedTable)Array.from($('table-list').querySelectorAll('[data-table]')).find(x=>x.dataset.table===focusedTable)?.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true})
}
$('add-table').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{const n=+$('table-no').value;if(!Number.isInteger(n)||n<1||n>999)throw Error('Geçerli bir masa numarası girin.');if(tables.some(x=>x.table_no===n))throw Error('Bu masa zaten kayıtlı.');await api('bb_tables',{method:'POST',body:{table_no:n},prefer:'return=representation'});$('table-no').value='';selectedTable=n;if(await refreshLive(true))notice('Masa '+n+' oluşturuldu.')}catch(e){fail(e)}finally{b.disabled=false}};
function tableLink(t){const u=new URL(B.link('./'),location.href);u.searchParams.set('masa',t.table_no);u.searchParams.set('k',t.token);return u.href}
$('table-list').onclick=async e=>{const b=e.target.closest('[data-action]');if(!b)return;const t=tables.find(x=>x.table_no===+b.closest('[data-table]').dataset.table);if(!t)return;
 try{if(b.dataset.action==='qr'){showQR(t);return}if(b.dataset.action==='copy'){await navigator.clipboard.writeText(tableLink(t));notice('Masa '+t.table_no+' bağlantısı kopyalandı.');return}let body;
 if(b.dataset.action==='rotate'){if(!confirm('Eski QR kodu ve masa bağlantısı geçersiz olacak. Devam?'))return;body={token:crypto.randomUUID()}}
 if(b.dataset.action==='active'){if(t.active&&tableState(t).p?.count&&!confirm('Masada açık sipariş var. Yeni sipariş bağlantısı kapatılsın mı?'))return;body={active:!t.active}}
 if(b.dataset.action==='occupied'){if(openBill(t.table_no))throw Error('BILL_OPEN');body={occupied:!t.occupied}};
 if(!body)return;b.disabled=true;await update('bb_tables?table_no=eq.'+t.table_no,body);if(await refreshLive(true))notice('Masa '+t.table_no+' güncellendi.')}catch(e){fail(e)}finally{b.disabled=false}
};
function showQR(t){const matrix=BBQR(tableLink(t)),c=$('qr-canvas'),ctx=c.getContext('2d'),m=matrix.length,scale=Math.floor(650/(m+8)),side=(m+8)*scale,x=Math.floor((c.width-side)/2),y=195;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#18191b';ctx.fillRect(0,0,c.width,12);ctx.textAlign='center';ctx.font='bold 29px sans-serif';ctx.fillText(BBBrand.name.toLocaleUpperCase('tr'),c.width/2,76,c.width-90);ctx.font='bold 65px sans-serif';ctx.fillText('MASA '+t.table_no,c.width/2,151);ctx.fillStyle='#0a0a0a';for(let r=0;r<m;r++)for(let j=0;j<m;j++)if(matrix[r][j])ctx.fillRect(x+(j+4)*scale,y+(r+4)*scale,scale,scale);ctx.fillStyle='#18191b';ctx.font='bold 27px sans-serif';ctx.fillText('Menüyü açmak için okutun',c.width/2,875);ctx.font='21px sans-serif';ctx.fillText('Scan to view the menu & order',c.width/2,920);qrTable=t.table_no;$('qr-title').textContent='Masa '+t.table_no+' · QR kodu';$('qr-dialog').showModal()
}
$('qr-close').onclick=()=>$('qr-dialog').close();$('qr-dialog').addEventListener('click',e=>{if(e.target===$('qr-dialog'))$('qr-dialog').close()});$('qr-download').onclick=()=>{$('qr-canvas').toBlob(blob=>{if(!blob)return;download(blob,(B.tenant||'basris-bar')+'-masa-'+qrTable+'.png')},'image/png')};$('qr-print').onclick=()=>{document.body.classList.add('print-qr');window.print();setTimeout(()=>document.body.classList.remove('print-qr'),500)};window.addEventListener('afterprint',()=>document.body.classList.remove('print-qr'));
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function productImage(p){return B.photoURL(p.photo||products.find(x=>x.id===p.id)?.photo)||originalImage(p)}
function originalImage(p){let i=+p.id.slice(1),s=window.SITE;return p.id[0]==='i'?(s?.urunler?.[i]?.kucuk||s?.urunler?.[i]?.resim):s?.atistirma?.[i]?.[5]}
const catalog=BBCatalog({$,E,rpc,ensureSession,epoch:()=>epoch,notice,refresh:refreshSettingsProducts,fallback:originalImage});
const rehearsal=window.setupRehearsal?.({$,E,money:billMoney,go,load:async()=>{
 const [catalogue,active,config]=await Promise.all([rpc('bb_admin_catalog',{op:'list',data:{}}),api('bb_tables?select=table_no,active&order=table_no'),api('bb_settings?id=eq.1&select=orders_enabled')]);
 return {products:catalogue.products,tables:active,live:config[0]?.orders_enabled}
}});
const platform=setupPlatform({$,rpc,epoch:()=>epoch,E});
const identity=setupBrandEditor({rpc,catalog,epoch:()=>epoch,products:()=>products});
function renderSettings(){if(!settings)return;const f=$('settings-form');Object.entries(settings).forEach(([k,v])=>{const el=f.elements.namedItem(k);if(el){if(el.type==='checkbox')el.checked=v;else el.value=el.type==='time'?v.slice(0,5):v}})}
$('settings-form').onsubmit=async e=>{e.preventDefault();if(!settings)return;const f=e.target,b=e.submitter,body={};for(const el of f.elements)if(el.name)body[el.name]=el.type==='checkbox'?el.checked:el.type==='number'?+el.value:el.value;
 const min=s=>+s.slice(0,2)*60+ +s.slice(3,5),from=s=>(min(s)-min(body.opening)+1440)%1440,close=from(body.closing);
 if(!close||from(body.kitchen_cutoff)>close||from(body.bar_cutoff)>close){notice('Kapanış ve son sipariş saatleri açılıştan kapanışa kadar olmalı.',true);return}if(body.happy_rate>0&&(from(body.happy_start)>=from(body.happy_end)||from(body.happy_end)>close)){notice('Happy Hour saatleri çalışma saatleri içinde olmalı.',true);return}
 if(body.orders_enabled&&!settings.orders_enabled&&!confirm('Aktif masa bağlantıları gerçek sipariş kabul edecek. Devam?'))return;b.disabled=true;try{settings=await update('bb_settings?id=eq.1',body);renderLivePill();renderSettings();notice('Ayarlar kaydedildi.')}catch(e){fail(e)}finally{b.disabled=false}
};
function historyParams(){return {p_start:$('history-from').value||null,p_end:$('history-to').value||null,p_status:$('history-status').value,p_query:$('history-query').value.trim(),p_page:historyPage,p_size:historySize}}
async function loadHistory(){if(!session)return;const my=++historySeq,ep=epoch,p=historyParams();if(p.p_start&&p.p_end&&p.p_start>p.p_end){notice('Başlangıç tarihi bitişten sonra olamaz.',true);return}try{const r=await rpc('bb_admin_history',p);if(my!==historySeq||ep!==epoch)return;historyCount=Number(r.count);if(historyPage>0&&r.rows.length===0){historyPage--;return loadHistory()}$('history-list').innerHTML=r.rows.length?r.rows.map(o=>'<details class="history-row"><summary><span class="history-table"><b>Masa '+o.table_no+'</b><small>#'+E(o.id.slice(0,8))+'</small></span><span class="history-date"><small>'+E(time(o.created_at))+'</small></span><span class="history-state">'+badge(o.status)+'</span><strong class="history-total">'+money(o.total)+'</strong><span class="chevron" aria-hidden="true">⌄</span></summary><div class="history-detail">'+itemRows(o)+notes(o)+(o.served_at?'<p class="muted">Servis: '+E(time(o.served_at))+'</p>':'')+'</div></details>').join(''):empty('Filtreye uygun sipariş bulunamadı.');$('history-count').textContent=historyCount?num(historyPage*historySize+1)+'–'+num(Math.min((historyPage+1)*historySize,historyCount))+' / '+num(historyCount)+' sipariş':'0 sipariş';$('history-prev').disabled=historyPage===0;$('history-next').disabled=(historyPage+1)*historySize>=historyCount}catch(e){fail(e)}}
$('history-filters').onsubmit=e=>{e.preventDefault();historyPage=0;loadHistory()};$('history-clear').onclick=()=>{$('history-filters').reset();historyPage=0;loadHistory()};$('history-prev').onclick=()=>{if(historyPage){historyPage--;loadHistory()}};$('history-next').onclick=()=>{if((historyPage+1)*historySize<historyCount){historyPage++;loadHistory()}};
async function loadReport(){if(!session)return;const seq=++reportSeq,ep=epoch,r=range(period);$('export-report').disabled=true;try{const data=await rpc('bb_admin_report',r);if(seq!==reportSeq||ep!==epoch)return;report=data;reportRange=r;renderReport()}catch(e){fail(e)}finally{if(seq===reportSeq)$('export-report').disabled=false}}
function renderReport(){if(!report||!reportRange)return;const r=report;$('report-range').textContent=fmtDay(reportRange.p_start)+' – '+fmtDay(reportRange.p_end)+'.'+reportRange.p_end.slice(0,4);$('report-metrics').innerHTML=metric('Alınan sipariş',num(r.period_orders))+metric('Servis edildi',num(r.period_served))+metric('Servis tutarı',money(r.period_total),'green')+metric('Ortalama sipariş',money(r.period_served?Math.round(r.period_total/r.period_served):0));chart('report-chart',r);$('top-products').innerHTML=r.top_products?.length?r.top_products.map((x,i)=>'<div class="rank-row"><span class="rank">'+(i+1)+'</span><span class="rank-name">'+E(x.name)+'<small>'+num(x.quantity)+' adet</small></span><strong>'+money(x.total)+'</strong></div>').join(''):empty('Bu dönemde servis edilen ürün yok.')}
$('report-period').onclick=e=>{const b=e.target.closest('[data-period]');if(!b)return;period=b.dataset.period;document.querySelectorAll('[data-period]').forEach(x=>x.classList.toggle('selected',x===b));loadReport()};
$('export-report').onclick=()=>{if(!report||!reportRange)return;const csv='\uFEFFTarih;Servis edilen sipariş;Servis tutarı (TRY)\r\n'+report.daily.map(x=>x.day+';'+x.count+';'+x.total).join('\r\n');download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'basris-bar-rapor-'+reportRange.p_start+'-'+reportRange.p_end+'.csv')};
function chime(){if(!audio||audio.state!=='running')return;const t=audio.currentTime;[740,990].forEach((hz,i)=>{const oscillator=audio.createOscillator(),g=audio.createGain(),at=t+i*.14;oscillator.type='sine';oscillator.frequency.value=hz;oscillator.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.14,at+.018);g.gain.exponentialRampToValueAtTime(.0001,at+.23);oscillator.start(at);oscillator.stop(at+.25)})}
function playSound(){if(soundEnabled)try{chime()}catch{}}
$('sound').onclick=async()=>{try{if(soundEnabled){soundEnabled=false}else{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Bu tarayıcı sesli uyarıyı desteklemiyor.');audio=audio||new AC();await audio.resume();soundEnabled=true;chime()}$('sound').setAttribute('aria-pressed',String(soundEnabled));$('sound').querySelector('span').textContent=soundEnabled?'Ses açık':'Sesi aç';notice(soundEnabled?'Sipariş ve masa çağrısı sesi etkin.':'Sipariş ve masa çağrısı sesi kapatıldı.')}catch(e){fail(e)}};

// v1.9: inventory stays inside the authenticated admin session.
let inventory=null,invSeq=0,invLast=0,invReady=false,invPending=false,invProduct='',invVariant='',invMaterialCtx=null,invStockCtx=null,invRecipeCtx=null;
const invMoney=(n,dp=2)=>n==null?'—':Number(n).toLocaleString('tr-TR',{minimumFractionDigits:dp===2?2:0,maximumFractionDigits:dp})+' ₺';
const invNum=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:3});
const invMat=id=>inventory?.materials.find(x=>x.id===id);
const invProd=id=>inventory?.products.find(x=>x.id===id);
const invRec=(p,v)=>inventory?.recipes.find(x=>x.product_id===p&&x.variant===v);
const invReason={receive:'Alış / giriş',waste:'Fire',remove:'Çıkış',count:'Sayım',service:'Servis'};
const invErr=e=>({INVENTORY_INVALID:'Girdiğiniz değerleri kontrol edin.',INVENTORY_CHANGED:'Kayıt başka bir işlemle değişti. Paneli yenileyip yeniden açın.',INVENTORY_DUPLICATE:'Bu isim veya malzeme zaten kayıtlı. Tekrarlanan satırı kontrol edin.',INVENTORY_UNIT:'Ölçü birimi değiştirilemez.'})[e.message]||friendly(e);
function resetInventory(){copySources=[];$('inv-source').replaceChildren();invSeq++;inventory=null;invLast=0;invReady=false;invPending=false;invProduct='';invVariant='';invMaterialCtx=null;invStockCtx=null;invRecipeCtx=null;for(const id of ['inv-material-dialog','inv-stock-dialog','inv-recipe-dialog'])if($(id).open)$(id).close();for(const id of ['inv-metrics','inv-materials','inv-recipe','inv-week-metrics','inv-missing','inv-moves'])$(id).replaceChildren()}
async function loadInventory(force=false){
 if(!session||invPending||(!force&&Date.now()-invLast<25000))return;
 const seq=++invSeq,ep=epoch;invLast=Date.now();
 if(!inventory)$('inv-status').textContent='Stok bilgileri yükleniyor…';
 try{const x=await rpc('bb_admin_inventory',{});if(seq!==invSeq||ep!==epoch)return;inventory=x;invReady=true;$('inv-status').textContent='Güncel · '+new Date().toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});renderInventory()}
 catch(e){if(seq!==invSeq||ep!==epoch)return;invReady=false;$('inv-status').textContent='Stok bağlantısı kesildi. Yenile düğmesiyle yeniden deneyin.';renderInventory()}
}
function invState(m){return +m.qty<0?['negative','Sayım farkı']:+m.qty===0?['negative','Tükendi']:+m.qty<=+m.low_qty?['low','Kritik']:['ok','Yeterli']}
function invRecipeCost(lines){if(!lines?.length)return null;let c=0;for(const l of lines){const m=invMat(l.material_id),q=Number(l.qty);if(!m||m.unit_cost==null||!Number.isFinite(q)||q<=0)return null;c+=q*Number(m.unit_cost)}return c}
function renderInventory(){
 $('inv-add').disabled=!invReady||invPending;$('inv-recipe-edit').disabled=!invReady||invPending||!inventory?.materials.length;$('inv-variant-add').disabled=$('inv-recipe-edit').disabled;$('inv-export').disabled=!invReady||!inventory?.moves.length;
 if(!inventory){$('inv-materials').innerHTML=empty('Stok bilgisi henüz alınamadı.');$('inv-recipe').innerHTML=empty('Reçete bilgisi bekleniyor.');return}
 const ms=inventory.materials,low=ms.filter(m=>invState(m)[0]!=='ok').length,known=ms.filter(m=>m.unit_cost!=null&&+m.qty>=0),unknown=ms.filter(m=>m.unit_cost==null).length,neg=ms.filter(m=>+m.qty<0).length,baseCount=inventory.products.filter(p=>invRec(p.id,'')).length;
 const value=known.reduce((s,m)=>s+Number(m.qty)*Number(m.unit_cost),0);
 $('inv-metrics').innerHTML=metric('Malzeme çeşitleri',num(ms.length),'','Tanımlanan stoklar')+metric('Kritik stok',num(low),low?'gold':'',neg?neg+' sayım farkı':'Eşik altı veya tükenen')+metric('Standart reçeteler',baseCount+' / '+inventory.products.length,'','Ürün kapsamı')+metric('Bilinen stok değeri',known.length?invMoney(value):'—','green',unknown+' maliyeti bilinmiyor'+(neg?' · '+neg+' negatif bakiye hariç':''));
 const pv=$('inv-product');if(!inventory.products.some(p=>p.id===invProduct))invProduct=inventory.products[0]?.id||'';
 pv.innerHTML=inventory.products.map(p=>'<option value="'+E(p.id)+'">'+E(p.name)+(invRec(p.id,'')?'':' · reçete yok')+'</option>').join('');pv.value=invProduct;
 renderInvMaterials();renderInvRecipe();renderInvWeek();renderInvMoves();
}
function renderInvMaterials(){if(!inventory)return;const q=$('inv-search').value.trim().toLocaleLowerCase('tr-TR'),f=$('inv-filter').value,ms=inventory.materials.filter(m=>(m.name+' '+m.category).toLocaleLowerCase('tr-TR').includes(q)&&(f==='all'||(f==='low'&&invState(m)[0]!=='ok')||(f==='unknown'&&m.unit_cost==null)));$('inv-materials').innerHTML=ms.length?ms.map(m=>{
 const [cl,label]=invState(m),level=+m.low_qty>0?Math.max(0,Math.min(100,+m.qty/(+m.low_qty*2)*100)):+m.qty>0?100:0;
 return '<div class="inv-material" data-material="'+E(m.id)+'"><div class="inv-mname"><div class="inv-letter" aria-hidden="true">'+E(m.name.slice(0,1).toLocaleUpperCase('tr-TR'))+'</div><div><b>'+E(m.name)+'</b><small>'+E(m.category||m.unit)+' · '+(m.unit_cost==null?'Maliyet bilinmiyor':invMoney(m.unit_cost,6)+' / '+E(m.unit))+'</small></div></div><div class="inv-balance"><b>'+invNum(m.qty)+' '+E(m.unit)+'</b><div class="inv-progress '+cl+'"><i style="width:'+level+'%"></i></div><small>Eşik '+invNum(m.low_qty)+' '+E(m.unit)+'</small></div><span class="inv-chip '+cl+'">'+label+'</span><div class="inv-row-actions"><button data-inv-act="stock" '+(!invReady||invPending?'disabled':'')+'>Stok gir</button><button data-inv-act="edit" aria-label="'+E(m.name)+' düzenle" title="Düzenle" '+(!invReady||invPending?'disabled':'')+'>✎</button></div></div>'
 }).join(''):empty(inventory.materials.length?'Filtreye uygun malzeme yok.':'Henüz malzeme eklenmedi. + Malzeme ekle ile başlayın.')}
function renderInvRecipe(){if(!inventory)return;const p=invProd(invProduct),select=$('inv-variant');if(!p){$('inv-recipe').innerHTML=empty('Ürün bulunamadı.');return}
 const variants=inventory.recipes.filter(r=>r.product_id===p.id&&r.variant!=='').map(r=>r.variant);if(invVariant&&!variants.includes(invVariant))invVariant='';
 select.innerHTML='<option value="">Standart reçete</option>'+variants.map(v=>'<option value="'+E(v)+'">'+E(v)+'</option>').join('');select.value=invVariant;
 const r=invRec(p.id,invVariant),c=invRecipeCost(r?.lines),contrib=c===null?null:+p.price-c,margin=c===null?null:contrib/+p.price*100;
 $('inv-recipe').innerHTML='<div class="inv-product-head">'+(productImage(p)?'<img src="'+E(productImage(p))+'" alt="">':'')+'<div><b>'+E(p.name)+'</b><small>'+E(invVariant||p.standard||'Standart porsiyon')+'</small><strong>'+invMoney(p.price)+'</strong><small>Menü baz fiyatı</small></div></div>'+(r?.lines.length?r.lines.map(l=>{const m=invMat(l.material_id);return '<div class="inv-cost-row"><span>'+E(m?.name||'Malzeme')+'<small>'+invNum(l.qty)+' '+E(m?.unit||'')+'</small></span><strong>'+invMoney(m?.unit_cost==null?null:+m.unit_cost*+l.qty)+'</strong></div>'}).join(''):empty('Bu reçete henüz tanımlanmadı.'))+
 '<div class="inv-cost-total"><div class="inv-cost-row"><span>Malzeme maliyeti</span><strong>'+invMoney(c)+'</strong></div><div class="inv-cost-row"><span>Menü baz fiyatına göre katkı</span><strong class="'+(contrib!=null&&contrib<0?'inv-red':'inv-gold')+'">'+invMoney(contrib)+'</strong></div>'+(margin!==null?'<div class="inv-progress '+(margin<0?'negative':'ok')+'"><i style="width:'+Math.max(0,Math.min(100,margin))+'%"></i></div><small class="muted">Katkı oranı '+invNum(margin)+'%</small>':'<small class="muted">Reçete ve tüm alış maliyetleri gereklidir.</small>')+'</div>'+(r?.fallback?'<p class="inv-chip low">Seçeneklerde tahmini baz reçete açık</p>':'');
}
function renderInvWeek(){const w=inventory.week,known=+w.known;
 $('inv-week-metrics').innerHTML=metric('İzlenen servis satırı',num(w.lines),'','Son 7 gün')+metric('Maliyeti bilinen satış',known?invMoney(w.known_sales):'—')+metric('Bilinen malzeme maliyeti',known?invMoney(w.cost):'—','gold')+metric('Bilinen brüt katkı',known?invMoney(+w.known_sales- +w.cost):'—','green');
 $('inv-coverage').textContent=+w.lines?'Maliyet kapsamı: '+known+' / '+w.lines+' satır. '+w.unknown+' bilinmeyen · '+w.estimated+' baz reçete tahmini. Bu tutar net kâr değildir.':'Henüz bu sürümde servis kaydı yok. Geçmiş siparişler yeniden hesaplanmaz.';
 const seen=new Set(),miss=inventory.missing.filter(x=>{const k=x.product_id+'|'+x.details+'|'+x.missing_reason;if(seen.has(k))return false;seen.add(k);return true});
 $('inv-missing').innerHTML=miss.length?'<h3 class="inv-subheading">Maliyeti eksik sipariş seçenekleri</h3>'+miss.map((x,i)=>'<div class="inv-missing-row"><div><b>'+E(x.product_name)+'</b><small>'+E(x.details||'Standart')+' · '+(x.missing_reason==='recipe'?'Reçete eksik':'Alış maliyeti eksik')+'</small></div><button data-inv-missing="'+i+'" '+(!invReady||!inventory.materials.length?'disabled':'')+'>'+ (x.missing_reason==='recipe'?'Reçete tanımla':'Reçeteyi aç')+'</button></div>').join(''):'';
 $('inv-missing').onclick=e=>{const b=e.target.closest('[data-inv-missing]');if(!b)return;const x=miss[+b.dataset.invMissing],p=invProd(x.product_id);if(!p)return;const v=x.details===p.standard?'':x.details;if(x.match_type==='estimate'&&x.missing_reason==='cost')openRecipe(p.id,'');else openRecipe(p.id,v)};
}
function renderInvMoves(){const rows=inventory.moves;$('inv-moves').innerHTML=rows.length?rows.map(x=>'<div class="inv-move"><div><b>'+E(x.name)+'</b><small>'+E(invReason[x.reason]||x.reason)+' · '+E(time(x.created_at))+(x.note?' · '+E(x.note):'')+'</small></div><strong class="'+(+x.delta<0?'inv-red':'inv-green')+'">'+(+x.delta>0?'+':'')+invNum(x.delta)+' '+E(x.unit)+'</strong><span>'+invNum(x.balance)+' '+E(x.unit)+'<small>Kalan</small></span></div>').join(''):empty('Henüz stok hareketi yok.')}
$('inv-search').oninput=renderInvMaterials;$('inv-filter').onchange=renderInvMaterials;
$('inv-product').onchange=e=>{invProduct=e.target.value;invVariant='';renderInvRecipe()};
$('inv-variant').onchange=e=>{invVariant=e.target.value;renderInvRecipe()};
function invFormError(form,msg){form.querySelector('.inv-error').textContent=msg}
function invOpen(id){const d=$(id);invFormError(d.querySelector('form'),'');d.showModal()}
async function invSubmit(form,action,data,dialog,success){
 if(!invReady||invPending){invFormError(form,'Bağlantıyı yenileyin.');return}
 const ep=epoch;invPending=true;invSeq++;const b=form.querySelector('[type=submit]');b.disabled=true;invFormError(form,'');
 try{await rpc('bb_admin_inventory_action',{p_action:action,p_data:data});if(ep!==epoch)return;if($(dialog).open)$(dialog).close();notice(success)}
 catch(e){if(ep===epoch)invFormError(form,invErr(e));return}
 finally{if(ep===epoch){invPending=false;b.disabled=false;await loadInventory(true)}}
}
for(const b of document.querySelectorAll('[data-inv-close]'))b.onclick=()=>{if(!invPending)$(b.dataset.invClose).close()};
for(const id of ['inv-material-dialog','inv-stock-dialog','inv-recipe-dialog'])$(id).addEventListener('cancel',e=>{if(invPending)e.preventDefault()});
function openMaterial(m){if(!invReady||invPending)return;invMaterialCtx=m;const f=$('inv-material-form');f.reset();$('inv-material-title').textContent=m?'Malzemeyi düzenle':'Malzeme ekle';f.elements.unit.disabled=!!m;if(m)for(const k of ['name','category','unit','low_qty','unit_cost'])f.elements[k].value=m[k]??'';invOpen('inv-material-dialog')}
$('inv-add').onclick=()=>openMaterial(null);
$('inv-materials').onclick=e=>{const b=e.target.closest('[data-inv-act]');if(!b)return;const m=invMat(b.closest('[data-material]').dataset.material);if(m)b.dataset.invAct==='edit'?openMaterial(m):openStock(m)};
$('inv-material-form').onsubmit=e=>{e.preventDefault();const f=e.target,x=f.elements;invSubmit(f,'material_save',{id:invMaterialCtx?.id||null,rev:invMaterialCtx?.rev||null,name:x.name.value.trim(),category:x.category.value.trim(),unit:x.unit.value,low_qty:x.low_qty.value,unit_cost:x.unit_cost.value||null},'inv-material-dialog','Malzeme kaydedildi.')};
function openStock(m){if(!invReady||invPending)return;invStockCtx={m:{...m},intent:null};const f=$('inv-stock-form');f.reset();$('inv-stock-name').textContent=m.name;$('inv-stock-balance').textContent=invNum(m.qty)+' '+m.unit;stockPreview();invOpen('inv-stock-dialog')}
function stockPreview(){if(!invStockCtx)return;const m=invStockCtx.m,f=$('inv-stock-form'),r=f.elements.reason.value,q=f.elements.qty,t=f.elements.total_cost,receive=r==='receive';$('inv-qty-label').textContent=(r==='count'?'Sayılan bakiye':'Miktar')+' ('+m.unit+')';q.min=r==='count'?'0':'0.001';$('inv-purchase-label').hidden=!receive;t.disabled=!receive;const text=q.value===''?'':('Yeni bakiye: '+invNum(r==='count'?+q.value:+m.qty+(receive?+q.value:-q.value))+' '+m.unit+(receive&&+q.value>0&&t.value!==''?' · Birim alış: '+invMoney(+t.value/+q.value,6)+' / '+m.unit:''));$('inv-stock-preview').textContent=text+(r==='count'?' · Sayım var olan bakiyenin yerini alır.':'')}
$('inv-stock-form').oninput=stockPreview;
$('inv-stock-form').onsubmit=e=>{e.preventDefault();const f=e.target,x=f.elements,ctx=invStockCtx;if(!ctx)return;const data={id:ctx.m.id,rev:ctx.m.rev,reason:x.reason.value,qty:x.qty.value,total_cost:x.reason.value==='receive'?x.total_cost.value||null:null,note:x.note.value.trim()};const key=JSON.stringify(data);if(ctx.intent?.key!==key)ctx.intent={key,id:crypto.randomUUID()};data.request_id=ctx.intent.id;invSubmit(f,'stock',data,'inv-stock-dialog','Stok hareketi kaydedildi.')};
function invLine(l={material_id:'',qty:''}){const row=document.createElement('div');row.className='inv-edit-line';row.innerHTML='<label>Malzeme<select class="inv-line-material" required><option value="">Seçin</option>'+inventory.materials.map(m=>'<option value="'+E(m.id)+'">'+E(m.name)+' ('+E(m.unit)+')</option>').join('')+'</select></label><label>Miktar<input class="inv-line-qty" type="number" min="0.001" max="1000000" step="0.001" required inputmode="decimal"></label><button type="button" data-remove-line aria-label="Malzemeyi kaldır">×</button><small class="inv-line-cost"></small>';row.querySelector('select').value=l.material_id??'';row.querySelector('input').value=l.qty??'';$('inv-recipe-lines').append(row);recipeEstimate()}
function readInvLines(){return [...$('inv-recipe-lines').querySelectorAll('.inv-edit-line')].map(el=>({material_id:el.querySelector('select').value,qty:el.querySelector('input').value}))}
function recipeEstimate(){
 const lines=readInvLines();
 $('inv-recipe-estimate').querySelector('strong').textContent=invMoney(invRecipeCost(lines));
 [...$('inv-recipe-lines').children].forEach((el,i)=>{
  const l=lines[i],m=invMat(l.material_id),cost=invRecipeCost([l]);
  el.querySelector('.inv-line-cost').textContent=!m?'':m.unit_cost==null?'Birim maliyeti eksik':invMoney(m.unit_cost,4)+' / '+m.unit+' · Satır toplamı '+invMoney(cost);
 });
}
let copySources=[];
function recipeSources(){
 copySources=inventory.recipes.filter(r=>r.lines?.length&&invProd(r.product_id));
 $('inv-source').innerHTML=copySources.map((r,i)=>'<option value="'+i+'">'+E(invProd(r.product_id).name+' · '+(r.variant||'Standart'))+'</option>').join('');
 $('inv-copy').ontoggle=()=>{$('inv-factor').disabled=!$('inv-copy').open};
 $('inv-factor').disabled=true;
 $('inv-copy').open=false;$('inv-copy').hidden=!copySources.length;
 const preferred=copySources.findIndex(r=>r.product_id===invRecipeCtx.pid&&!r.variant);
 if(preferred>=0)$('inv-source').selectedIndex=preferred;
}
$('inv-use').onclick=()=>{
 const f=$('inv-recipe-form'),r=copySources[$('inv-source').selectedIndex],factor=$('inv-factor').valueAsNumber;
 if(!r||invPending||!invReady)return;
 if(!$('inv-factor').reportValidity()||!(factor>0)){invFormError(f,'Geçerli bir çarpan girin.');return}
 const next=r.lines.map(l=>({material_id:l.material_id,qty:Math.round(Number(l.qty)*factor*1000)/1000}));
 if(next.some(l=>!invMat(l.material_id)||!(l.qty>=.001&&l.qty<=1000000))){invFormError(f,'Malzeme veya miktar geçersiz. Çarpanı kontrol edin.');return}
 if(readInvLines().some(l=>l.material_id||l.qty)&&!confirm('Formdaki malzemeler değiştirilsin mi? Kaydedene kadar reçete değişmez.'))return;
 $('inv-recipe-lines').replaceChildren();next.forEach(invLine);$('inv-copy').open=false;invFormError(f,'');recipeEstimate();
};
function openRecipe(pid,variant='',custom=false){if(!invReady||invPending||!inventory.materials.length)return;const p=invProd(pid);if(!p)return;const r=custom?null:invRec(pid,variant),f=$('inv-recipe-form');invRecipeCtx={pid,variant,rev:r?.rev||0,custom};f.reset();recipeSources();$('inv-recipe-title').textContent=r?'Reçeteyi düzenle':'Reçete oluştur';$('inv-recipe-name').textContent=p.name;$('inv-variant-label').hidden=!custom&&!variant;f.elements.variant.value=variant;f.elements.variant.readOnly=!custom||!!r;f.elements.variant.required=custom||!!variant;$('inv-variant-help').textContent=custom||variant?'Sipariş seçenekleriyle birebir aynı olmalıdır. Eksik reçeteler listesinden otomatik doldurabilirsiniz.':'Standart: '+(p.standard||'Seçeneksiz ürün');$('inv-fallback-label').hidden=custom||!!variant;f.elements.fallback.checked=!!r?.fallback;$('inv-recipe-lines').replaceChildren();(r?.lines?.length?r.lines:[{}]).forEach(invLine);$('inv-recipe-delete').hidden=!r;$('inv-recipe-delete').disabled=!r;recipeEstimate();invOpen('inv-recipe-dialog')}
$('inv-recipe-edit').onclick=()=>openRecipe(invProduct,invVariant);
$('inv-variant-add').onclick=()=>openRecipe(invProduct,'',true);
$('inv-line-add').onclick=()=>{if($('inv-recipe-lines').children.length<60)invLine()};
$('inv-recipe-lines').onclick=e=>{const b=e.target.closest('[data-remove-line]');if(b){b.closest('.inv-edit-line').remove();recipeEstimate()}};
$('inv-recipe-lines').oninput=recipeEstimate;$('inv-recipe-lines').onchange=recipeEstimate;
$('inv-recipe-form').onsubmit=e=>{e.preventDefault();const f=e.target,ctx=invRecipeCtx,lines=readInvLines();if(!lines.length){invFormError(f,'En az bir malzeme ekleyin.');return}if(new Set(lines.map(l=>l.material_id)).size!==lines.length){invFormError(f,'Aynı malzeme bir reçetede yalnızca bir kez yer alabilir.');return}const v=ctx.custom?f.elements.variant.value.trim():ctx.variant,p=invProd(ctx.pid);if(ctx.custom&&(!v||v===p.standard)){invFormError(f,'Bu seçenek standart reçetedir; standart reçeteyi düzenleyin.');return}if(ctx.custom&&invRec(ctx.pid,v)){invFormError(f,'Bu seçenek zaten tanımlı. Panelden mevcut reçeteyi seçin.');return}invProduct=ctx.pid;invVariant=v;invSubmit(f,'recipe_save',{product_id:ctx.pid,variant:v,rev:ctx.rev,fallback:v===''&&f.elements.fallback.checked,lines},'inv-recipe-dialog','Reçete kaydedildi.')};
$('inv-recipe-delete').onclick=()=>{const ctx=invRecipeCtx;if(!ctx||!ctx.rev||!confirm('Bu reçete kaldırılsın mı? Geçmiş maliyet kayıtları değişmez.'))return;invProduct=ctx.pid;invVariant='';invSubmit($('inv-recipe-form'),'recipe_save',{product_id:ctx.pid,variant:ctx.variant,rev:ctx.rev,fallback:false,lines:[]},'inv-recipe-dialog','Reçete kaldırıldı.')};
$('inv-export').onclick=()=>{if(!inventory?.moves.length)return;const cell=x=>{let s=String(x??'');if(/^[=+\-@\t\r]/.test(s)&&typeof x!=='number')s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const rows=[['Tarih','Malzeme','İşlem','Miktar','Birim','Kalan','Birim maliyet (TRY)','Not'],...inventory.moves.map(x=>[time(x.created_at),x.name,invReason[x.reason],+x.delta,x.unit,+x.balance,x.unit_cost==null?'':+x.unit_cost,x.note])];download(new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'basris-bar-stok-hareketleri.csv')};


// Admin-only staffing management; existing administrator allowlist cannot be changed here.
let staffData=null,staffSeq=0,staffLast=0,staffReady=false,staffBusy=false,staffContext=null;
const staffRoles={admin:'Yönetici',waiter:'Garson',bar:'Barmen',kitchen:'Mutfak'},staffEvents={staff_add:'Personel eklendi',staff_edit:'Yetkiler güncellendi',shift_in:'Vardiya başladı',shift_out:'Vardiya bitti',station_start:'Hazırlamaya başladı',station_ready:'Hazır işaretledi',served:'Servis kaydetti',request_resolved:'Çağrıyı tamamladı',payment:'Ödeme kaydetti',bill_closed:'Adisyonu kapattı'};
const staffHints={waiter:'Yalnızca atanmış masalar: sipariş, çağrı, servis ve alınmış ödeme kaydı.',bar:'Sadece bar hazırlık fişleri: hazırlamaya başla / hazır.',kitchen:'Sadece mutfak hazırlık fişleri: hazırlamaya başla / hazır.'};
function resetStaffAdmin(){staffSeq++;staffData=null;staffLast=0;staffReady=false;staffBusy=false;staffContext=null;if($('staff-dialog').open)$('staff-dialog').close();for(const id of ['staff-metrics','staff-members','staff-activity'])$(id).replaceChildren()}
async function loadStaffAdmin(force=false){
 if(!session||staffBusy||(!force&&Date.now()-staffLast<25000))return;const seq=++staffSeq,ep=epoch;staffLast=Date.now();if(!staffData)$('staff-status').textContent='Ekip bilgileri yükleniyor…';
 try{const d=await rpc('bb_admin_staff_dashboard',{});if(ep!==epoch||seq!==staffSeq)return;staffData=d;staffReady=true;$('staff-status').textContent='Güncel · '+new Date().toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});renderStaffAdmin()}
 catch(e){if(ep!==epoch||seq!==staffSeq)return;staffReady=false;$('staff-status').textContent='Personel bilgisi alınamadı. Yenile düğmesini kullanın.';renderStaffAdmin()}
}
function staffMemberStatus(m){return !m.active?['disabled','Kapalı']:m.banned?['disabled','Hesap engelli']:!m.confirmed?['pending','E-posta onayı bekliyor']:m.shift_started?['on','Vardiyada']:['on','Erişim açık']}
function renderStaffAdmin(){ $('staff-add').disabled=!staffReady||staffBusy;if(!staffData){$('staff-members').innerHTML=empty('Ekip bilgisi bekleniyor.');return}
 const ms=staffData.members,active=ms.filter(m=>m.active&&m.confirmed&&!m.banned),shifts=active.filter(m=>m.shift_started),pending=ms.filter(m=>m.active&&!m.confirmed);
 $('staff-metrics').innerHTML=metric('Toplam ekip',num(ms.length+Number(staffData.admin_count)),'',num(staffData.admin_count)+' yönetici')+metric('Aktif vardiya',num(shifts.length),'green',num(active.length)+' erişimi açık')+metric('Bugünkü işlemler',num(staffData.today_actions),'','Kullanıcı bazında')+metric('Hesap onayı bekleyen',num(pending.length),'gold','E-posta doğrulaması');
 renderStaffMembers();$('staff-activity').innerHTML=staffData.activity.length?staffData.activity.map(a=>'<div class="staff-event"><div><b>'+E(a.actor_name)+'</b><small>'+E(staffRoles[a.role]||a.role)+' · '+E(time(a.created_at))+'</small></div><div><b>'+E(staffEvents[a.event]||a.event)+'</b><small>'+(a.table_no!=null?'Masa '+E(a.table_no)+' · ':'')+E(a.detail||'')+'</small></div></div>').join(''):empty('Henüz personel işlemi yok.');
}
function renderStaffMembers(){if(!staffData)return;const r=$('staff-filter').value,m=staffData.members.filter(x=>!r||x.role===r),rows=m.map(x=>{const [cl,label]=staffMemberStatus(x);return '<div class="staff-member" data-staff-id="'+E(x.user_id)+'"><div class="staff-member-name"><span class="staff-avatar">'+E(x.name.slice(0,2).toLocaleUpperCase('tr-TR'))+'</span><div><b>'+E(x.name)+'</b><small>'+E(x.email||'')+'</small><small>'+(x.role==='waiter'?(x.tables.length?'Masalar: '+x.tables.map(E).join(', '):'Masa atanmamış'):x.shift_started?'Başlangıç: '+E(time(x.shift_started)):'')+'</small></div></div><span class="staff-role '+E(x.role)+'">'+E(staffRoles[x.role])+'</span><span class="staff-state '+cl+'">'+label+'</span><button data-staff-edit '+(!staffReady||staffBusy?'disabled':'')+'>Yetkiler</button></div>'});
 if(!r)rows.unshift('<div class="staff-member staff-protected"><div class="staff-member-name"><span class="staff-avatar gold">Y</span><div><b>Yönetici</b><small>'+num(staffData.admin_count)+' korunan hesap</small></div></div><span class="staff-role admin">Yönetici</span><span class="staff-state on">Aktif</span><span class="muted">Korunan</span></div>');
 $('staff-members').innerHTML=rows.length?rows.join(''):empty('Bu rolde personel yok.');
}
$('staff-filter').onchange=renderStaffMembers;
function staffRoleChange(){const f=$('staff-form'),r=f.elements.role.value;$('staff-role-hint').textContent=staffHints[r];$('staff-table-box').hidden=r!=='waiter';}
function openStaff(m){if(!staffReady||staffBusy)return;staffContext=m;const f=$('staff-form');f.reset();$('staff-dialog-title').textContent=m?'Yetkileri düzenle':'Personel ekle';$('staff-account-help').hidden=!!m;f.elements.email.readOnly=!!m;f.elements.email.value=m?.email||'';f.elements.name.value=m?.name||'';f.elements.role.value=m?.role||'waiter';f.elements.active.checked=m?m.active:true;
 $('staff-table-select').innerHTML=staffData.tables.length?staffData.tables.map(t=>'<label class="staff-table-check"><input type="checkbox" value="'+E(t.table_no)+'" '+(m?.tables?.includes(t.table_no)?'checked':'')+'><span>Masa '+E(t.table_no)+(t.active?'':' · kapalı')+'</span></label>').join(''):empty('Henüz masa yok. Masalar & adisyon bölümünden ekleyin.');
 staffRoleChange();$('staff-form-error').textContent='';$('staff-dialog').showModal()
}
$('staff-add').onclick=()=>openStaff(null);$('staff-members').onclick=e=>{const b=e.target.closest('[data-staff-edit]');if(b){const m=staffData?.members.find(x=>x.user_id===b.closest('[data-staff-id]').dataset.staffId);if(m)openStaff(m)}};
$('staff-form').elements.role.onchange=staffRoleChange;
for(const id of ['staff-close','staff-cancel'])$(id).onclick=()=>{if(!staffBusy)$('staff-dialog').close()};$('staff-dialog').addEventListener('cancel',e=>{if(staffBusy)e.preventDefault()});
$('staff-form').onsubmit=async e=>{e.preventDefault();if(!staffReady||staffBusy)return;const f=e.target,x=f.elements,b=e.submitter,m=staffContext,ep=epoch,role=x.role.value,active=x.active.checked,tables=role==='waiter'?[...$('staff-table-select').querySelectorAll('input:checked')].map(x=>+x.value):[];
 if(m&&(m.role!==role||m.active&&!active)&&!confirm('Personelin erişimi hemen değişecek. Açık vardiyası varsa kapatılacak. Devam edilsin mi?'))return;
 const data={user_id:m?.user_id||null,rev:m?.rev||null,email:x.email.value.trim(),name:x.name.value.trim(),role,active,tables};
 staffBusy=true;staffSeq++;b.disabled=true;$('staff-form-error').textContent='';
 try{await rpc('bb_admin_staff_save',{p_data:data});if(ep!==epoch)return;$('staff-dialog').close();notice('Personel yetkileri kaydedildi.')}
 catch(err){if(ep===epoch)$('staff-form-error').textContent=({STAFF_ACCOUNT_NOT_FOUND:'Bu e-posta için Supabase Authentication hesabı bulunamadı. Önce hesabı oluşturun.',STAFF_ADMIN_PROTECTED:'Yönetici hesabının yetkileri bu ekrandan değiştirilemez.',STAFF_EXISTS:'Bu hesap zaten personel listesinde.',STAFF_INVALID:'Adı, rolü ve masa seçimini kontrol edin.',STAFF_CHANGED:'Yetkiler başka bir cihazda değişmiş. Pencereyi kapatıp yenileyin.'})[err.message]||friendly(err)}
 finally{if(ep===epoch){staffBusy=false;b.disabled=false;await loadStaffAdmin(true)}}
};

// v2.0 read-only smart sales analytics
let anaData=null,anaSeq=0,anaLast=0,anaLoading=false,anaPeriod='week',anaChartMode='sales',anaHourMode='orders',anaRange=null;
const anaCurrency=x=>x==null?'—':Number(x).toLocaleString('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:2,minimumFractionDigits:2});
const anaNumber=x=>x==null?'—':Number(x).toLocaleString('tr-TR',{maximumFractionDigits:2});
const anaPct=x=>x==null?'—':'%'+anaNumber(x);
const anaDate=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4);
const anaRangeLabel=(a,b)=>a===b?anaDate(a):anaDate(a)+' – '+anaDate(b);
const anaHour=h=>String(h).padStart(2,'0')+':00';
const anaFmt=(x,mode)=>mode==='served'||mode==='orders'?anaNumber(x):anaCurrency(x);
function anaDelta(a,b){if(a==null||b==null||Number(b)===0)return a!=null&&Number(a)>0?'Önceki dönem için karşılaştırma yok':'Karşılaştırma yok';const p=(Number(a)-Number(b))/Number(b)*100;return (p>0?'+':'')+anaNumber(p)+'% önceki döneme göre'}
function anaSetState(msg,error=false){$('ana-error').textContent=msg||'';$('ana-error').hidden=!error;$('ana-sync').textContent=error?'Veri yenilenemedi':msg||''}
function resetAnalytics(){anaSeq++;anaData=null;anaLast=0;anaLoading=false;anaPeriod='week';anaRange=null;anaChartMode='sales';anaHourMode='orders';$('ana-content').hidden=true;$('ana-export').disabled=true;$('ana-range').textContent='';anaSetState('');for(const id of ['ana-metrics','ana-ledger','ana-trend','ana-daily-data','ana-cost','ana-hourly','ana-hour-summary','ana-hour-data','ana-categories','ana-best','ana-least','ana-insights','ana-products','ana-stock','ana-product-count'])$(id).replaceChildren();$('ana-search').value='';$('ana-category').innerHTML='<option value="">Tümü</option>';$('ana-filter').value='all';$('ana-sort').value='units';anaSelectButtons('ana-presets','anaPeriod','week');anaSelectButtons('ana-trend-mode','anaChart','sales');anaSelectButtons('ana-hour-mode','anaHour','orders');$('ana-date-form').hidden=true}
function anaSelectButtons(id,key,value){$(id).querySelectorAll('button').forEach(b=>{const yes=b.dataset[key]===value;b.classList.toggle('selected',yes);b.setAttribute('aria-pressed',String(yes))})}
function anaParams(){const d=isoDay();if(anaPeriod==='custom')return anaRange;if(anaPeriod==='30'||anaPeriod==='90')return {p_start:daysBefore(d,+anaPeriod-1),p_end:d};return range(anaPeriod)}
function anaValidate(p){return p&&/^\d{4}-\d{2}-\d{2}$/.test(p.p_start)&&/^\d{4}-\d{2}-\d{2}$/.test(p.p_end)&&p.p_start>='2000-01-01'&&p.p_end>=p.p_start&&p.p_end<=isoDay()&&(Date.parse(p.p_end)-Date.parse(p.p_start))/86400000<93}
async function loadAnalytics(force=false){
 if(!session||(!force&&(anaLoading||Date.now()-anaLast<60000)))return;
 const p=anaParams();if(!anaValidate(p)){anaSeq++;anaData=null;anaLoading=false;anaLast=Date.now();$('ana-content').hidden=true;$('ana-export').disabled=true;anaSetState('Geçerli bir tarih aralığı seçin (en fazla 93 gün, gelecek tarih seçilemez).',true);return}
 const seq=++anaSeq,ep=epoch;anaLast=Date.now();anaLoading=true;const changed=!anaData||anaData.start!==p.p_start||anaData.end!==p.p_end;
 if(changed){anaData=null;$('ana-content').hidden=true}
 $('ana-export').disabled=true;$('ana-range').textContent=anaRangeLabel(p.p_start,p.p_end);anaSetState('Analiz yükleniyor…');
 try{const d=await rpc('bb_admin_analytics',p);if(seq!==anaSeq||ep!==epoch)return;if(!d?.current||!Array.isArray(d.products)||!Array.isArray(d.daily)||!Array.isArray(d.hourly)||d.start!==p.p_start||d.end!==p.p_end)throw Error('ANALYTICS_INVALID');anaData=d;renderAnalytics();$('ana-content').hidden=false;$('ana-export').disabled=false;anaSetState('Güncel · '+new Date(d.generated_at).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'}))}
 catch(e){if(seq!==anaSeq||ep!==epoch)return;anaData=null;$('ana-content').hidden=true;$('ana-export').disabled=true;anaSetState(e.message==='INVALID_RANGE'?'Tarih aralığını kontrol edin.':e.message==='FORBIDDEN'?'Bu rapor yalnızca yöneticiye açıktır.':'Analiz alınamadı. Bağlantıyı kontrol edip yenileyin.',true)}
 finally{if(seq===anaSeq&&ep===epoch)anaLoading=false}
}
$('ana-presets').onclick=e=>{const b=e.target.closest('[data-ana-period]');if(!b)return;anaPeriod=b.dataset.anaPeriod;anaSelectButtons('ana-presets','anaPeriod',anaPeriod);$('ana-date-form').hidden=anaPeriod!=='custom';if(anaPeriod==='custom'){const f=$('ana-date-form');f.elements.start.value=anaData?.start||daysBefore(isoDay(),6);f.elements.end.value=anaData?.end||isoDay();f.elements.start.max=isoDay();f.elements.end.max=isoDay();anaRange={p_start:f.elements.start.value,p_end:f.elements.end.value};return}loadAnalytics(true)};
$('ana-date-form').onsubmit=e=>{e.preventDefault();const x=e.target.elements;anaRange={p_start:x.start.value,p_end:x.end.value};loadAnalytics(true)};
$('ana-trend-mode').onclick=e=>{const b=e.target.closest('[data-ana-chart]');if(!b)return;anaChartMode=b.dataset.anaChart;anaSelectButtons('ana-trend-mode','anaChart',anaChartMode);renderAnaTrend()};
$('ana-hour-mode').onclick=e=>{const b=e.target.closest('[data-ana-hour]');if(!b)return;anaHourMode=b.dataset.anaHour;anaSelectButtons('ana-hour-mode','anaHour',anaHourMode);renderAnaHours()};
function anaTable(headers,rows){return '<table class="ana-table"><thead><tr>'+headers.map(h=>'<th scope="col">'+E(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((x,i)=>'<td data-label="'+E(headers[i])+'">'+E(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function anaGraph(rows,mode,dual){
 const maxRaw=Math.max(0,...rows.flatMap(x=>dual?[+x.value,+x.prev]:[+x.value]));if(!maxRaw)return empty('Bu görünümde kayıt bulunmuyor.');
 const unit=10**Math.floor(Math.log10(maxRaw));const max=mode==='served'||mode==='orders'?Math.max(4,Math.ceil(maxRaw/4)*4):Math.ceil(maxRaw/(unit/2))*(unit/2);
 const base='<div class="ana-chart-legend">'+(dual?'<span><i class="ana-dot"></i> Seçili dönem</span><span><i class="ana-dot prev"></i> Önceki dönem</span>':'<span><i class="ana-dot"></i> '+(mode==='orders'?'İptal edilmeyen siparişler':'Servis tutarı')+'</span>')+'</div>';
 const axis='<div class="ana-axis">'+[1,.75,.5,.25,0].map(n=>'<span>'+E(mode==='served'||mode==='orders'?anaNumber(max*n):anaNumber(max*n)+' ₺')+'</span>').join('')+'</div>';
 return base+'<div class="ana-chart-wrap">'+axis+'<div class="ana-scroll ana-plot-scroll"><div class="ana-plot" style="--ana-n:'+rows.length+'"><div class="ana-bars">'+rows.map(x=>'<div class="ana-bar-col" title="'+E(x.title)+'"><div class="ana-bar-pair"><i class="ana-bar '+(+x.value?'':'zero')+'" style="height:'+Math.max(0,Math.min(100,+x.value/max*100))+'%"></i>'+(dual?'<i class="ana-bar prev '+(+x.prev?'':'zero')+'" style="height:'+Math.max(0,Math.min(100,+x.prev/max*100))+'%"></i>':'')+'</div></div>').join('')+'</div><div class="ana-xlabels">'+rows.map(x=>'<span>'+E(x.label)+'</span>').join('')+'</div></div></div></div>';
}
function renderAnaTrend(){if(!anaData)return;const d=anaData,k=anaChartMode;const rows=d.daily.map(x=>({value:x[k],prev:x['prev_'+k],label:fmtDay(x.day),title:anaDate(x.day)+': '+anaFmt(x[k],k)+' · '+anaDate(x.prev_day)+': '+anaFmt(x['prev_'+k],k)}));$('ana-trend').innerHTML=anaGraph(rows,k,true);$('ana-daily-data').innerHTML=anaTable(['Tarih','Önceki tarih','Bu dönem','Önceki dönem'],d.daily.map(x=>[anaDate(x.day),anaDate(x.prev_day),anaFmt(x[k],k),anaFmt(x['prev_'+k],k)]))}
function renderAnaHours(){if(!anaData)return;const d=anaData,k=anaHourMode;const rows=d.hourly.map(h=>({value:k==='orders'?Number(h.orders)-Number(h.cancelled):h.sales,label:anaHour(h.hour),title:anaHour(h.hour)+' · '+anaFmt(k==='orders'?Number(h.orders)-Number(h.cancelled):h.sales,k)}));const peak=rows.reduce((a,b)=>Number(b.value)>Number(a.value)?b:a,rows[0]);const tied=rows.filter(x=>Number(x.value)===Number(peak.value)&&Number(x.value)>0);$('ana-hour-label').textContent=k==='orders'?'Siparişin alındığı saat · iptaller hariç · İstanbul':'Servis edildiği saat · İstanbul';$('ana-hour-summary').innerHTML=Number(peak.value)>0?'<div class="ana-peak"><span>'+ (tied.length>1?'Eşit zirve · '+num(tied.length)+' saat':'En yoğun saat')+'</span><strong>'+E(peak.label)+'</strong><span>'+E(anaFmt(peak.value,k))+'</span></div>':'';$('ana-hourly').innerHTML=anaGraph(rows,k,false);$('ana-hour-data').innerHTML=anaTable(['Saat','Alınan','İptal','Servis','Servis tutarı'],d.hourly.map(h=>[anaHour(h.hour),num(h.orders),num(h.cancelled),num(h.served),anaCurrency(h.sales)]))}
function anaCostStatus(p){if(!Number(p.units))return 'Satış yok';if(!Number(p.known))return 'Maliyet yok';if(Number(p.unknown)&&Number(p.estimated))return 'Eksik ve tahmini';if(Number(p.unknown))return 'Eksik maliyet';if(Number(p.estimated))return 'Tahmini maliyet dahil';return 'Tam kayıt'}
function anaProductRows(){if(!anaData)return [];const q=$('ana-search').value.trim().toLocaleLowerCase('tr-TR'),cat=$('ana-category').value,f=$('ana-filter').value,s=$('ana-sort').value;
 const rows=anaData.products.filter(p=>(!q||(p.name+' '+p.category).toLocaleLowerCase('tr-TR').includes(q))&&(!cat||p.category===cat)&&(f==='all'||f==='sold'&&p.units>0||f==='unsold'&&p.available&&+p.units===0||f==='missing'&&p.unknown>0||f==='estimated'&&p.estimated>0||f==='complete'&&p.known>0&&+p.unknown===0&&+p.estimated===0));
 const exact=p=>p.margin!=null&&+p.unknown===0&&+p.estimated===0;rows.sort((a,b)=>s==='least'?a.units-b.units||a.sales-b.sales:s==='sales'?b.sales-a.sales:s==='name'?a.name.localeCompare(b.name,'tr'):s==='margin'?(Number(exact(b))-Number(exact(a))||(exact(a)&&exact(b)?Number(b.margin)-Number(a.margin):b.units-a.units)):b.units-a.units||b.sales-a.sales);return rows
}
function renderAnaProducts(){if(!anaData)return;const rows=anaProductRows();$('ana-product-count').textContent=num(rows.length)+' ürün · '+num(anaData.products.length)+' toplam';if(!rows.length){$('ana-products').innerHTML=empty('Filtreye uygun ürün yok.');return}
 const headers=['Ürün','Adet','Önceki adet','Satış','Kayıtlı maliyet','Katkı*','Katkı oranı*','Maliyet durumu'];
 $('ana-products').innerHTML='<table class="ana-table ana-product-table"><thead><tr>'+headers.map(h=>'<th scope="col">'+E(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(p=>{const cells=[num(p.units),num(p.prev_units),anaCurrency(p.sales),anaCurrency(p.cost),anaCurrency(p.contribution),anaPct(p.margin),anaCostStatus(p)];return '<tr><td><b>'+E(p.name)+'</b><small>'+E(p.category)+(p.available?'':' · Menüde kapalı')+'</small></td>'+cells.map((x,i)=>'<td data-label="'+E(headers[i+1])+'" '+(i===6?'class="ana-cost-cell '+(+p.unknown?'ana-warn':+p.estimated?'ana-warn':'')+'"':'')+'>'+E(x)+'</td>').join('')+'</tr>'}).join('')+'</tbody></table><p class="muted ana-footnote">* Katkı ve oran yalnızca maliyeti kayıtlı satış satırlarına aittir. Eksik maliyetler ve tahmini reçeteler ayrıca belirtilir.</p>';
}
function anaRank(rows){if(!rows.length)return empty('Henüz yeterli satış kaydı yok.');return rows.map((p,i)=>'<div class="ana-rank"><span class="ana-rank-no">'+(i+1)+'</span><div><b>'+E(p.name)+'</b><small>'+E(p.category)+' · '+E(anaCurrency(p.sales))+'</small></div><strong>'+num(p.units)+' <small>adet</small></strong></div>').join('')}
function anaInsight(tone,title,body,go){return '<div class="ana-insight '+tone+'"><b>'+E(title)+'</b><p>'+E(body)+'</p>'+(go?'<button class="link-button" data-go="'+E(go)+'">'+(go==='inventory'?'Stok & reçeteler →':'Menü & fiyatlar →')+'</button>':'')+'</div>'}
function renderAnaInsights(){const d=anaData,c=d.current,k=d.cost,st=d.inventory,p=d.products.filter(x=>x.units>0),results=[];const low=st.low||[];
 if(st.low_count>0){const m=low[0];results.push(anaInsight('warning','Stok kontrolü',num(st.low_count)+' malzeme eşik seviyesinde veya altında. '+(m?m.name+': '+anaNumber(m.qty)+' '+m.unit+'. Sayım ve tedarik planını kontrol et.':''),'inventory'))}
 if(k.unknown>0)results.push(anaInsight('warning','Maliyet kaydını tamamla',num(k.unknown)+' satış satırının maliyeti bilinmiyor. Ürün katkısını doğru hesaplamak için ilgili reçete veya birim maliyeti tanımla.','inventory'));
 if(k.estimated>0)results.push(anaInsight('warning','Tahmini maliyetleri doğrula',num(k.estimated)+' satırda varsayılan reçete tahmini kullanıldı. Gerçek varyant reçetelerini tanımlamak analizi iyileştirir.','inventory'));
 const demand=Number(c.received)-Number(c.cancelled);const peaks=d.hourly.map(h=>({hour:h.hour,n:Number(h.orders)-Number(h.cancelled)})).sort((a,b)=>b.n-a.n||a.hour-b.hour);
 if(demand>=10&&peaks[0]?.n>=3&&peaks[0].n>peaks[1]?.n){results.push(anaInsight('positive','Yoğun saate hazırlan',anaHour(peaks[0].hour)+' saat diliminde '+num(peaks[0].n)+' iptal edilmeyen sipariş var. Bu saatten önce hazırlık ve vardiya planını gözden geçir.'))}
 const best=p[0];if(c.served>=5&&best?.units>=3&&best.units>Number(p[1]?.units||0))results.push(anaInsight('positive','Talep gören ürün',best.name+' · '+num(best.units)+' adet. Satış yoğunluğuna göre malzeme hazırlığını kontrol et.','inventory'));
 const exact=p.filter(x=>+x.unknown===0&&+x.estimated===0&&x.margin!=null&&x.units>=3).sort((a,b)=>a.margin-b.margin);
 if(exact[0]&&exact[0].margin<20)results.push(anaInsight('warning','Düşük malzeme katkısı',exact[0].name+' için katkı oranı '+anaPct(exact[0].margin)+'. Fiyat ve malzeme maliyetini incele; otomatik fiyat değişikliği yapılmaz.','products'));
 if(c.served<5||demand<10)results.push(anaInsight('neutral','Veri birikiyor','Güçlü satış ve yoğunluk önerileri için daha fazla gerçek sipariş gerekir. Az sayıdaki kayıtlar genelleştirilmez.'));
 if(!st.materials)results.push(anaInsight('neutral','Stok analizi için hazırlık','Malzeme, reçete ve birim maliyet kayıtları oluşturulduğunda stok ve ürün katkı önerileri anlamlı hale gelir.','inventory'));
 $('ana-insights').innerHTML=results.join('')||anaInsight('neutral','Veriler güncel','Bu döneme ait özel bir uyarı bulunamadı.');
}
function renderAnalytics(){
 const d=anaData,c=d.current,p=d.previous,k=d.cost,inv=d.inventory;
 $('ana-compare-label').textContent='Önceki: '+anaRangeLabel(d.prev_start,d.prev_end)+(d.partial?' · bugün geçen saat kadar karşılaştırıldı':'');
 $('ana-range').textContent=anaRangeLabel(d.start,d.end)+(d.partial?' · bugün şu ana kadar':'');
 $('ana-metrics').innerHTML=metric('Servis edilen satış',anaCurrency(c.sales),'green',anaDelta(c.sales,p.sales))+metric('Tahsilat (kayıtlı)',anaCurrency(c.paid),'',anaDelta(c.paid,p.paid))+metric('Servis edilen sipariş',num(c.served),'',anaDelta(c.served,p.served))+metric('Ortalama sipariş',anaCurrency(c.average_order),'gold',anaDelta(c.average_order,p.average_order));
 $('ana-ledger').innerHTML=[['Alınan sipariş',num(c.received)],['İptal edilen*',num(c.cancelled)],['Satılan adet',num(c.units)],['Nakit tahsilat',anaCurrency(c.cash)],['Kart tahsilat',anaCurrency(c.card)]].map(x=>'<div><small>'+E(x[0])+'</small><strong>'+E(x[1])+'</strong></div>').join('')+'<p class="muted">* Seçili dönemde alınan ve şu an iptal edilmiş sipariş. Satışlar servis tarihine, tahsilatlar ödeme kayıt tarihine göre hesaplanır.</p>';
 const coverage=k.lines?Number(k.known)/Number(k.lines)*100:0;
 $('ana-cost').innerHTML='<div class="ana-cost-hero"><small>Malzeme katkısı · kayıtlı satırlar</small><strong class="'+(k.contribution!=null&&+k.contribution<0?'ana-warn':'green')+'">'+E(anaCurrency(k.contribution))+'</strong><span class="muted">Kayıtlı satış '+E(anaCurrency(k.known_sales))+'</span></div><div class="ana-progress" aria-label="'+E(num(k.known)+' / '+num(k.lines)+' maliyetli satır')+'"><i style="width:'+coverage+'%"></i></div><div class="ana-coverage"><b>'+num(k.known)+' / '+num(k.lines)+' satır</b><span>'+E(k.lines?anaPct(coverage):'Veri yok')+'</span></div><div class="ana-cost-lines"><div><span>Malzeme maliyeti</span><b>'+E(anaCurrency(k.cost))+'</b></div><div><span>Maliyeti bilinmeyen</span><b>'+num(k.unknown)+'</b></div><div><span>Tahmini maliyet içeren</span><b>'+num(k.estimated)+'</b></div></div><p class="muted ana-footnote">Net kâr değildir. Maliyeti bilinmeyen satışlar katkıya dahil edilmez.'+(k.estimated>0?' Tahmini malzeme maliyetleri dahil.':'')+'</p>';
 if(+k.item_sales!==+c.sales&&c.served>0)$('ana-cost').insertAdjacentHTML('beforeend','<p class="ana-warn">Sipariş toplamı ve ürün satırlarının toplamı farklı; kayıtları kontrol edin.</p>');
 const cats=d.categories,tot=cats.reduce((n,x)=>n+Number(x.sales),0);
 $('ana-categories').innerHTML=cats.length?cats.map(x=>'<div class="ana-category-row"><div><b>'+E(x.category)+'</b><span>'+E(anaCurrency(x.sales))+'</span></div><div class="ana-progress"><i style="width:'+(tot?Math.max(0,Math.min(100,100*Number(x.sales)/tot)):0)+'%"></i></div><small>'+num(x.units)+' adet</small></div>').join(''):empty('Satış verisi oluştuğunda kategoriler burada görünecek.');
 const sold=d.products.filter(x=>x.units>0),least=sold.filter(x=>x.available).sort((a,b)=>a.units-b.units||a.sales-b.sales||a.name.localeCompare(b.name,'tr'));$('ana-best').innerHTML=anaRank(sold.slice(0,5));$('ana-least').innerHTML=anaRank(least.slice(0,5))+(d.products.some(x=>x.available&&+x.units===0)?'<button class="link-button" id="ana-show-unsold">Satış kaydı olmayan aktif ürünler ('+num(d.products.filter(x=>x.available&&+x.units===0).length)+') →</button>':'');
 if($('ana-show-unsold'))$('ana-show-unsold').onclick=()=>{$('ana-filter').value='unsold';$('ana-category').value='';$('ana-search').value='';renderAnaProducts();$('ana-products').scrollIntoView({behavior:'smooth',block:'start'})};
 const selected=$('ana-category').value;const opts=[...new Set(d.products.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'tr'));$('ana-category').innerHTML='<option value="">Tümü</option>'+opts.map(x=>'<option value="'+E(x)+'">'+E(x)+'</option>').join('');$('ana-category').value=opts.includes(selected)?selected:'';
 $('ana-stock').innerHTML=inv.materials===0?empty('Henüz malzeme tanımlanmamış. Stok & maliyet bölümünden ekleyin.'):inv.low_count===0?empty('Güncel stokta eşik altında veya eşikte malzeme yok.'):'<p class="ana-warn">'+num(inv.low_count)+' malzeme eşik seviyesinde veya altında'+(inv.low_count>20?' · İlk 20 kayıt':'')+'</p>'+anaTable(['Malzeme','Mevcut','Eşik','Dönemde kaydedilen kullanım','Kullanım günü'],inv.low.map(m=>[m.name,anaNumber(m.qty)+' '+m.unit,anaNumber(m.low_qty)+' '+m.unit,anaNumber(m.used)+' '+m.unit,num(m.use_days)]));
 renderAnaTrend();renderAnaHours();renderAnaProducts();renderAnaInsights()
}
for(const id of ['ana-search','ana-category','ana-filter','ana-sort'])$(id).addEventListener(id==='ana-search'?'input':'change',renderAnaProducts);
$('ana-export').onclick=()=>{if(!anaData||$('ana-export').disabled)return;const cell=x=>{let s=String(x??'');if(typeof x==='string'&&/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const header=['Başlangıç','Bitiş','Önceki başlangıç','Önceki bitiş','Ürün','Kategori','Aktif (bugün)','Satılan adet','Önceki adet','Satış (TRY)','Önceki satış (TRY)','Satış satırı','Maliyetli satır','Eksik maliyetli satır','Tahmini maliyetli satır','Kayıtlı satış (TRY)','Kayıtlı malzeme maliyeti (TRY)','Kayıtlı malzeme katkısı (TRY)','Katkı oranı (%)','Maliyet durumu'];const d=anaData;const rows=anaProductRows().map(p=>[d.start,d.end,d.prev_start,d.prev_end,p.name,p.category,p.available?'Evet':'Hayır',+p.units,+p.prev_units,+p.sales,+p.prev_sales,+p.lines,+p.known,+p.unknown,+p.estimated,+p.known_sales,p.cost==null?'':+p.cost,p.contribution==null?'':+p.contribution,p.margin==null?'':+p.margin,anaCostStatus(p)]);download(new Blob(['\uFEFF'+[header,...rows].map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'basris-bar-urun-analizi-'+d.start+'-'+d.end+'.csv')};


// v2.1 campaigns and pairings — management only
let promoData=null,promoSeq=0,promoLast=0,promoLoading=false,promoBusy=false,promoEditing=null,pairEditing=null,promoSelection=new Set();
const promoNames={active:'Etkin',scheduled:'Planlanan',disabled:'Kapalı',ended:'Bitti'},promoColor={active:'served',scheduled:'preparing',disabled:'cancelled',ended:'cancelled'};
const promoState=s=>'<span class="status-badge '+(promoColor[s]||'cancelled')+'">'+E(promoNames[s]||s)+'</span>';
const promoProductName=id=>products.find(p=>p.id===id)?.name||id;
const promoDate=x=>{const d=new Date(x),v=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value]));return v.year+'-'+v.month+'-'+v.day+'T'+v.hour+':'+v.minute};
const promoError=e=>({CAMPAIGN_CHANGED:'Kayıt başka bir cihazda değişti. Yenileyip yeniden düzenleyin.',INVALID_CAMPAIGN:'Kampanya adı, tarih aralığı, indirim ve ürün seçimini kontrol edin. En uzun süre 366 gündür.',CAMPAIGN_LIMIT:'En fazla 100 kampanya kaydı oluşturulabilir.',PAIR_LIMIT:'En fazla 150 eşleşme oluşturulabilir.',INVALID_PAIR:'Farklı ürünler ve geçerli öncelik seçin.',FORBIDDEN:'Bu bölüm yalnızca yöneticiye açıktır.'})[e.message]||'Bağlantıyı kontrol edin ve tekrar deneyin.';
function resetPromo(){promoSeq++;promoData=null;promoLast=0;promoLoading=false;promoBusy=false;promoEditing=pairEditing=null;promoSelection.clear();delete $('promo-happy-form').dataset.dirty;$('promo-content').hidden=true;$('promo-editor').hidden=true;$('promo-pair-editor').hidden=true;$('promo-sync').textContent='';$('promo-add').disabled=true;for(const id of ['promo-list','promo-pairs','promo-metrics','promo-happy-stats','promo-products'])$(id).replaceChildren()}
async function loadPromo(force=false){
 if(!session||(!force&&(promoLoading||promoBusy||Date.now()-promoLast<60000)))return;const seq=++promoSeq,ep=epoch;promoLoading=true;promoLast=Date.now();
 if(!promoData)$('promo-sync').textContent='Kampanyalar yükleniyor…';
 try{const d=await rpc('bb_admin_campaigns',{});if(seq!==promoSeq||ep!==epoch)return;if(!Array.isArray(d?.campaigns)||!Array.isArray(d?.pairs)||!d.happy||!d.totals)throw Error('INVALID');promoData=d;$('promo-content').hidden=false;$('promo-add').disabled=false;$('promo-sync').textContent='Güncel · '+new Date(d.server_now).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});renderPromo()}
 catch(e){if(seq!==promoSeq||ep!==epoch)return;promoData=null;$('promo-content').hidden=true;$('promo-add').disabled=true;$('promo-sync').textContent='Kampanya bilgileri alınamadı. Yenile ile tekrar deneyin.'}
 finally{if(seq===promoSeq&&ep===epoch)promoLoading=false}
}
function promoStats(s){return '<div class="promo-stats"><span><small>Servis edilen sipariş</small><b>'+num(s.orders)+'</b></span><span><small>İndirimli adet</small><b>'+num(s.units)+'</b></span><span><small>Net satış tutarı</small><b>'+money(s.sales)+'</b></span><span><small>Uygulanan indirim</small><b>'+money(s.discount)+'</b></span></div>'}
function renderPromo(){
 const d=promoData;if(!d)return;
 $('promo-metrics').innerHTML=metric('Etkin kampanya',num(d.campaigns.filter(c=>c.state==='active').length),'green')+metric('Planlanan',num(d.campaigns.filter(c=>c.state==='scheduled').length),'gold')+metric('İndirimli servis',money(d.totals.sales),'green',num(d.totals.orders)+' sipariş · son 30 gün')+metric('Uygulanan indirim',money(d.totals.discount),'',num(d.totals.units)+' adet · son 30 gün');
 $('promo-period').textContent='Performans: '+fmtDay(d.from_date)+'.'+d.from_date.slice(0,4)+' – bugün · Yalnızca v2.1 sonrası servis edilen indirimli ürünler. Tahsilat veya net kâr değildir.';
 renderPromoList();renderPairs();const h=d.happy,f=$('promo-happy-form');
 if(!f.contains(document.activeElement)&&!f.dataset.dirty){f.elements.start.value=h.start.slice(0,5);f.elements.end.value=h.end.slice(0,5);f.elements.rate.value=h.rate;f.elements.enabled.checked=h.rate>0}
 $('promo-happy-state').innerHTML=promoState(h.rate>0?'active':'disabled');$('promo-happy-stats').innerHTML=promoStats(h);
}
function renderPromoList(){if(!promoData)return;const f=$('promo-filter').value,rows=promoData.campaigns.filter(c=>f==='all'||c.state===f);
 $('promo-list').innerHTML=rows.length?rows.map(c=>'<div class="promo-row"><div class="promo-row-head"><div><b>'+E(c.title)+'</b><small>'+E(time(c.starts_at))+' – '+E(time(c.ends_at))+'</small></div><span class="promo-rate">%'+num(c.rate)+'</span>'+promoState(c.state)+'</div><p class="muted promo-products-label">'+E(c.product_ids.map(promoProductName).join(' · '))+'</p>'+promoStats(c)+'<div class="promo-actions"><button type="button" data-promo-edit="'+E(c.id)+'">Düzenle</button><button type="button" class="'+(c.enabled?'':'primary')+'" data-promo-toggle="'+E(c.id)+'">'+(c.enabled?'Kapat':'Etkinleştir')+'</button></div></div>').join(''):empty(f==='all'?'Henüz kampanya yok. İlk kampanyanı taslak olarak oluştur.':'Bu durumda kampanya bulunmuyor.');
}
$('promo-filter').onchange=renderPromoList;
function renderPromoProducts(){const q=$('promo-search').value.trim().toLocaleLowerCase('tr-TR');$('promo-products').innerHTML=products.filter(p=>!p.archived&&(p.name+' '+p.category).toLocaleLowerCase('tr-TR').includes(q)).map(p=>'<label class="promo-product"><input type="checkbox" value="'+E(p.id)+'" '+(promoSelection.has(p.id)?'checked':'')+'><span><b>'+E(p.name)+'</b><small>'+E(p.category)+(p.kind==='cocktail'?' · Alkolsüz tarif':!p.available?' · Satışa kapalı':'')+'</small></span><strong>'+money(p.price)+'</strong></label>').join('')||empty('Ürün bulunamadı.');$('promo-selected').textContent='('+promoSelection.size+' seçili)'}
$('promo-products').onchange=e=>{const x=e.target;if(x.type!=='checkbox')return;x.checked?promoSelection.add(x.value):promoSelection.delete(x.value);$('promo-selected').textContent='('+promoSelection.size+' seçili)'};$('promo-search').oninput=renderPromoProducts;
function editPromo(c=null){if(!promoData||!products.length)return;promoEditing=c;promoSelection=new Set(c?.product_ids||[]);const f=$('promo-form'),now=new Date();f.reset();f.elements.title.value=c?.title||'';f.elements.title_en.value=c?.title_en||'';f.elements.rate.value=c?.rate||15;f.elements.starts_at.value=promoDate(c?.starts_at||now);f.elements.ends_at.value=promoDate(c?.ends_at||new Date(now.getTime()+86400000));f.elements.enabled.checked=c?.enabled||false;$('promo-search').value='';$('promo-form-error').textContent='';$('promo-editor-title').textContent=c?'Kampanyayı düzenle':'Yeni kampanya';$('promo-editor').hidden=false;renderPromoProducts();$('promo-editor').scrollIntoView({block:'start'});f.elements.title.focus({preventScroll:true})}
$('promo-add').onclick=()=>editPromo();$('promo-editor-close').onclick=()=>{$('promo-editor').hidden=true;promoEditing=null};
async function promoAction(action,body,button,errorId){if(promoBusy||!session)return false;const ep=epoch;promoBusy=true;button.disabled=true;if(errorId)$(errorId).textContent='';try{await rpc('bb_admin_campaign_action',{p_action:action,p_data:body});if(ep!==epoch)return false;notice('Kayıt güncellendi.');await loadPromo(true);return ep===epoch}catch(e){if(ep===epoch){if(errorId)$(errorId).textContent=promoError(e);else notice(promoError(e),true)}return false}finally{if(ep===epoch){promoBusy=false;button.disabled=false}}}
$('promo-form').onsubmit=async e=>{e.preventDefault();const f=e.target.elements,btn=e.submitter;const x={id:promoEditing?.id||null,rev:promoEditing?.rev||null,title:f.title.value.trim(),title_en:f.title_en.value.trim(),rate:+f.rate.value,starts_at:f.starts_at.value+':00+03:00',ends_at:f.ends_at.value+':00+03:00',product_ids:[...promoSelection],enabled:f.enabled.checked};if(!x.product_ids.length||x.ends_at<=x.starts_at){$('promo-form-error').textContent='En az bir ürün seçin ve bitişi başlangıçtan sonra ayarlayın.';return}if(x.enabled&&!promoEditing?.enabled&&!confirm('Bu kampanya belirtilen tarihlerde fiyatlara uygulanacak. Etkinleştirilsin mi?'))return;if(await promoAction('campaign_save',x,btn,'promo-form-error')){$('promo-editor').hidden=true;promoEditing=null}};
$('promo-list').onclick=async e=>{const b=e.target.closest('button');if(!b||!promoData)return;const c=promoData.campaigns.find(x=>x.id===(b.dataset.promoEdit||b.dataset.promoToggle));if(!c)return;if(b.dataset.promoEdit){editPromo(c);return}if(!c.enabled&&!confirm('Bu kampanya planlanan tarihlerde fiyatlara uygulanacak. Etkinleştirilsin mi?'))return;await promoAction('campaign_toggle',{id:c.id,rev:c.rev,enabled:!c.enabled},b)};
$('promo-happy-form').oninput=e=>{const f=e.currentTarget;f.dataset.dirty='1';if(e.target.name==='enabled'&&e.target.checked&&+f.elements.rate.value===0)f.elements.rate.value=20};
$('promo-happy-form').onsubmit=async e=>{e.preventDefault();if(!settings||promoBusy)return;const f=e.target.elements,b=e.submitter;const rate=f.enabled.checked?+f.rate.value:0,min=s=>+s.slice(0,2)*60+ +s.slice(3,5),from=s=>(min(s)-min(settings.opening)+1440)%1440;
 if(f.enabled.checked&&(!rate||from(f.start.value)>=from(f.end.value)||from(f.end.value)>from(settings.closing))){notice('İndirim sıfırdan büyük ve Happy Hour saatleri çalışma saatleri içinde olmalı.',true);return}if(!confirm('Happy Hour fiyat ayarları güncellensin mi?'))return;const ep=epoch;promoBusy=true;b.disabled=true;try{const s=await update('bb_settings?id=eq.1',{happy_start:f.start.value,happy_end:f.end.value,happy_rate:rate});if(ep!==epoch)return;settings=s;delete e.target.dataset.dirty;renderSettings();notice('Happy Hour kaydedildi.');await loadPromo(true)}catch(err){if(ep===epoch)notice(promoError(err),true)}finally{if(ep===epoch){promoBusy=false;b.disabled=false}}};
function renderPairs(){const d=promoData;if(!d)return;$('promo-pairs').innerHTML=d.pairs.length?d.pairs.map((p,i)=>'<div class="promo-pair-row"><div><b>'+E(promoProductName(p.source_id))+'</b><span aria-hidden="true"> → </span><b>'+E(promoProductName(p.target_id))+'</b><small>Öncelik '+num(p.priority)+'</small></div>'+promoState(p.enabled?'active':'disabled')+'<button type="button" data-pair-edit="'+i+'">Düzenle</button><button type="button" data-pair-toggle="'+i+'">'+(p.enabled?'Kapat':'Etkinleştir')+'</button></div>').join(''):empty('Henüz özel eşleşme yok. Menüdeki hazır eşleşmeler korunuyor.')}
function editPair(p=null){if(!promoData||!products.length)return;pairEditing=p;const f=$('promo-pair-form');f.reset();for(const [name,items] of [['source_id',products],['target_id',products.filter(x=>x.kind!=='cocktail')]]){const el=f.elements[name];el.innerHTML='<option value="">Ürün seçin</option>'+items.map(x=>'<option value="'+E(x.id)+'">'+E(x.name)+(x.available?'':' · Kapalı')+'</option>').join('');el.value=p?.[name]||'';el.disabled=!!p}f.elements.priority.value=p?.priority||50;f.elements.enabled.checked=p?.enabled??true;$('promo-pair-error').textContent='';$('promo-pair-editor').hidden=false;$('promo-pair-editor').scrollIntoView({block:'nearest'});(p?f.elements.priority:f.elements.source_id).focus({preventScroll:true})}
$('promo-pair-add').onclick=()=>editPair();$('promo-pair-cancel').onclick=()=>{$('promo-pair-editor').hidden=true;pairEditing=null};
$('promo-pair-form').onsubmit=async e=>{e.preventDefault();const f=e.target.elements,x={source_id:f.source_id.value,target_id:f.target_id.value,priority:+f.priority.value,enabled:f.enabled.checked,rev:pairEditing?.rev||null};if(x.source_id===x.target_id){$('promo-pair-error').textContent='Farklı iki ürün seçin.';return}if(await promoAction('pair_save',x,e.submitter,'promo-pair-error')){$('promo-pair-editor').hidden=true;pairEditing=null}};
$('promo-pairs').onclick=async e=>{const b=e.target.closest('button');if(!b||!promoData)return;const p=promoData.pairs[Number(b.dataset.pairEdit??b.dataset.pairToggle)];if(!p)return;if(b.dataset.pairEdit!==undefined){editPair(p);return}await promoAction('pair_save',{...p,enabled:!p.enabled},b)};

// v3.7: kapanış özeti ve yarına hazırlık (gun-sonu.js)
nightTools=window.setupNightTools?.({$,E,rpc,notice,time,epoch:()=>epoch});
dayTools=window.setupDayTools?.({$,E,rpc,num,money:billMoney,isoDay,daysBefore,notice,go,friendly,liste:k=>nightTools?.liste(k),epoch:()=>epoch,state:()=>({session,products,settings,bills,orders,requests}),can:id=>platform.canOpen(id)});
})();
