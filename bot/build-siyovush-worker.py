# siyovush-worker.src.js + siyovush-admin.html -> siyovush-site-worker.js (Cloudflare'ga shu fayl qo'yiladi)
import json,os
d=os.path.dirname(os.path.abspath(__file__))
src=open(d+'/siyovush-worker.src.js').read();adm=open(d+'/siyovush-admin.html').read()
assert "/*ADMIN_HTML*/''" in src
open(d+'/siyovush-site-worker.js','w').write("// YIG'ILGAN FAYL: tahrirlamang, siyovush-worker.src.js va siyovush-admin.html ni o'zgartirib build-siyovush-worker.py ni ishga tushiring.\n"+src.replace("/*ADMIN_HTML*/''",json.dumps(adm)))
print('ok',len(src)+len(adm))
