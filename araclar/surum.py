"""Bütün ?v= numaralarını tek sürüme çeker ve çevrimdışı önbelleği yeniler: python3 araclar/surum.py 400"""
import re,sys,pathlib
K=pathlib.Path(__file__).resolve().parent.parent;v=sys.argv[1]
for f in [*K.glob('*.html'),*K.glob('*.js'),*K.glob('icecek/*.html')]:
    s=t=f.read_text(encoding='utf8');t=re.sub(r"((?:css|js)\?v=)\d+",r'\g<1>'+v,t)
    if f.name=='bootstrap.js':t=re.sub(r"'\.js\?v='\+\(\{.*?\}\[name\]\|\|\d+\)","'.js?v=%s'"%v,t);t=re.sub(r"'\.js\?v=\d+'(?=;)","'.js?v=%s'"%v,t)
    if f.name=='sw.js':t=re.sub(r"basris-bar-v[\d-]+",f'basris-bar-v{v}',t)
    if s!=t:f.write_text(t,encoding='utf8')
