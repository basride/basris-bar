"""Her içecek ve atıştırmalık için paylaşılabilir sayfa, 1200x630 önizleme resmi ve site haritası üretir.
Kullanım (depo klasöründe): python3 araclar/icecek-sayfalari.py
Fiyat sayfaya yazılmaz; sayfa açılınca canlı fiyatı kendisi alır. icerik.js değişince yeniden çalıştırın."""
import json,re,subprocess,unicodedata,html,pathlib,sys
K=pathlib.Path(__file__).resolve().parent.parent;SITE='https://basride.github.io/basris-bar/';V='400'
d=json.loads(subprocess.check_output(['node','-e',"global.window={};require(%s);console.log(JSON.stringify(window.SITE))"%json.dumps(str(K/'icerik.js'))]))
def slug(x):
    x=x.replace('I','ı').replace('İ','i').lower().replace('ı','i');x=''.join(c for c in unicodedata.normalize('NFD',x) if not unicodedata.combining(c));return re.sub(r'[^a-z0-9]+','-',x).strip('-')
e=lambda x:html.escape(str(x),quote=True)
L=[]
for i,u in enumerate(d['urunler']):
    kok=bool(u.get('icinde'));L.append(dict(id=f'i{i}',ad=u['ad'],tur=u['tur'],ac=u['aciklama'],et=u['etiketler'],r=u['resim'],renk=u['renk'],dev=u['dev'],kok=kok,bol='Kokteyller' if kok else 'Alkolsüz içecekler',mal=[m[0] for m in u.get('icinde') or []],notu=u.get('notu') or u.get('vurgu',''),et2=not u.get('etiketsiz'),foto=0))
for i,a in enumerate(d['atistirma']):
    L.append(dict(id=f'a{i}',ad=a[0],tur='Atıştırmalık',ac=a[1],et=[],r=a[5],renk=['#3b5a41','#15251a','','#ffd76a','#1c1410','#ffffff'],dev=a[0].split()[0].replace('i','İ').upper(),kok=False,bol='Atıştırmalıklar',mal=[],notu=f'{a[3]} ya da {a[4]} ile iyi gider.',et2=False,foto=1))
for x in L:x['s']=slug(x['ad'])
assert len({x['s'] for x in L})==len(L)
CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://patyfnlzohfciaiwsyts.supabase.co; object-src 'none'; base-uri 'none'; form-action 'self'"
def sayfa(x):
    u=SITE+'icecek/'+x['s']+'.html';og=SITE+'img/og/'+x['s']+'.jpg';acik=x['ac'];title=f"{x['ad']} | Basri’s Bar"
    ld=[{"@context":"https://schema.org","@type":"MenuItem","name":x['ad'],"description":acik,"image":SITE+x['r'],"url":u,"menuAddOn":[]},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Menü","item":SITE},{"@type":"ListItem","position":2,"name":x['bol'],"item":SITE+('#atistirmalik' if x['foto'] else '#menu')},{"@type":"ListItem","position":3,"name":x['ad'],"item":u}]}]
    del ld[0]["menuAddOn"]
    ayni=[y for y in L if y['bol']==x['bol'] and y is not x];k=L.index(x);yan=(ayni[k%len(ayni):]+ayni)[:4]
    git='../#atistirmalik' if x['foto'] else '../?icecek='+x['id']
    return f'''<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{CSP}"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)}</title>
<meta name="description" content="{e(acik)}"><link rel="canonical" href="{u}"><meta name="theme-color" content="{x['renk'][1]}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Basri’s Bar"><meta property="og:locale" content="tr_TR"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(acik)}"><meta property="og:url" content="{u}"><meta property="og:image" content="{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{e(x['ad'])}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{og}">
<link rel="icon" type="image/webp" href="../img/logo-k.webp"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700&display=swap"><link rel="stylesheet" href="icecek.css?v={V}">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False).replace('<','\\u003c')}</script></head>
<body style="--a:{x['renk'][0]};--b:{x['renk'][1]};--v:{x['renk'][3]};--vy:{x['renk'][4]};--y:{x['renk'][5]}" data-id="{x['id']}">
<header><a href="../"><img src="../img/logo-k.webp" alt="" width="44" height="44"><span>Basri’s Bar</span></a><a class="menu" href="../#menu">Bütün menü</a></header>
<main><div class="gor{' foto' if x['foto'] else ''}"><b aria-hidden="true">{e(x['dev'])}</b><img class="u" src="../{x['r']}" alt="{e(x['ad'])}">{'<img class="et" src="../img/logo-k.webp" alt="">' if x['et2'] else ''}</div>
<div class="yaz"><p class="tur">{e(x['tur'])}</p><h1{' lang="en"' if x['kok'] else ''}>{e(x['ad'])}</h1><p class="ac">{e(acik)}</p>{'<ul class="mal" aria-label="İçindekiler">'+''.join(f'<li>{e(m)}</li>' for m in (x['mal'] or x['et']))+'</ul>' if (x['mal'] or x['et']) else ''}{f'<p class="not">{e(x["notu"])}</p>' if x['notu'] else ''}
<p class="fiyat" id="fiyat" aria-live="polite"></p><a class="dg" href="{git}">Menüde aç</a>{'<p class="yas">Alkollü hâli yalnız 18 yaşını dolduranlara servis edilir. Alkolsüzü de var.</p>' if x['kok'] else ''}</div></main>
<nav aria-label="Benzerleri"><h2>Bunlar da var</h2><div>{''.join(f'<a href="{y["s"]}.html"><img src="../{y["r"]}" alt="" loading="lazy" class="{"foto" if y["foto"] else ""}"><span>{e(y["ad"])}</span></a>' for y in yan)}</div></nav>
<footer>Basri’nin örnek sitesidir. Fiyatlar ve adresler uydurmadır.</footer><script src="icecek.js?v={V}"></script></body></html>
'''
for f in (K/'icecek').glob('*.html'):f.unlink()
for x in L:(K/'icecek'/(x['s']+'.html')).write_text(sayfa(x),encoding='utf8')
bugun=subprocess.check_output(['date','+%F'],text=True).strip()
urls=['']+['icecek/'+x['s']+'.html' for x in L]+['tanitim.html','calisma.html']
(K/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{SITE}{u}</loc><lastmod>{bugun}</lastmod></url>\n' for u in urls)+'</urlset>\n')
# ana sayfadaki taranabilir liste ve menü verisi
s=(K/'index.html').read_text(encoding='utf8')
menu={"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":SITE+"#site","name":"Basri’s Bar","url":SITE,"inLanguage":["tr","en","de","ru","ar"]},{"@type":"Menu","name":"Basri’s Bar menüsü","url":SITE,"inLanguage":"tr","hasMenuSection":[{"@type":"MenuSection","name":b,"hasMenuItem":[{"@type":"MenuItem","name":x['ad'],"description":x['ac'],"url":SITE+'icecek/'+x['s']+'.html',"image":SITE+x['r']} for x in L if x['bol']==b]} for b in ['Alkolsüz içecekler','Kokteyller','Atıştırmalıklar']]}]}
s=re.sub(r'<script type="application/ld\+json">.*?</script>','',s,flags=re.S)
s=s.replace('</head>','<script type="application/ld+json">'+json.dumps(menu,ensure_ascii=False).replace('<','\\u003c')+'</script></head>',1)
nav='<nav class="ic tum-liste" aria-label="Bütün menü">'+''.join(f'<a href="icecek/{x["s"]}.html">{e(x["ad"])}</a>' for x in L)+'</nav>'
s=re.sub(r'<nav class="ic tum-liste".*?</nav>','',s,flags=re.S);s=s.replace('<div class="ic bl">',nav+'<div class="ic bl">',1)
(K/'index.html').write_text(s,encoding='utf8')
if '--resimsiz' not in sys.argv:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']);g=b.new_page(viewport={'width':1200,'height':630})
        for x in L:
            t=K/'_og.html';im=f'<img src="{x["r"]}" style="'+('position:absolute;right:0;top:0;width:640px;height:630px;object-fit:cover;-webkit-mask:linear-gradient(90deg,#0000,#000 30%)' if x['foto'] else 'position:absolute;right:150px;top:34px;height:565px;max-width:460px;object-fit:contain;rotate:5deg;filter:drop-shadow(0 26px 26px #0006)')+'">'+('<img src="img/logo-k.webp" style="position:absolute;right:324px;top:377px;width:92px;border-radius:50%;rotate:5deg">' if x['et2'] else '')
            boy=min(118,int(640/max(5,max(len(w) for w in x['ad'].split()))/.5));
            t.write_text(f'''<meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Sans:wght@600;700&display=swap"><body style="margin:0;width:1200px;height:630px;overflow:hidden;position:relative;color:{x['renk'][5]};background:radial-gradient(circle at 72% 45%,{x['renk'][0]},{x['renk'][1]} 75%);font-family:DM Sans"><div style="position:absolute;left:-10px;bottom:-60px;font:400 330px/1 Anton;color:#ffffff1a;white-space:nowrap">{e(x['dev'])}</div>{im}<div style="position:absolute;left:64px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center"><div style="font:600 34px DM Sans">{e(x['tur'])}</div><div style="font:400 {boy}px/1.2 Anton;text-transform:uppercase;margin:12px 0 26px" lang="{'en' if x['kok'] else 'tr'}">{e(x['ad'])}</div><div style="display:flex;align-items:center;gap:16px;font:700 32px DM Sans"><img src="img/logo-k.webp" style="width:66px;border-radius:50%">Basri’s Bar</div></div>''',encoding='utf8')
            g.goto('http://localhost:8123/_og.html?'+x['s']);g.wait_for_timeout(250);g.evaluate('document.fonts.ready');g.screenshot(path=str(K/'img/og'/(x['s']+'.jpg')),type='jpeg',quality=84)
        (K/'_og.html').unlink()
print(len(L),'sayfa')
