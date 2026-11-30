// YIG'ILGAN FAYL: tahrirlamang, siyovush-worker.src.js va siyovush-admin.html ni o'zgartirib build-siyovush-worker.py ni ishga tushiring.
// siyovushhouse.uz — Siyovush House showroom (eski siyovush.avvall.uz va www. shu yerga 301) + yashirin boshqaruv paneli.
// Statik fayllar avvall.uz/siyovush/ (GitHub Pages) dan proxy qilinadi.
// Narx va holatlar D1 da (env.DB = avvall-bot-db, bot bilan umumiy): sr_config (project='siyovush').
// Kirish: alohida Telegram bot (secret SV_BOT_TOKEN) /admin -> bir martalik havola /k/<token> (15 daq) -> 7 kunlik sessiya cookie.
// Bot webhook'i o'zi ulanadi: siyovushhouse.uz ga birinchi so'rovda setWebhook (token o'zgarsa qayta).
// Egasi = AVVALL jamoasidagi owner/admin; u botda mijoz xodimlarini qo'shadi/o'chiradi (sv_admins).
// /boshqaruv sessiyasiz 404 qaytaradi: oddiy foydalanuvchi panel borligini ham ko'rmaydi.
// Bu fayl manba; Cloudflare'ga build-siyovush-worker.py yig'gan siyovush-site-worker.js qo'yiladi.
const ORIGIN = 'https://avvall.uz/siyovush';
const PROJECT = 'siyovush';
const FLOORS = [2, 3, 4, 5, 6, 7, 8, 9];
const STATUS = ['free', 'hold', 'contract', 'sold'];
const MAIN = 'https://siyovushhouse.uz';
const CORS_OK = ['https://avvall.uz', 'https://www.avvall.uz', MAIN, 'https://www.siyovushhouse.uz', 'https://siyovush.avvall.uz'];
const ADMIN_HTML = "<!doctype html>\n<html lang=\"uz\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><meta name=\"robots\" content=\"noindex,nofollow\">\n<meta name=\"theme-color\" content=\"#12100e\">\n<title>Siyovush House \u00b7 Sotuv paneli</title>\n<style>\n:root{--bg:#12100e;--panel:#1b1815;--panel2:#231f1b;--line:#2f2924;--ink:#efe7dc;--mute:#a0937f;--gold:#d9b673;\n--free:#63d49b;--hold:#f0c355;--contract:#7fb2f0;--sold:#e8776b;--r:12px}\n*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;-webkit-text-size-adjust:100%}\nbutton,input,select,textarea{font:inherit;color:inherit}\nbutton{cursor:pointer;-webkit-tap-highlight-color:transparent}\n:focus-visible{outline:2px solid var(--gold);outline-offset:2px}\n.hide{display:none!important}\nheader{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 16px;padding-top:max(10px,env(safe-area-inset-top));background:rgba(18,16,14,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}\nheader h1{margin:0;font-size:16px;font-weight:600;line-height:1.2}header h1 small{display:block;color:var(--mute);font-weight:400;font-size:12px}\nheader .sp{flex:1}\n.ib{height:38px;min-width:38px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--panel);display:inline-flex;align-items:center;justify-content:center;gap:6px}\n.ib:hover{border-color:#4a4239}\nmain{max-width:1180px;margin:0 auto;padding:14px 16px 90px}\n.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}\n.stat{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border-radius:var(--r);border:1px solid var(--line);background:var(--panel);text-align:left}\n.stat b{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.1}\n.stat span{font-size:12px;color:var(--mute);display:flex;align-items:center;gap:6px}\n.stat[aria-pressed=true]{border-color:var(--c);box-shadow:inset 0 0 0 1px var(--c)}\n.dot{width:9px;height:9px;border-radius:50%;background:var(--c);flex:none}\n.bar2{display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap}\n.tabs{display:flex;gap:6px}\n.tab{height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:var(--panel);display:flex;flex-direction:column;justify-content:center;line-height:1.1;text-align:left}\n.tab small{font-size:11px;color:var(--mute)}\n.tab[aria-selected=true]{background:#3a3128;border-color:#5a4a35;color:var(--gold)}\n.find{flex:1;min-width:200px;position:relative}\n.find input{width:100%;height:40px;border-radius:10px;border:1px solid var(--line);background:var(--panel);padding:0 12px 0 36px}\n.find svg{position:absolute;left:11px;top:11px;width:18px;height:18px;stroke:var(--mute);fill:none;stroke-width:2}\n.hint{font-size:12px;color:var(--mute);margin:0 0 8px}\n.board{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r);background:var(--panel)}\ntable{border-collapse:separate;border-spacing:4px;width:100%;min-width:max-content}\nth{font-weight:500;font-size:12px;color:var(--mute);padding:6px 2px;text-align:center;white-space:nowrap}\nth b{display:block;color:var(--ink);font-size:13px}th i{font-style:normal}\nth.fl{width:44px;text-align:center;color:var(--ink);font-size:14px}\n.cell{width:100%;min-width:64px;height:58px;border-radius:9px;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 16%,var(--panel2));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:2px 4px;position:relative}\n.cell:hover{background:color-mix(in srgb,var(--c) 26%,var(--panel2))}\n.cell .st{font-size:11px;color:var(--c);font-weight:600}\n.cell .pr{font-size:13px;font-variant-numeric:tabular-nums}\n.cell .pr.no{color:var(--mute)}\n.cell .nt{position:absolute;top:4px;right:5px;width:6px;height:6px;border-radius:50%;background:var(--ink);opacity:.7}\n.cell.late{border-color:var(--sold);border-style:dashed}\n.cell.late .st::after{content:\" \u26a0\"}\n.cell.dim{opacity:.22}\n.cell.hit{animation:hit 1.2s ease 2}\n@keyframes hit{50%{box-shadow:0 0 0 3px var(--gold)}}\n.legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin:10px 2px 0}\n.legend span{display:flex;align-items:center;gap:6px}\ndialog{border:0;padding:0;background:var(--panel);color:var(--ink);border-radius:18px;width:min(520px,100vw);max-height:92vh;box-shadow:0 20px 60px rgba(0,0,0,.6)}\ndialog::backdrop{background:rgba(0,0,0,.55)}\n@media (max-width:640px){dialog{margin:auto 0 0;width:100vw;max-width:100vw;border-radius:18px 18px 0 0;max-height:90vh}}\n.dh{display:flex;align-items:flex-start;gap:10px;padding:16px 18px 10px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel);z-index:1}\n.dh h2{margin:0;font-size:17px;font-weight:600}.dh p{margin:2px 0 0;color:var(--mute);font-size:13px}\n.dh .ib{margin-left:auto}\n.db{padding:14px 18px;overflow:auto}\n.lbl{display:block;font-size:12px;color:var(--mute);margin:14px 0 6px}\n.db>.lbl:first-child{margin-top:0}\n.seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}\n.seg button{height:52px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:13px}\n.seg button[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 20%,var(--panel2));font-weight:600}\n.row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n.fld{width:100%;height:46px;border-radius:10px;border:1px solid var(--line);background:var(--bg);padding:0 12px;font-variant-numeric:tabular-nums}\ntextarea.fld{height:76px;padding:10px 12px;resize:vertical}\n.sub{font-size:12px;color:var(--mute);margin-top:4px}\n.df{display:flex;gap:8px;padding:12px 18px;padding-bottom:max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--line);position:sticky;bottom:0;background:var(--panel)}\n.btn{height:48px;flex:1;border-radius:12px;border:1px solid var(--line);background:var(--panel2);font-weight:500}\n.btn.pri{background:var(--gold);border-color:var(--gold);color:#17130f;font-weight:600}\n.btn:disabled{opacity:.5;cursor:default}\n.hist{list-style:none;padding:0;margin:0;font-size:13px}\n.hist li{padding:7px 0;border-bottom:1px solid var(--line);color:var(--mute)}\n.hist li b{color:var(--ink);font-weight:500}\ndetails{margin-top:14px}summary{cursor:pointer;color:var(--mute);font-size:13px}\n.sw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0}\n.sw input{width:22px;height:22px;accent-color:var(--gold)}\n#toast{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);opacity:0;pointer-events:none;background:#2c2620;border:1px solid var(--line);border-radius:12px;padding:12px 16px;z-index:50;transition:.2s;max-width:92vw;display:flex;gap:12px;align-items:center}\n#toast.on{opacity:1;transform:translateX(-50%);pointer-events:auto}\n#toast.err{border-color:var(--sold)}\n#toast button{background:none;border:0;color:var(--gold);font-weight:600;padding:0}\n#gate{min-height:70vh;display:grid;place-items:center;color:var(--mute);text-align:center;padding:20px}\n@media (max-width:640px){\n header{padding:8px 12px}main{padding:12px 10px 90px}\n .stats{gap:6px}.stat{padding:8px}.stat b{font-size:19px}\n .cell{min-width:48px;height:52px;padding:2px}.cell .st{font-size:10px}.cell .pr{font-size:12px}\n table{border-spacing:3px}th.fl{width:26px;font-size:13px}th{font-size:10px;white-space:normal;line-height:1.25}th i{display:block;height:0;overflow:hidden}\n .bar2 .find{order:3;flex-basis:100%}\n}\n@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}\n</style></head><body>\n<header><h1>Siyovush House<small id=\"me\">Sotuv paneli</small></h1><span class=\"sp\"></span>\n  <button class=\"ib\" id=\"csv\" title=\"Excel uchun yuklab olish (CSV)\" aria-label=\"Ro'yxatni Excel uchun yuklab olish\">\u21e9</button>\n  <button class=\"ib\" id=\"set\" aria-label=\"Sozlamalar\">\u2699</button>\n  <button class=\"ib\" id=\"out\">Chiqish</button></header>\n<div id=\"gate\">Yuklanmoqda\u2026</div>\n<main id=\"main\" class=\"hide\">\n  <section class=\"stats\" id=\"stats\" aria-label=\"Holatlar bo'yicha filtr\"></section>\n  <div class=\"bar2\">\n    <div class=\"tabs\" id=\"tabs\" role=\"tablist\" aria-label=\"Blok\"></div>\n    <label class=\"find\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M20 20l-4-4\"/></svg>\n      <input id=\"q\" inputmode=\"numeric\" autocomplete=\"off\" placeholder=\"Xonadonni topish: 5-3 yoki 2-5-3\" aria-label=\"Xonadonni topish: qavat-xonadon yoki blok-qavat-xonadon, keyin Enter\"></label>\n  </div>\n  <p class=\"hint\">Xonadonni bosing: holat, narx, bron muddati va izoh shu yerda o'zgaradi. Katakdagi narx <span id=\"unit\">mln so'm</span>da.</p>\n  <div class=\"board\" id=\"board\"></div>\n  <div class=\"legend\" id=\"legend\"></div>\n</main>\n\n<dialog id=\"dlg\" aria-labelledby=\"dt\">\n  <div class=\"dh\"><div><h2 id=\"dt\"></h2><p id=\"ds\"></p></div><button class=\"ib\" data-close aria-label=\"Yopish\">\u2715</button></div>\n  <div class=\"db\">\n    <span class=\"lbl\">Holat</span>\n    <div class=\"seg\" id=\"dst\" role=\"group\" aria-label=\"Holat\"></div>\n    <div class=\"row2\">\n      <div><label class=\"lbl\" for=\"dp\">Narx, <span class=\"cu\"></span></label><input class=\"fld\" id=\"dp\" inputmode=\"numeric\" autocomplete=\"off\" placeholder=\"620 000 000\"></div>\n      <div><label class=\"lbl\" for=\"dm\">1 m\u00b2 narxi</label><input class=\"fld\" id=\"dm\" inputmode=\"numeric\" autocomplete=\"off\" placeholder=\"9 500 000\"></div>\n    </div>\n    <div class=\"sub\" id=\"dpw\"></div>\n    <div id=\"dholdw\"><label class=\"lbl\" for=\"dd\">Bron muddati</label><input class=\"fld\" id=\"dd\" type=\"date\"></div>\n    <label class=\"lbl\" for=\"dn\">Izoh (faqat panelda ko'rinadi)</label>\n    <textarea class=\"fld\" id=\"dn\" maxlength=\"300\" placeholder=\"Mijoz ismi, telefoni, kelishuv shartlari\u2026\"></textarea>\n    <details id=\"dhw\"><summary>O'zgarishlar tarixi</summary><ul class=\"hist\" id=\"dh\"></ul></details>\n  </div>\n  <div class=\"df\"><button class=\"btn\" data-close>Bekor qilish</button><button class=\"btn pri\" id=\"dsave\">Saqlash</button></div>\n</dialog>\n\n<dialog id=\"sdlg\" aria-labelledby=\"sdt\">\n  <div class=\"dh\"><div><h2 id=\"sdt\">Sozlamalar</h2><p>Hamma sotuvchilar uchun umumiy</p></div><button class=\"ib\" data-close aria-label=\"Yopish\">\u2715</button></div>\n  <div class=\"db\">\n    <label class=\"sw\">Narxlar saytda ko'rinsin<input type=\"checkbox\" id=\"sshow\"></label>\n    <label class=\"sw\">Valyuta<select id=\"scur\" class=\"fld\" style=\"width:auto;height:40px\"><option value=\"UZS\">so'm</option><option value=\"USD\">$</option></select></label>\n    <span class=\"lbl\">Narxni 1 m\u00b2 bo'yicha to'ldirish</span>\n    <div class=\"row2\"><select class=\"fld\" id=\"sblk\" aria-label=\"Blok\"></select><input class=\"fld\" id=\"sm2\" inputmode=\"numeric\" placeholder=\"1 m\u00b2 narxi\" aria-label=\"1 m\u00b2 narxi\"></div>\n    <label class=\"sw\" style=\"padding-top:8px\">Faqat sotuvdagilarga<input type=\"checkbox\" id=\"sfree\" checked></label>\n    <button class=\"btn\" id=\"sfill\" style=\"width:100%\">Narxlarni hisoblab qo'yish</button>\n    <div class=\"sub\" id=\"snote\"></div>\n    <details><summary>Barcha o'zgarishlar</summary><ul class=\"hist\" id=\"slog\"></ul></details>\n  </div>\n  <div class=\"df\"><button class=\"btn\" data-close>Yopish</button><button class=\"btn pri\" id=\"ssave\">Saqlash</button></div>\n</dialog>\n<div id=\"toast\" role=\"status\" aria-live=\"polite\"><span id=\"tt\"></span><button id=\"tb\" class=\"hide\"></button></div>\n\n<script>\nconst $=id=>document.getElementById(id);\nconst ST={free:\"Sotuvda\",hold:\"Bron\",contract:\"Shartnoma\",sold:\"Sotilgan\"},SK=Object.keys(ST);\nconst COL={free:'var(--free)',hold:'var(--hold)',contract:'var(--contract)',sold:'var(--sold)'};\nlet U={},C=null,LOG=[],blk=null,flt=null,cur=null,busy=false;\nconst fmt=n=>n==null||n===''?'':Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g,' ');\nconst num=s=>{const d=String(s??'').replace(/[^\\d]/g,'');return d?Number(d):null};\nconst esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));\nconst unit=k=>C.units[k]||{s:'free',p:null,n:null,d:null};\nconst parts=k=>k.match(/\\d+/g).map(Number);\nconst label=k=>{const [b,f,x]=parts(k);return `${b}-blok \u00b7 ${f}-qavat \u00b7 ${x}-xonadon`};\nconst logName=k=>{const [b,f,x]=parts(k);return `${b}-blok ${f}-q. ${x}-x.`};\nconst cu=()=>C.currency==='USD'?'$':\"so'm\";\nconst short=p=>{if(!p)return '\u2014';if(C.currency==='USD')return '$'+(p>=1e6?(p/1e6).toFixed(2).replace(/\\.?0+$/,'')+'M':Math.round(p/1000)+'k');return (p/1e6).toFixed(p>=1e9?0:1).replace(/\\.0$/,'').replace('.',',')};\nconst today=()=>new Date(Date.now()+5*3600e3).toISOString().slice(0,10);\nconst late=u=>u.s==='hold'&&u.d&&u.d<today();\nconst when=t=>new Date(t*1000).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});\nlet tmr;function toast(t,err,act){$('tt').textContent=t;$('toast').className='on'+(err?' err':'');const b=$('tb');if(act){b.textContent=act[0];b.onclick=()=>{$('toast').className='';act[1]()};b.classList.remove('hide')}else b.classList.add('hide');clearTimeout(tmr);tmr=setTimeout(()=>$('toast').className='',act?6000:2600)}\nconst blocks=()=>[...new Set(Object.keys(U).map(k=>parts(k)[0]))].sort((a,b)=>a-b);\n\nfunction stats(){const c={free:0,hold:0,contract:0,sold:0};for(const k of Object.keys(U))c[unit(k).s]++;\n  $('stats').innerHTML=SK.map(s=>`<button class=\"stat\" style=\"--c:${COL[s]}\" data-f=\"${s}\" aria-pressed=\"${flt===s}\"><b>${c[s]}</b><span><i class=\"dot\"></i>${ST[s]}</span></button>`).join('')}\nfunction tabs(){$('tabs').innerHTML=blocks().map(b=>{const n=Object.keys(U).filter(k=>parts(k)[0]===b&&unit(k).s==='free').length;return `<button class=\"tab\" role=\"tab\" data-b=\"${b}\" aria-selected=\"${b===blk}\">${b}-blok<small>${n} sotuvda</small></button>`}).join('')}\nfunction board(){\n  const ks=Object.keys(U).filter(k=>parts(k)[0]===blk);const fl=[...new Set(ks.map(k=>parts(k)[1]))].sort((a,b)=>b-a),xs=[...new Set(ks.map(k=>parts(k)[2]))].sort((a,b)=>a-b);\n  const head=`<tr><th class=\"fl\" scope=\"col\">Qavat</th>${xs.map(x=>{const a=U[`b${blk}-q${fl[0]}-x${x}`]||{};return `<th scope=\"col\"><b>${x}-x.</b>${a.rooms} xona<i> \u00b7 </i>${String(a.area).replace('.',',')}</th>`}).join('')}</tr>`;\n  const rows=fl.map(f=>`<tr><th class=\"fl\" scope=\"row\">${f}</th>${xs.map(x=>{const k=`b${blk}-q${f}-x${x}`;if(!U[k])return '<td></td>';const u=unit(k);\n    return `<td><button class=\"cell${late(u)?' late':''}${flt&&u.s!==flt?' dim':''}\" style=\"--c:${COL[u.s]}\" data-k=\"${k}\" aria-label=\"${label(k)}, ${ST[u.s]}${u.p?', '+fmt(u.p)+' '+cu():''}${u.n?', izoh bor':''}\"><span class=\"st\">${ST[u.s]}</span><span class=\"pr${u.p?'':' no'}\">${short(u.p)}</span>${u.n?'<i class=\"nt\" aria-hidden=\"true\"></i>':''}</button></td>`}).join('')}</tr>`).join('');\n  $('board').innerHTML=`<table><thead>${head}</thead><tbody>${rows}</tbody></table>`;\n  $('unit').textContent=C.currency==='USD'?'$':\"mln so'm\";\n}\nfunction legend(){$('legend').innerHTML=SK.map(s=>`<span><i class=\"dot\" style=\"--c:${COL[s]}\"></i>${ST[s]}</span>`).join('')+`<span>\u26a0 bron muddati o'tgan</span><span><i class=\"dot\" style=\"--c:var(--ink)\"></i>izoh bor</span>`}\nfunction all(){stats();tabs();board();legend()}\n\n/* xonadon oynasi */\nlet ds='free';\nfunction setSt(s){ds=s;[...$('dst').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s));$('dholdw').classList.toggle('hide',s!=='hold');\n  if(s==='hold'&&!$('dd').value)$('dd').value=new Date(Date.now()+5*3600e3+3*864e5).toISOString().slice(0,10)}\nfunction ppm(){const p=num($('dp').value),a=U[cur].area;$('dpw').textContent=p&&a?`Jami ${fmt(p)} ${cu()} \u00b7 ${String(a).replace('.',',')} m\u00b2`:''}\nfunction open(k){if(!U[k])return;cur=k;const u=unit(k),a=U[k];\n  $('dt').textContent=label(k);$('ds').textContent=`${a.rooms} xonali \u00b7 ${String(a.area).replace('.',',')} m\u00b2`;\n  $('dst').innerHTML=SK.map(s=>`<button type=\"button\" data-s=\"${s}\" style=\"--c:${COL[s]}\"><i class=\"dot\"></i>${ST[s]}</button>`).join('');\n  document.querySelectorAll('.cu').forEach(e=>e.textContent=cu());\n  $('dp').value=fmt(u.p);$('dm').value=u.p&&a.area?fmt(Math.round(u.p/a.area)):'';$('dd').value=u.d||'';$('dn').value=u.n||'';setSt(u.s);ppm();\n  const h=LOG.filter(l=>l.what.startsWith(logName(k)+':'));\n  $('dh').innerHTML=h.slice(0,30).map(l=>`<li>${when(l.at)} \u00b7 <b>${esc(l.name||'\u2014')}</b><br>${esc(l.what.slice(logName(k).length+2))}</li>`).join('');\n  $('dhw').classList.toggle('hide',!h.length);$('dsave').disabled=false;$('dlg').showModal()}\n$('dst').onclick=e=>{const b=e.target.closest('button');if(b)setSt(b.dataset.s)};\n$('dp').oninput=e=>{const p=num(e.target.value);e.target.value=fmt(p);const a=U[cur].area;$('dm').value=p&&a?fmt(Math.round(p/a)):'';ppm()};\n$('dm').oninput=e=>{const m=num(e.target.value);e.target.value=fmt(m);const a=U[cur].area;$('dp').value=m&&a?fmt(Math.round(m*a/1000)*1000):'';ppm()};\nasync function patch(body){const r=await fetch('/api/admin/patch',{method:'POST',headers:{'content-type':'application/json','x-sv':'1'},body:JSON.stringify(body)});\n  if(r.status===401){toast(\"Sessiya tugagan. Botga /admin yozing.\",true);throw 0}const j=await r.json().catch(()=>({}));if(!j.ok){toast(\"Saqlanmadi. Qayta urinib ko'ring.\",true);throw 0}C=j.config;return j}\n$('dsave').onclick=async()=>{if(busy)return;busy=true;$('dsave').disabled=true;const k=cur,prev={...unit(k)};\n  const v={s:ds,p:num($('dp').value),d:ds==='hold'?($('dd').value||null):null,n:$('dn').value.trim()||null};\n  try{const j=await patch({units:{[k]:v}});$('dlg').close();all();hit(k);\n    toast(j.changed?`${label(k)}: ${ST[v.s]}${v.p?' \u00b7 '+fmt(v.p)+' '+cu():''}. Saqlandi`:\"O'zgarish yo'q\",false,j.changed?['Qaytarish',async()=>{try{await patch({units:{[k]:{s:prev.s,p:prev.p??null,d:prev.d??null,n:prev.n??null}}});all();hit(k);toast('Qaytarildi');refreshLog()}catch(_){}}]:null);refreshLog()}\n  catch(_){}finally{busy=false;$('dsave').disabled=false}};\nfunction hit(k){const c=document.querySelector(`.cell[data-k=\"${k}\"]`);if(c){c.classList.remove('hit');void c.offsetWidth;c.classList.add('hit');c.scrollIntoView({block:'nearest',inline:'nearest'})}}\ndocument.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close()}));\n\n/* sozlamalar */\nlet pend={};\n$('set').onclick=()=>{pend={};$('sshow').checked=C.showPrice;$('scur').value=C.currency;$('sblk').innerHTML=blocks().map(b=>`<option value=\"${b}\"${b===blk?' selected':''}>${b}-blok</option>`).join('');$('snote').textContent='';$('sm2').value='';\n  $('slog').innerHTML=LOG.slice(0,80).map(l=>`<li>${when(l.at)} \u00b7 <b>${esc(l.name||'\u2014')}</b><br>${esc(l.what)}</li>`).join('')||\"<li>Hali o'zgarish yo'q</li>\";$('sdlg').showModal()};\n$('sm2').oninput=e=>{e.target.value=fmt(num(e.target.value))};\n$('sfill').onclick=()=>{const m=num($('sm2').value),b=+$('sblk').value,only=$('sfree').checked;if(!m){$('snote').textContent=\"Avval 1 m\u00b2 narxini yozing\";return}\n  pend={};for(const k of Object.keys(U)){if(parts(k)[0]!==b||!U[k].area)continue;if(only&&unit(k).s!=='free')continue;pend[k]={p:Math.round(m*U[k].area/1000)*1000}}\n  $('snote').textContent=`${b}-blokdagi ${Object.keys(pend).length} ta xonadonga narx hisoblandi. Qo'llash uchun \"Saqlash\"ni bosing.`};\n$('ssave').onclick=async()=>{const body={showPrice:$('sshow').checked,currency:$('scur').value};if(Object.keys(pend).length)body.units=pend;\n  try{const j=await patch(body);pend={};$('sdlg').close();all();toast(j.changed?`Saqlandi: ${j.changed} ta o'zgarish`:\"O'zgarish yo'q\");refreshLog()}catch(_){}};\n\n/* qidiruv: \"5-3\" (tanlangan blok) yoki \"2-5-3\" */\n$('q').addEventListener('keydown',e=>{if(e.key!=='Enter')return;const n=(e.target.value.match(/\\d+/g)||[]).map(Number);let k=null;\n  if(n.length>=3)k=`b${n[0]}-q${n[1]}-x${n[2]}`;else if(n.length===2)k=`b${blk}-q${n[0]}-x${n[1]}`;\n  if(k&&U[k]){blk=parts(k)[0];all();hit(k);e.target.value='';e.target.blur();open(k)}else toast('Bunday xonadon topilmadi. Masalan: 5-3 yoki 2-5-3',true)});\n$('stats').onclick=e=>{const b=e.target.closest('.stat');if(!b)return;flt=flt===b.dataset.f?null:b.dataset.f;stats();board()};\n$('tabs').onclick=e=>{const b=e.target.closest('.tab');if(!b)return;blk=+b.dataset.b;tabs();board()};\n$('board').onclick=e=>{const c=e.target.closest('.cell');if(c)open(c.dataset.k)};\n\n/* Excel uchun CSV */\n$('csv').onclick=()=>{const rows=[['Blok','Qavat','Xonadon','Xona','Maydon m2','Holat','Narx ('+cu()+')','1 m2 narxi','Bron muddati','Izoh']];\n  for(const k of Object.keys(U).sort((a,b)=>{const x=parts(a),y=parts(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]})){const [b,f,x]=parts(k),u=unit(k),a=U[k];\n    rows.push([b,f,x,a.rooms,String(a.area).replace('.',','),ST[u.s],u.p||'',u.p&&a.area?Math.round(u.p/a.area):'',u.d||'',u.n||''])}\n  const csv='\ufeff'+rows.map(r=>r.map(v=>{const s=String(v);return /[\";\\n]/.test(s)?'\"'+s.replace(/\"/g,'\"\"')+'\"':s}).join(';')).join('\\r\\n');\n  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=`siyovush-xonadonlar-${today()}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};\n\nasync function load(first){const r=await fetch('/api/admin/state',{cache:'no-store'});\n  if(r.status===401){$('gate').textContent=\"Sessiya tugagan. Botga /admin yozib, yangi havola oling.\";$('gate').classList.remove('hide');$('main').classList.add('hide');return}\n  const j=await r.json();U=j.units;C=j.config;LOG=j.log||[];$('me').textContent=j.me+' \u00b7 sotuv paneli';\n  if(first){blk=blocks()[0];$('gate').classList.add('hide');$('main').classList.remove('hide')}all()}\nasync function refreshLog(){try{const j=await (await fetch('/api/admin/state',{cache:'no-store'})).json();if(j.ok)LOG=j.log||[]}catch(_){}}\n/* boshqa sotuvchilarning o'zgarishlari: 30 soniyada yangilanadi */\nsetInterval(()=>{if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]')&&!busy)load(false).catch(()=>{})},30000);\n$('out').onclick=async()=>{await fetch('/api/admin/logout',{method:'POST',headers:{'x-sv':'1'}}).catch(()=>{});location.replace('/')};\nload(true).catch(()=>{$('gate').textContent=\"Yuklab bo'lmadi. Sahifani yangilang.\"});\n</script></body></html>\n";

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const now = () => Math.floor(Date.now() / 1000);
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=15552000' };
const PRIV = { ...SEC, 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-frame-options': 'DENY' };
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEC, ...h } });
const html = (body, s = 200, h = {}) => new Response(body, { status: s, headers: { 'content-type': 'text/html; charset=utf-8', ...PRIV, ...h } });
const NOT_FOUND = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', ...PRIV } });

let schemaOk = false;
async function schema(env) {
  if (schemaOk) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sr_config(project TEXT PRIMARY KEY, json TEXT, updated_at INT, updated_by INT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sv_admins(id INT PRIMARY KEY, added_by INT, at INT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sv_tokens(hash TEXT PRIMARY KEY, uid INT, exp INT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sv_sessions(hash TEXT PRIMARY KEY, uid INT, exp INT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sv_log(id INTEGER PRIMARY KEY AUTOINCREMENT, at INT, uid INT, what TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS sv_kv(k TEXT PRIMARY KEY, v TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS users(id INT PRIMARY KEY, name TEXT, username TEXT)'),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS team(id INT PRIMARY KEY, role TEXT DEFAULT 'manager', mention INT DEFAULT 1, dm INT DEFAULT 1)")
  ]);
  schemaOk = true;
}

// Xonadonlar ro'yxati sayt rejasidan (plans.json) olinadi: faqat mavjud xonadonlarni saqlash mumkin.
let unitsCache = null, unitsAt = 0;
async function units() {
  if (unitsCache && Date.now() - unitsAt < 600000) return unitsCache;
  const r = await fetch(ORIGIN + '/plans.json', { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) { if (unitsCache) return unitsCache; throw new Error('plans ' + r.status); }
  const P = await r.json(), out = {};
  for (const b of Object.keys(P)) for (const f of FLOORS) for (const a of P[b].apts || []) out[`b${b}-q${f}-x${a.n}`] = { area: Number(a.area) || null, rooms: a.rooms };
  unitsCache = out; unitsAt = Date.now();
  return out;
}
function num(v, lo, hi) { if (v === null || v === '' || v === undefined) return null; const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n) : null; }
// Kiruvchi ma'lumotni qat'iy tekshirish: noma'lum kalit va maydonlar tashlanadi.
function normalize(c, U) {
  const out = { currency: c?.currency === 'USD' ? 'USD' : 'UZS', showPrice: !!c?.showPrice, units: {} };
  for (const k of Object.keys(U)) {
    const u = c?.units?.[k] || {};
    const s = STATUS.includes(u.s) ? u.s : 'free', p = num(u.p, 1, 1e13);
    const n = String(u.n ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 300) || null; // ichki izoh (mijoz, telefon) — saytga chiqmaydi
    const d = /^\d{4}-\d{2}-\d{2}$/.test(u.d || '') ? u.d : null; // bron muddati
    if (s !== 'free' || p !== null || n || d) out.units[k] = { s, p, n, d: s === 'hold' ? d : null };
  }
  return out;
}
async function getConfig(env) {
  const r = await env.DB.prepare('SELECT json, updated_at FROM sr_config WHERE project=?').bind(PROJECT).first();
  let c = {}; try { c = r ? JSON.parse(r.json) : {}; } catch { }
  return { c: normalize(c, await units()), at: r?.updated_at || null };
}

async function role(env, uid) {
  const t = await env.DB.prepare("SELECT role FROM team WHERE id=? AND role IN ('owner','admin')").bind(uid).first().catch(() => null);
  if (t) return 'avvall';
  const a = await env.DB.prepare('SELECT id FROM sv_admins WHERE id=?').bind(uid).first();
  return a ? 'client' : null; // ro'yxatdan olib tashlansa sessiya darhol to'xtaydi
}
async function session(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)sv=([0-9a-f]{64})/);
  if (!m) return null;
  const s = await env.DB.prepare('SELECT uid, exp FROM sv_sessions WHERE hash=?').bind(await sha(m[1])).first();
  if (!s || s.exp < now()) return null;
  return (await role(env, s.uid)) ? s.uid : null;
}
// CSRF: SameSite=Strict cookie + maxsus sarlavha + Origin tekshiruvi
const sameOrigin = req => { const o = req.headers.get('origin'); return (!o || o === new URL(req.url).origin) && req.headers.get('x-sv') === '1'; };
async function log(env, uid, what) { await env.DB.prepare('INSERT INTO sv_log(at,uid,what) VALUES(?,?,?)').bind(now(), uid, what.slice(0, 300)).run(); }
const SNAME = { free: 'sotuvda', hold: 'bron', contract: 'shartnoma', sold: 'sotilgan' };
function diff(a, b) {
  const ch = [];
  if (a.currency !== b.currency) ch.push('valyuta: ' + b.currency);
  if (a.showPrice !== b.showPrice) ch.push(b.showPrice ? "narxlar saytda ko'rinadi" : 'narxlar yashirildi');
  const keys = new Set([...Object.keys(a.units), ...Object.keys(b.units)]);
  for (const k of [...keys].sort()) {
    const x = a.units[k] || { s: 'free', p: null, n: null, d: null }, y = b.units[k] || { s: 'free', p: null, n: null, d: null };
    const m = k.match(/^b(\d+)-q(\d+)-x(\d+)$/), name = `${m[1]}-blok ${m[2]}-q. ${m[3]}-x.`;
    const parts = [];
    if (x.s !== y.s) parts.push(SNAME[y.s]);
    if ((x.p ?? null) !== (y.p ?? null)) parts.push(y.p == null ? "narx o'chirildi" : 'narx ' + y.p.toLocaleString('ru-RU'));
    if ((x.d ?? null) !== (y.d ?? null) && y.d) parts.push('bron ' + y.d.split('-').reverse().join('.') + ' gacha');
    if ((x.n ?? null) !== (y.n ?? null)) parts.push(y.n ? 'izoh: ' + y.n : "izoh o'chirildi");
    if (parts.length) ch.push(name + ': ' + parts.join(', '));
  }
  return ch;
}

async function api(req, env, url) {
  await schema(env);
  const p = url.pathname, origin = req.headers.get('origin') || '';
  if (p === '/api/config' && (req.method === 'GET' || req.method === 'OPTIONS')) {
    const cors = { 'access-control-allow-origin': CORS_OK.includes(origin) ? origin : 'https://avvall.uz', vary: 'origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'access-control-allow-methods': 'GET' } });
    const { c, at } = await getConfig(env);
    const pub = { currency: c.currency, showPrice: c.showPrice, at, units: {} };
    for (const [k, u] of Object.entries(c.units)) if (u.s !== 'free' || (c.showPrice && u.p)) pub.units[k] = { s: u.s, p: c.showPrice ? u.p : null };
    return json(pub, 200, { ...cors, 'cache-control': 'public, max-age=15' });
  }
  if (p === '/api/admin/login' && req.method === 'POST') {
    if (!sameOrigin(req)) return json({ ok: false }, 403);
    let b; try { b = await req.json(); } catch { return json({ ok: false }, 400); }
    const tok = String(b?.token || '');
    if (!/^[0-9a-f]{64}$/.test(tok)) return json({ ok: false, err: 'token' }, 400);
    const h = await sha(tok);
    const t = await env.DB.prepare('SELECT uid, exp FROM sv_tokens WHERE hash=?').bind(h).first();
    await env.DB.prepare('DELETE FROM sv_tokens WHERE hash=? OR exp<?').bind(h, now()).run(); // bir martalik
    if (!t || t.exp < now() || !(await role(env, t.uid))) return json({ ok: false, err: 'expired' }, 401);
    const sid = rand(32);
    await env.DB.prepare('INSERT INTO sv_sessions(hash,uid,exp) VALUES(?,?,?)').bind(await sha(sid), t.uid, now() + 7 * 86400).run();
    await env.DB.prepare('DELETE FROM sv_sessions WHERE exp<?').bind(now()).run();
    await log(env, t.uid, 'kirdi');
    return json({ ok: true }, 200, { 'set-cookie': `sv=${sid}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${7 * 86400}` });
  }
  if (p === '/api/admin/logout' && req.method === 'POST') {
    if (!sameOrigin(req)) return json({ ok: false }, 403);
    const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)sv=([0-9a-f]{64})/);
    if (m) await env.DB.prepare('DELETE FROM sv_sessions WHERE hash=?').bind(await sha(m[1])).run();
    return json({ ok: true }, 200, { 'set-cookie': 'sv=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' });
  }
  if (p.startsWith('/api/admin/')) {
    const uid = await session(req, env);
    if (!uid) return json({ ok: false, err: 'auth' }, 401);
    if (p === '/api/admin/state' && req.method === 'GET') {
      const { c, at } = await getConfig(env);
      const u = await env.DB.prepare('SELECT name FROM users WHERE id=?').bind(uid).first();
      const lg = (await env.DB.prepare('SELECT l.at, l.what, u.name FROM sv_log l LEFT JOIN users u ON u.id=l.uid ORDER BY l.id DESC LIMIT 300').all()).results;
      return json({ ok: true, me: u?.name || String(uid), config: c, at, units: await units(), log: lg });
    }
    if (!sameOrigin(req)) return json({ ok: false }, 403);
    // Bir yoki bir nechta xonadonni o'zgartirish: boshqa sotuvchilarning bir vaqtdagi o'zgarishlari yo'qolmaydi (updated_at bo'yicha CAS, 4 urinish)
    if (p === '/api/admin/patch' && req.method === 'POST') {
      const raw = await req.text();
      if (raw.length > 100000) return json({ ok: false, err: 'big' }, 413);
      let body; try { body = JSON.parse(raw); } catch { return json({ ok: false, err: 'invalid' }, 400); }
      const U = await units();
      for (let i = 0; i < 4; i++) {
        const cur = await getConfig(env), next = JSON.parse(JSON.stringify(cur.c));
        if (body?.currency !== undefined) next.currency = body.currency;
        if (body?.showPrice !== undefined) next.showPrice = !!body.showPrice;
        for (const [k, v] of Object.entries(body?.units || {})) if (U[k] && v && typeof v === 'object') next.units[k] = { ...(next.units[k] || { s: 'free', p: null, n: null, d: null }), ...v };
        const c = normalize(next, U), ch = diff(cur.c, c);
        if (!ch.length) return json({ ok: true, config: c, at: cur.at, changed: 0 });
        const at = Math.max(now(), (cur.at || 0) + 1);
        await env.DB.prepare('INSERT OR IGNORE INTO sr_config(project,json,updated_at,updated_by) VALUES(?,?,?,?)').bind(PROJECT, '{}', 0, uid).run();
        const r = await env.DB.prepare('UPDATE sr_config SET json=?, updated_at=?, updated_by=? WHERE project=? AND IFNULL(updated_at,0)=?').bind(JSON.stringify(c), at, uid, PROJECT, cur.at || 0).run();
        if (!r?.meta || r.meta.changes === 1) {
          for (const line of ch) await log(env, uid, line);
          return json({ ok: true, config: c, at, changed: ch.length });
        }
      }
      return json({ ok: false, err: 'busy' }, 409);
    }
    if (p === '/api/admin/config' && req.method === 'PUT') {
      const raw = await req.text();
      if (raw.length > 100000) return json({ ok: false, err: 'big' }, 413);
      let body; try { body = JSON.parse(raw); } catch { return json({ ok: false, err: 'invalid' }, 400); }
      const U = await units(), cur = await getConfig(env);
      // Boshqa admin orada saqlagan bo'lsa ustidan yozmaymiz
      if (body?.base !== undefined && body.base !== cur.at) return json({ ok: false, err: 'conflict', at: cur.at }, 409);
      const c = normalize(body?.config, U), ch = diff(cur.c, c);
      if (!ch.length) return json({ ok: true, config: c, at: cur.at, changed: 0 });
      const at = now();
      await env.DB.prepare('INSERT INTO sr_config(project,json,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(project) DO UPDATE SET json=excluded.json, updated_at=excluded.updated_at, updated_by=excluded.updated_by')
        .bind(PROJECT, JSON.stringify(c), at, uid).run();
      for (const line of ch) await log(env, uid, line);
      return json({ ok: true, config: c, at, changed: ch.length });
    }
    return json({ ok: false }, 404);
  }
  return json({ ok: false }, 404);
}


// ---------- Telegram bot (alohida, faqat Siyovush House boshqaruvi uchun) ----------
const TOK = env => String(env.SV_BOT_TOKEN || '').replace(/\s+/g, '');
const escH = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${TOK(env)}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!j.ok) console.log('tg', method, JSON.stringify(j).slice(0, 300)); return j;
}
const hookSecret = async env => (await sha('siyovush-bot:' + TOK(env))).slice(0, 48);
async function kvget(env, k) { const r = await env.DB.prepare('SELECT v FROM sv_kv WHERE k=?').bind(k).first(); return r ? r.v : null; }
async function kvset(env, k, v) { await env.DB.prepare('INSERT INTO sv_kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, v).run(); }
let hookOk = false;
async function ensureHook(env, origin) {
  if (hookOk || !TOK(env) || origin !== MAIN) return;
  const want = await sha('hook:' + TOK(env) + origin);
  if ((await kvget(env, 'hook')) === want) { hookOk = true; return; }
  const r = await tg(env, 'setWebhook', { url: origin + '/tg', secret_token: await hookSecret(env), allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
  if (!r.ok) return;
  await tg(env, 'setMyCommands', { commands: [{ command: 'admin', description: 'Boshqaruv paneliga kirish' }, { command: 'adminlar', description: "Adminlar ro'yxati (egasi uchun)" }] });
  await kvset(env, 'hook', want); hookOk = true;
}
const ownerKb = { keyboard: [[{ text: "➕ Admin qo'shish", request_users: { request_id: 1, user_is_bot: false, max_quantity: 10, request_name: true, request_username: true } }], [{ text: '🔓 Panelga kirish' }, { text: '👥 Adminlar' }]], resize_keyboard: true };
const adminKb = { keyboard: [[{ text: '🔓 Panelga kirish' }]], resize_keyboard: true };
async function sendLink(env, chat, uid) {
  const tok = rand(32);
  await env.DB.prepare('INSERT INTO sv_tokens(hash,uid,exp) VALUES(?,?,?)').bind(await sha(tok), uid, now() + 900).run();
  await env.DB.prepare('DELETE FROM sv_tokens WHERE exp<?').bind(now()).run();
  return tg(env, 'sendMessage', { chat_id: chat, parse_mode: 'HTML', protect_content: true, disable_web_page_preview: true,
    text: "🏗 <b>Siyovush House boshqaruvi</b>\n\nXonadon narxlari va holatlari: sotuvda, bron, shartnoma, sotilgan.\nHavola <b>15 daqiqa</b> ishlaydi va <b>bir marta</b> ochiladi. Hech kimga yubormang.",
    reply_markup: { inline_keyboard: [[{ text: '🔓 Panelni ochish', url: MAIN + '/k/' + tok }]] } });
}
async function adminList(env, chat) {
  const rows = (await env.DB.prepare('SELECT a.id, u.name, u.username FROM sv_admins a LEFT JOIN users u ON u.id=a.id ORDER BY u.name').all()).results;
  let s = '👥 <b>Panel adminlari</b>\nUlar narx va holatlarni o\'zgartira oladi. Kirish uchun shu botga /admin yozadi.\n';
  s += rows.length ? rows.map(r => `\n• ${escH(r.name || r.id)}${r.username ? ' @' + escH(r.username) : ''}`).join('') : "\nHali hech kim qo'shilmagan.";
  s += "\n\nQo'shish: pastdagi <b>➕ Admin qo'shish</b> tugmasi.";
  return tg(env, 'sendMessage', { chat_id: chat, parse_mode: 'HTML', text: s, reply_markup: { inline_keyboard: rows.map(r => [{ text: "🗑 " + String(r.name || r.id).slice(0, 28), callback_data: 'rm:' + r.id }]) } });
}
async function saveUser(env, f) {
  if (!f) return;
  const name = [f.first_name, f.last_name].filter(Boolean).join(' ') || f.username || String(f.id);
  await env.DB.prepare('INSERT INTO users(id,name,username) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, username=excluded.username').bind(f.id, name, f.username || null).run();
}
async function onUpdate(env, u) {
  if (u.callback_query) {
    const q = u.callback_query, ans = (text, alert = false) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text, show_alert: alert });
    if ((await role(env, q.from.id)) !== 'avvall') return ans('Faqat egasi uchun', true);
    const m = String(q.data || '').match(/^rm:(\d+)$/);
    if (!m) return ans('');
    await env.DB.prepare('DELETE FROM sv_admins WHERE id=?').bind(+m[1]).run();
    await env.DB.prepare('DELETE FROM sv_sessions WHERE uid=?').bind(+m[1]).run();
    await log(env, q.from.id, 'admin olib tashlandi: ' + m[1]);
    await adminList(env, q.message.chat.id);
    return ans("Olib tashlandi");
  }
  const m = u.message;
  if (!m || m.chat?.type !== 'private') return;
  await saveUser(env, m.from);
  const uid = m.from.id, chat = m.chat.id, text = (m.text || '').trim(), cmd = text.split(/[\s@]/)[0];
  const r = await role(env, uid);
  if (!r) return tg(env, 'sendMessage', { chat_id: chat, text: `Salom! Bu Siyovush House boshqaruv boti. Sizda kirish huquqi yo'q.\nAdmin sizni qo'shishi uchun ID raqamingiz: ${uid}` });
  if (m.users_shared && r === 'avvall') {
    for (const x of m.users_shared.users || []) {
      const name = [x.first_name, x.last_name].filter(Boolean).join(' ') || x.username || String(x.user_id);
      await env.DB.prepare('INSERT INTO users(id,name,username) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name').bind(x.user_id, name, x.username || null).run();
      await env.DB.prepare('INSERT INTO sv_admins(id,added_by,at) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING').bind(x.user_id, uid, now()).run();
      await log(env, uid, 'admin qo\'shildi: ' + name);
    }
    await tg(env, 'sendMessage', { chat_id: chat, text: `✅ ${(m.users_shared.users || []).length} ta admin qo'shildi. Ular shu botga /start, keyin /admin yozib panelga kiradi.` });
    return adminList(env, chat);
  }
  if (r === 'avvall' && (cmd === '/adminlar' || text === '👥 Adminlar')) return adminList(env, chat);
  if (cmd === '/start' || cmd === '/admin' || text === '🔓 Panelga kirish') {
    if (cmd === '/start') await tg(env, 'sendMessage', { chat_id: chat, text: r === 'avvall' ? "Salom! Siz egasisiz: panelga kirish va adminlarni boshqarish pastdagi tugmalarda." : 'Salom! Panelga kirish uchun pastdagi tugmani bosing.', reply_markup: r === 'avvall' ? ownerKb : adminKb });
    return sendLink(env, chat, uid);
  }
  return tg(env, 'sendMessage', { chat_id: chat, text: "Panelga kirish uchun /admin yozing.", reply_markup: r === 'avvall' ? ownerKb : adminKb });
}

const LOGIN_HTML = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Kirish</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#14110f;color:#efe7dc;font:16px/1.5 system-ui,sans-serif}main{width:min(360px,90vw);text-align:center}h1{font-weight:500;font-size:22px;margin:0 0 8px}p{color:#a99d8f;margin:0 0 24px}button{width:100%;padding:14px;border:0;border-radius:12px;background:#c9a66b;color:#14110f;font:600 16px system-ui;cursor:pointer}button:disabled{opacity:.5}#e{color:#e8907a;margin-top:16px;min-height:1.5em}</style></head>
<body><main><h1>Siyovush House</h1><p>Boshqaruv paneliga kirish</p><button id="b">Kirish</button><div id="e" role="alert"></div></main>
<script>const b=document.getElementById('b'),e=document.getElementById('e'),t=location.pathname.split('/')[2]||'';history.replaceState(null,'','/k/');
b.onclick=async()=>{b.disabled=true;e.textContent='';try{const r=await fetch('/api/admin/login',{method:'POST',headers:{'content-type':'application/json','x-sv':'1'},body:JSON.stringify({token:t})});
if(r.ok){location.replace('/boshqaruv');return}e.textContent="Havola eskirgan yoki ishlatilgan. Botda /admin buyrug'ini qayta yuboring."}catch(_){e.textContent="Tarmoq xatosi. Qayta urinib ko'ring."}b.disabled=false}</script></body></html>`;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/tg' && req.method === 'POST') {
      if (!TOK(env) || req.headers.get('x-telegram-bot-api-secret-token') !== await hookSecret(env)) return new Response('no', { status: 403 });
      await schema(env);
      try { await onUpdate(env, await req.json()); } catch (e) { console.log('tg err', e.stack); }
      return new Response('ok');
    }
    // Asosiy domen: eski manzillar va www yangi domenga doimiy yo'naltiriladi
    if (url.hostname === 'siyovush.avvall.uz' || url.hostname === 'www.siyovushhouse.uz')
      return Response.redirect(MAIN + p + url.search, 301);
    if (TOK(env) && ctx) ctx.waitUntil(schema(env).then(() => ensureHook(env, url.origin)).catch(e => console.log('hook', e.stack)));
    if (p.startsWith('/api/')) {
      try { return await api(req, env, url); } catch (e) { console.log('api', e.stack); return json({ ok: false, err: 'server' }, 500); }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    // Bir martalik kirish sahifasi: token haqiqiy bo'lmasa 404. Token faqat POST bilan sarflanadi (havola ko'rinishi uni yo'qotmaydi).
    const km = p.match(/^\/k\/([0-9a-f]{64})$/);
    if (km) {
      await schema(env);
      const t = await env.DB.prepare('SELECT exp FROM sv_tokens WHERE hash=?').bind(await sha(km[1])).first();
      return t && t.exp >= now() ? html(LOGIN_HTML) : NOT_FOUND();
    }
    if (p === '/boshqaruv' || p === '/boshqaruv/') {
      await schema(env);
      return (await session(req, env)) ? html(ADMIN_HTML, 200, { 'content-security-policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }) : NOT_FOUND();
    }
    if (p.includes('..')) return NOT_FOUND();
    let path = p;
    if (path.endsWith('/')) path += 'index.html';
    const up = await fetch(ORIGIN + path + url.search, { method: req.method, cf: { cacheTtl: 60, cacheEverything: true } });
    const h = new Headers(up.headers);
    for (const [k, v] of Object.entries(SEC)) h.set(k, v);
    h.set('x-robots-tag', 'noindex, nofollow');
    h.delete('link');
    h.set('cache-control', /\.(html|json)$/.test(path) ? 'no-cache' : 'public, max-age=86400');
    return new Response(up.body, { status: up.status, headers: h });
  }
};
