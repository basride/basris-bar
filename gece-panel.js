/* Vardiya notları, bilgi yarışması ve televizyon ekranı: yönetim panelindeki pencereler. */
window.setupNightTools=({$,E,rpc,notice,epoch,time})=>{
 const box=document.createElement('dialog');box.id='gece-dialog';box.className='gun-dialog gece-dialog';box.setAttribute('aria-labelledby','gece-baslik');document.body.append(box);
 let seq=0,tik=0;const roller={admin:'Yönetici',waiter:'Garson',bar:'Barmen',kitchen:'Mutfak'};
 box.addEventListener('close',()=>{seq++;clearInterval(tik);box.replaceChildren()});box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-gun-kapat]'))box.close()});
 const ac=(b,alt,ic)=>{clearInterval(tik);seq++;box.innerHTML='<div class="gun-bas"><div><h2 id="gece-baslik">'+E(b)+'</h2><p class="muted">'+E(alt)+'</p></div><button type="button" data-gun-kapat aria-label="Kapat">×</button></div><div id="gece-ic">'+ic+'</div>';if(!box.open)box.showModal();return seq};
 const hataMetni=e=>({QUIZ_RUNNING:'Zaten süren bir yarışma var.',NOTE_LIMIT:'Açık not sayısı 50’ye ulaştı. Biten notları işaretleyin.',NOTE_INVALID:'Not 1 ile 500 harf arasında olmalı.',FORBIDDEN:'Bu işlem için yetkiniz yok.'})[e.message]||'Bağlantı kurulamadı. Yeniden deneyin.';
 /* ---- vardiya notları ---- */
 const sayac=l=>{const n=l.filter(x=>!x.done_at).length;$('vn-say').textContent=n;$('vn-alt').textContent=n?'Okunmayı bekleyen notlar':'Bekleyen not yok';$('vn-open').classList.toggle('has-request',!!n)};
 const satir=x=>'<li class="'+(x.done_at?'bitti':'')+'"><div><p>'+E(x.body)+'</p><small>'+E(x.author)+(x.author===roller[x.role]?'':' · '+E(roller[x.role]||''))+' · '+E(time(x.created_at))+(x.done_at?' · '+E(x.done_by)+' tamamladı':'')+'</small></div><button type="button" data-not="'+E(x.id)+'" data-deger="'+(x.done_at?'':'1')+'">'+(x.done_at?'Geri al':'Tamam')+'</button><button type="button" class="sil" data-not-sil="'+E(x.id)+'" aria-label="Notu sil">Sil</button></li>';
 async function notlar(){
  const my=ac('Vardiya notları','Bir sonraki ekibe bırakın. Bütün personel görür.','<form id="not-form"><label for="not-metin">Yeni not</label><textarea id="not-metin" maxlength="500" rows="3" required placeholder="Örn. Nane az kaldı, sabah ilk iş alınacak."></textarea><button class="primary">Notu bırak</button></form><ul class="not-liste" id="not-liste"><li class="muted">Notlar yükleniyor…</li></ul>'),ep=epoch();
  const yaz=l=>{if(my!==seq||ep!==epoch())return;sayac(l);$('not-liste').innerHTML=l.length?l.map(satir).join(''):'<li class="muted">Henüz not yok.</li>'};
  const is=async(op,data)=>{try{yaz(await rpc('bb_shift_notes',{op,data}));return true}catch(e){notice(hataMetni(e),true);if(my===seq&&op==='list')$('not-liste').innerHTML='<li class="muted">'+E(hataMetni(e))+'</li>';return false}};
  $('not-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter,t=$('not-metin');b.disabled=true;if(await is('add',{body:t.value})&&my===seq)t.value='';b.disabled=false};
  $('not-liste').onclick=async e=>{const b=e.target.closest('button');if(!b)return;b.disabled=true;if(b.dataset.notSil){if(!confirm('Bu not silinsin mi?')){b.disabled=false;return}await is('remove',{id:b.dataset.notSil})}else await is('done',{id:b.dataset.not,value:!!b.dataset.deger});b.disabled=false};
  is('list',{});
 }
 /* ---- bilgi yarışması ---- */
 const asama={lobby:'Takımlar katılıyor',ask:'Soru ekranda',reveal:'Cevap gösteriliyor',done:'Yarışma bitti'};
 async function yarisma(){
  const my=ac('Bilgi yarışması','Masalar telefondan katılır, soru herkese aynı anda gelir.','<p class="muted">Yükleniyor…</p>'),ep=epoch();let imza='';
  const canli=()=>my===seq&&ep===epoch();
  const ciz=d=>{if(!canli())return;const suren=d&&d.phase!=='done',g=JSON.stringify([d?.id,d?.phase,d?.idx,d?.board,suren]);if(g===imza)return;imza=g;
   const lig=d?.board?.length?'<h3>Takımlar</h3><ol class="gun-liste yar-liste">'+d.board.map(t=>'<li><span>'+(d.phase==='lobby'?'':t.rank+'. ')+E(t.name)+' <small class="muted">Masa '+t.table_no+'</small></span><b>'+t.points+'</b>'+(suren?'<button type="button" class="sil" data-cikar="'+t.table_no+'">Çıkar</button>':'')+'</li>').join('')+'</ol>':suren?'<p class="muted">Henüz takım yok. Masadaki kodu okutanlar “Yarışmaya katıl” düğmesini görür.</p>':'';
   $('gece-ic').innerHTML=(suren?'<div class="gun-ciro"><small>'+E(asama[d.phase])+'</small><strong>'+(d.phase==='lobby'?d.teams+' takım hazır':'Soru '+(d.idx+1)+' / '+d.total)+'</strong>'+(d.prize?'<span class="muted">Ödül: '+E(d.prize)+'</span>':'')+'</div>'+lig+'<div class="gun-alt"><button type="button" id="yar-dur">Yarışmayı bitir</button></div>'
    :(d?'<div class="gun-ciro"><small>Son yarışma</small><strong>'+(d.board[0]?.points?E(d.board[0].name)+' kazandı':'Puan alan olmadı')+'</strong></div>'+lig:'')+'<form id="yar-form"><label>Soru sayısı<select name="count"><option value="5">5 soru · yaklaşık 4 dakika</option><option value="10" selected>10 soru · yaklaşık 6 dakika</option><option value="15">15 soru · yaklaşık 9 dakika</option></select></label><label>Ödül (isteğe bağlı)<input name="prize" maxlength="80" placeholder="Örn. Bir atıştırmalık tabağı"></label><p class="muted">Başlattıktan sonra masaların katılması için 90 saniye beklenir. Televizyon ekranı açıksa sorular orada da görünür.</p><button class="primary">Yarışmayı başlat</button></form>');
   const f=$('yar-form');if(f)f.onsubmit=e=>{e.preventDefault();e.submitter.disabled=true;is('start',{count:+f.elements.count.value,prize:f.elements.prize.value}).finally(()=>{if(e.submitter)e.submitter.disabled=false})};
   const s=$('yar-dur');if(s)s.onclick=()=>{if(confirm('Yarışma bütün masalarda hemen biter. Bitirilsin mi?'))is('stop',{})};
   $('gece-ic').querySelectorAll('[data-cikar]').forEach(b=>b.onclick=()=>{if(confirm('Bu takım ve puanları silinsin mi?'))is('kick',{table:+b.dataset.cikar})})};
  const is=async(op,data,sessiz)=>{try{ciz(await rpc('bb_admin_quiz',{op,data}))}catch(e){if(!sessiz)notice(hataMetni(e),true);if(canli()&&!imza)$('gece-ic').innerHTML='<p class="muted">'+E(hataMetni(e))+'</p>'}};
  await is('state',{});if(canli())tik=setInterval(()=>{if(!document.hidden)is('state',{},true)},3000);
 }
 /* ---- televizyon ---- */
 function televizyon(){
  const u=new URL(BB.link('tv.html'),location.href);u.hash='';ac('Televizyon ekranı','Bardaki ekranda dönen menü. Fiyatı siz değiştirince kendisi yenilenir.','<ol class="tv-adim"><li>Televizyonun internet tarayıcısında bu adresi açın.</li><li>“Tam ekran yap” düğmesine basın.</li><li>Televizyonda tarayıcı yoksa bir bilgisayarı kabloyla bağlayın.</li></ol><p class="tv-adres">'+E(u.href)+'</p><div class="gun-alt"><button type="button" id="tv-kopya">Adresi kopyala</button><a class="button primary" target="_blank" rel="noopener" href="'+E(u.href)+'">Ekranı aç ↗</a></div>');
  $('tv-kopya').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(u.href);b.textContent='Kopyalandı ✓'}catch{notice('Kopyalanamadı.',true)}};
 }
 $('vn-open').onclick=notlar;$('by-open').onclick=yarisma;$('tv-open').onclick=televizyon;
 let son=0;
 return{close(){son=0;if(box.open)box.close();$('vn-say').textContent='0'},async tazele(){if(Date.now()-son<60000)return;son=Date.now();const ep=epoch();try{const l=await rpc('bb_shift_notes',{op:'list',data:{}});if(ep===epoch())sayac(l)}catch{}}};
};
