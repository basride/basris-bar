"""Kafe ve restoran örnek sayfalarını index.html'den üretir. index.html değişince yeniden çalıştırın: python3 araclar/ornekler.py"""
import re,pathlib
K=pathlib.Path(__file__).resolve().parent.parent
O={'kafe':dict(ad='Limon Kafe',ac='Limon Kafe örnek menüsü: soğuk kahveler, meyveli içecekler ve tatlılar.',d=[('Bardağa ne giriyor?','Bardağa ne giriyor?'),('Kararsızım, barmen seçsin','Kararsızım, barista seçsin'),('İçecek veya malzeme ara (ör. lime, çilek)...','İçecek veya malzeme ara (ör. çilek, espresso)...'),('Bu hafta barda','Bu hafta kafede')],renk='#1f3d36',tema=dict(koyu='#17332d',vurgu='#f7d34c')),
 'restoran':dict(ad='Köz Burger',ac='Köz Burger örnek menüsü: köz ateşinde burgerler, yanına çıtır atıştırmalıklar.',d=[('Bardağa ne giriyor?','Burgere ne giriyor?'),('Kararsızım, barmen seçsin','Kararsızım, şef seçsin'),('İçecek veya malzeme ara (ör. lime, çilek)...','Burger veya malzeme ara (ör. cheddar, acılı)...'),('>İçecekler</a>','>Burgerler</a>'),('Bu hafta barda','Bu hafta'),('Atıştırmalıklar','Yanına'),('Her birinin yanına en çok yakışan içeceği de yazdık.','Her birinin en iyi gittiği burgeri de yazdık.'),('Vitrinden bir içecek','Vitrinden bir burger'),('aria-label="İçecekler"','aria-label="Burgerler"'),('aria-label="İçecek türü"','aria-label="Burger türü"'),('uygun içecek bulunamadı','uygun burger bulunamadı')],renk='#26120b',tema=dict(koyu='#26120b',vurgu='#ff9d3c'))}
s0=(K/'index.html').read_text(encoding='utf8')
for k,o in O.items():
    s=s0
    s=re.sub(r'<script type="application/ld\+json">.*?</script>','',s,flags=re.S);s=re.sub(r'<nav class="ic tum-liste".*?</nav>','',s,flags=re.S)
    s=re.sub(r'<link rel="canonical"[^>]*>|<meta (property="og|name="twitter)[^>]*>|<link rel="manifest"[^>]*>|<link rel="stylesheet" href="yilbasi[^>]*>','',s)
    s=re.sub(r'<title>.*?</title>',f'<title>{o["ad"]} | Örnek menü</title><meta name="robots" content="noindex">',s);s=re.sub(r'<meta name="description"[^>]*>',f'<meta name="description" content="{o["ac"]}">',s)
    s=re.sub(r'(<meta name="theme-color" content=")[^"]*',r'\g<1>'+o['renk'],s)
    s=s.replace('img/logo-k.webp" sizes="300x300"',f'img/ornek/{k}-logo.svg"').replace('type="image/webp" href="img/ornek','type="image/svg+xml" href="img/ornek').replace('img/logo-k.webp',f'img/ornek/{k}-logo.svg').replace('img/logo.webp',f'img/ornek/{k}-logo.svg')
    s=s.replace('BASRI’S BAR',o['ad']).replace('<b>BasrisBar</b>','<b>Misafir</b>').replace('data-sifre="BasrisBar"','data-sifre="misafir"').replace('Bu, Basri’nin örnek sitesidir. Fiyatlar ve adresler uydurmadır.','Bu bir örnek menüdür. İşletme, fiyatlar ve adresler uydurmadır.')
    for a,b in o['d']:
        assert a in s,(k,a);s=s.replace(a,b)
    s=s.replace('<html lang="tr">',f'<html lang="tr" data-ornek="{k}">').replace('--koyu:#141124;--ustbg:#141124',f'--koyu:{o["tema"]["koyu"]};--ustbg:{o["tema"]["koyu"]}')
    s=re.sub(r'(<script src="icerik\.js[^>]*></script>)(.*?)(<script src="bootstrap\.js)',lambda m:m[1]+f'<script src="ornek-{k}.js?v=400"></script>'+m[2]+'<script src="ornek.js?v=400"></script>'+m[3],s,flags=re.S)
    s=s.replace('</main>','</main><aside class="ornek-serit"><p><b>Örnek menü.</b> Aynı altyapıyla kuruldu; sipariş kimseye gitmez.</p><a href="calisma.html">Çalışmayı gör</a></aside>',1)
    assert 'Basri' not in re.sub(r'basris-bar|BasrisBar','',s),re.findall(r'.{30}Basri.{30}',s)[:3]
    (K/f'ornek-{k}.html').write_text(s,encoding='utf8')
print('tamam')
