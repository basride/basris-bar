'use strict';
// Platform owner only. Keep server observations separate from the operator's saved review.
window.setupPilotView=({rpc,E,date,money,stages,checks,btn,canView,epoch,reset})=>{
 let filter='all',cache=null;
 const filters=[['all','Tümü'],['due','Kontrol zamanı'],['blocked','Eksik kurulum'],['first','İlk sipariş yok'],['issue','Açık destek'],['passed','Başarılı']];
 const clear=()=>{filter='all';cache=null};
 function example(today){
  return [{today,items:[{slug:'ornek-kafe',state:'trial',admin:true,products:16,reviewed:true,tables:5,staff:2,orders:true}]},
   {today,items:[{slug:'ornek-kafe',state:'trial',first:'2026-12-24',last:today,week:14,now:3,days:4,served:4850,waiting:1}]}]
 }
 const fmt=d=>d?date(d):'—';
 function describe(v,p,today){
  const x=cache.setup.get(v.slug),a=cache.activity.get(v.slug);
  const due=!!p?.day&&p.day<=today;
  const base={v,p,due,stage:p?stages[p.stage]:'Planlanmadı',passed:p?.stage==='passed'};
  if(!x||!a||x.state!==a.state)return {...base,unknown:true,next:'Kayıtlar eşleşmedi. Listeyi yenile.'};
  const steps=[
   [x.admin,'Yönetici','Yönetici hesabını doğrula.'],
   [['paid','trial'].includes(x.state),'Abonelik','Abonelik durumunu kontrol et.'],
   [x.products>0&&x.reviewed,'Menü · '+x.products+' ürün',x.products?'Kurulum merkezinde güncel fiyatları doğrula.':'Satışta bir ürün ekle.'],
   [x.tables>0,'Masa · '+x.tables,'En az bir masa etkinleştir.'],
   [x.staff>0,'Personel · '+x.staff,'Personeli ve masa atamalarını kontrol et.'],
   [x.orders,'Sipariş alımı','Prova sonrası işletmeyle birlikte sipariş alımını aç.']
  ];
  const done=steps.filter(s=>s[0]).length,blocked=done!==steps.length,issue=a.waiting>0;
  const todo=checks.findIndex((_,i)=>!((p?.checks||0)&(1<<i)));
  const next=p?.stage==='closed'?'Pilot sonlandırıldı.':issue?'Bekleyen destek talebini incele.':blocked?steps.find(s=>!s[0])[2]:
    !a.first?'İlk siparişi işletmeyle doğrula.':p?.stage==='hold'?'Düzeltme notunu işletmeyle tekrar değerlendir.':
    ['Menü ve fiyatları doğrula.','QR siparişinin ekibe ulaştığını doğrula.','Servisi ve adisyonu kontrol et.','İşletmenin görüşünü al.'][todo]||
    (base.passed?'Pilot değerlendirmesi tamamlandı.':'Son değerlendirmeyi kaydet.');
  return {...base,a,steps,done,blocked,first:!a.first,issue,next}
 }
 function detail(r){
  if(r.unknown)return '<p class="cm-late">'+r.next+'</p>';
  const a=r.a;
  return '<section class="cm-card pv-detail"><div class="ob-line"><b>Kurulum · '+r.done+'/6</b><small>Kontrol günü · '+fmt(r.p?.day)+'</small></div>'+
   '<div class="pv-checks">'+r.steps.map(([ok,t])=>'<span class="'+(ok?'pv-ok':'cm-late')+'">'+(ok?'✓ ':'Eksik · ')+E(t)+'</span>').join('')+'</div>'+
   '<p>İlk sipariş · '+fmt(a.first)+'<br>Son sipariş · '+fmt(a.last)+'<br>Bugün '+a.now+' sipariş · '+a.waiting+' bekleyen destek talebi</p>'+
   '<b>Son 7 tam gün</b><p>'+a.week+' sipariş · '+a.days+' aktif gün · '+money(a.served)+' servis tutarı</p>'+
   '<small>İptaller hariç. Servis tutarı bu dönemde açılıp servis edilen siparişleri kapsar. QR teslimini ve adisyonu ayrıca doğrula.</small>'+
   '<div class="pv-next">'+E(r.next)+'</div></section>'
 }
 const cell=x=>'"'+String(x??'').replace(/[\r\n\t]/g,' ').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"';
 function download(rows,today,demo){
  const values=[['İşletme','Bağlantı adı','Pilot','Kontrol','Kurulum (6)','İlk sipariş','Son sipariş','Bugün','Son 7 tam gün','Bekleyen destek','Sonraki adım'],
   ...rows.map(r=>[r.v.name,r.v.slug,r.stage,r.p?.day,r.done,r.a?.first,r.a?.last,r.a?.now,r.a?.week,r.a?.waiting,r.next])];
  const el=document.createElement('a');
  el.href=URL.createObjectURL(new Blob(['\ufeff'+values.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  el.download='Masavya-'+(demo?'ORNEK-':'')+'Pilot-'+today+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),10000)
 }
 async function mount(host,venues,model,slug,demo){
  const ep=epoch(),valid=()=>host.isConnected&&canView()&&epoch()===ep;
  if(!valid())return;
  const today=model.today;
  host.innerHTML='<p role="status">Kurulum ve siparişler kontrol ediliyor…</p>';
  try{
   if(!cache||cache.today!==today||cache.demo!==demo){
    const [s,a]=demo?example(today):await Promise.all(['bb_onboarding','bb_customer_insights'].map(n=>rpc(n,{op:'list',data:{}})));
    if(!valid())return;
    if(s?.today!==today||a?.today!==today||!Array.isArray(s.items)||!Array.isArray(a.items))throw Error();
    cache={today,demo,setup:new Map(s.items.map(x=>[x.slug,x])),activity:new Map(a.items.map(x=>[x.slug,x]))}
   }
   const reviews=new Map();
   for(const p of model.pilots)if(!reviews.has(p.slug)||reviews.get(p.slug).rev<p.rev)reviews.set(p.slug,p);
   const all=venues.map(v=>describe(v,reviews.get(v.slug),today));
   if(slug){host.innerHTML=detail(all.find(r=>r.v.slug===slug));return}
   all.sort((l,r)=>Number(r.due)-Number(l.due)||(l.p?.day||'9999').localeCompare(r.p?.day||'9999')||l.v.name.localeCompare(r.v.name,'tr'));
   const matches=(r,key)=>key==='all'||r[key];
   function paint(){
    const rows=all.filter(r=>matches(r,filter));
    host.innerHTML='<h3>Pilot takvimi · '+date(today)+'</h3><div class="pv-filters">'+filters.map(([key,label])=>
     '<button type="button" data-pv="'+key+'" aria-pressed="'+(key===filter)+'">'+label+' · '+all.filter(r=>matches(r,key)).length+'</button>').join('')+'</div>'+
     (all.some(r=>r.unknown)?'<p class="cm-late">Eksik verili işletmeler için kurulum, destek ve sipariş durumu sayılmadı.</p>':'')+
     (rows.length?'<div class="ob-line"><small>'+rows.length+' işletme · Geciken ve bugünkü kontroller önce</small><button id="pv-csv">Pilot CSV indir</button></div>':'<p>Bu filtrede işletme yok.</p>')+
     rows.map(r=>'<article class="cm-card"><div class="ob-line"><div><b>'+E(r.v.name)+'</b><small>'+E(r.stage)+' · '+E(r.v.slug)+'</small></div>'+
      '<strong class="'+(r.due?'cm-late':'')+'">'+(r.due?'Kontrol zamanı · ':'')+fmt(r.p?.day)+'</strong></div>'+
      (r.unknown?'':'<small>Kurulum '+r.done+'/6 · İlk sipariş '+fmt(r.a.first)+' · '+r.a.waiting+' açık destek</small>')+
      '<div class="ob-line"><span>'+E(r.next)+'</span>'+btn('select','Değerlendir',r.v.slug)+'</div></article>').join('');
    host.onclick=e=>{
     if(!valid())return;
     if(e.target.id==='pv-csv')download(rows,today,demo);
     if(e.target.dataset.pv){filter=e.target.dataset.pv;paint();host.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
    }
   }
   paint()
  }catch(e){
   if(!valid())return;
   if(e.message==='FORBIDDEN'){reset();return}
   host.innerHTML='<p class="cm-late" role="alert">Kurulum ve sipariş bilgileri doğrulanamadı. Yenile veya kayıtlı değerlendirmeyi görmek için işletme seç.</p>'
  }
 }
 return {mount,clear}
};
