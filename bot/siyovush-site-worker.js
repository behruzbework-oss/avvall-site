// YIG'ILGAN FAYL: tahrirlamang, siyovush-worker.src.js va siyovush-admin.html ni o'zgartirib build-siyovush-worker.py ni ishga tushiring.
// siyovush.avvall.uz — Siyovush House showroom + yashirin boshqaruv paneli.
// Statik fayllar avvall.uz/siyovush/ (GitHub Pages) dan proxy qilinadi.
// Narx va holatlar D1 da (env.DB = avvall-bot-db, bot bilan umumiy): sr_config (project='siyovush').
// Kirish: alohida Telegram bot (secret SV_BOT_TOKEN) /admin -> bir martalik havola /k/<token> (15 daq) -> 7 kunlik sessiya cookie.
// Bot webhook'i o'zi ulanadi: siyovush.avvall.uz ga birinchi so'rovda setWebhook (token o'zgarsa qayta).
// Egasi = AVVALL jamoasidagi owner/admin; u botda mijoz xodimlarini qo'shadi/o'chiradi (sv_admins).
// /boshqaruv sessiyasiz 404 qaytaradi: oddiy foydalanuvchi panel borligini ham ko'rmaydi.
// Bu fayl manba; Cloudflare'ga build-siyovush-worker.py yig'gan siyovush-site-worker.js qo'yiladi.
const ORIGIN = 'https://avvall.uz/siyovush';
const PROJECT = 'siyovush';
const FLOORS = [2, 3, 4, 5, 6, 7, 8, 9];
const STATUS = ['free', 'hold', 'contract', 'sold'];
const CORS_OK = ['https://avvall.uz', 'https://www.avvall.uz', 'https://siyovush.avvall.uz'];
const ADMIN_HTML = "<!doctype html>\n<html lang=\"uz\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\">\n<title>Siyovush House \u00b7 Boshqaruv</title>\n<style>\n:root{--bg:#12100e;--panel:#1b1815;--line:#2e2924;--ink:#efe7dc;--mute:#9d9184;--gold:#d9b673;--free:#63d49b;--hold:#f0c355;--contract:#7fb2f0;--sold:#e8776b}\n*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,-apple-system,\"Segoe UI\",sans-serif}\nbutton,input,select{font:inherit;color:inherit}\nbutton{cursor:pointer}\n:focus-visible{outline:2px solid var(--gold);outline-offset:2px}\nheader{display:flex;align-items:center;gap:12px;padding:14px 20px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:5}\nheader h1{font-size:17px;font-weight:600;margin:0}header h1 span{color:var(--mute);font-weight:400}\nheader .me{margin-left:auto;color:var(--mute);font-size:14px}\n.btn{border:1px solid var(--line);background:var(--panel);border-radius:10px;padding:8px 14px}\n.btn:hover{border-color:#4a4239}\n.btn.pri{background:var(--gold);border-color:var(--gold);color:#17130f;font-weight:600}\n.btn:disabled{opacity:.45;cursor:default}\nmain{max-width:1280px;margin:0 auto;padding:20px 20px 120px}\n.sum{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px}\n.sum div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 16px;min-width:120px}\n.sum b{display:block;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}.sum small{color:var(--mute)}\n.sum i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}\n.tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}\n.seg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden}\n.seg button{border:0;background:var(--panel);padding:8px 14px;border-right:1px solid var(--line)}\n.seg button:last-child{border-right:0}\n.seg button[aria-pressed=true]{background:#3a3128;color:var(--gold)}\nlabel.chk{display:inline-flex;align-items:center;gap:8px;color:var(--mute)}\n.bulk{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin-bottom:20px}\n.bulk input{width:150px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:7px 10px}\n.bulk span{color:var(--mute)}\nh2{font-size:15px;font-weight:600;margin:26px 0 10px;color:var(--gold)}\n.floor{display:grid;grid-template-columns:56px 1fr;gap:10px;margin-bottom:10px;align-items:start}\n.floor>b{padding-top:12px;color:var(--mute);font-weight:500;font-size:14px}\n.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:8px}\n.apt{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--c);border-radius:10px;padding:9px 10px}\n.apt.ch{box-shadow:0 0 0 1px var(--gold) inset}\n.apt .t{display:flex;justify-content:space-between;font-size:13px;color:var(--mute);margin-bottom:6px}\n.apt .t b{color:var(--ink);font-weight:600}\n.apt select{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 8px;margin-bottom:6px;color:var(--c)}\n.apt select option{color:var(--ink)}\n.apt input{width:100%;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 8px;font-variant-numeric:tabular-nums}\n.apt .m2{font-size:12px;color:var(--mute);margin-top:4px;min-height:1.2em}\n.save{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;align-items:center;justify-content:flex-end;padding:12px 20px;background:rgba(18,16,14,.96);border-top:1px solid var(--line);z-index:6}\n.save span{margin-right:auto;color:var(--mute)}\n.save span.err{color:var(--sold)}\n.log{margin-top:34px}\n.log li{color:var(--mute);font-size:13px;padding:6px 0;border-bottom:1px solid var(--line);list-style:none}\n.log ul{padding:0;margin:0}.log li b{color:var(--ink);font-weight:500}\n.hide{display:none!important}\n#gate{min-height:70vh;display:grid;place-items:center;color:var(--mute)}\n@media (max-width:640px){header{padding:12px 14px}main{padding:14px 12px 120px}.floor{grid-template-columns:1fr}.floor>b{padding:0}.row{grid-template-columns:1fr 1fr}.me{display:none}.seg{max-width:100%;overflow-x:auto}.seg button{white-space:nowrap}.sum{display:grid;grid-template-columns:1fr 1fr}.sum div{min-width:0}}\n</style></head><body>\n<header><h1>Siyovush House <span>\u00b7 Boshqaruv</span></h1><span class=\"me\" id=\"me\"></span><button class=\"btn\" id=\"out\">Chiqish</button></header>\n<div id=\"gate\">Yuklanmoqda\u2026</div>\n<main id=\"main\" class=\"hide\">\n  <section class=\"sum\" id=\"sum\" aria-label=\"Umumiy holat\"></section>\n  <div class=\"tools\">\n    <div class=\"seg\" id=\"blk\" role=\"group\" aria-label=\"Blok\"></div>\n    <div class=\"seg\" id=\"flt\" role=\"group\" aria-label=\"Holat bo'yicha\"></div>\n    <label class=\"chk\">Valyuta <select id=\"cur\" class=\"btn\"><option value=\"UZS\">so'm</option><option value=\"USD\">$</option></select></label>\n    <label class=\"chk\"><input type=\"checkbox\" id=\"show\"> Narxlar saytda ko'rinsin</label>\n  </div>\n  <div class=\"bulk\">\n    <span>Tez to'ldirish: 1 m\u00b2 narxi</span><input id=\"m2\" inputmode=\"numeric\" placeholder=\"masalan 9 500 000\" aria-label=\"1 m\u00b2 narxi\">\n    <button class=\"btn\" id=\"m2free\">Sotuvdagilarga qo'llash</button><button class=\"btn\" id=\"m2all\">Tanlangan blokdagi hammasiga</button>\n    <span id=\"m2note\"></span>\n  </div>\n  <div id=\"grid\"></div>\n  <section class=\"log\"><h2>Oxirgi o'zgarishlar</h2><ul id=\"log\"></ul></section>\n</main>\n<div class=\"save\" id=\"bar\"><span id=\"msg\">O'zgarish yo'q</span><button class=\"btn\" id=\"undo\" disabled>Bekor qilish</button><button class=\"btn pri\" id=\"save\" disabled>Saqlash</button></div>\n<script>\nconst $=id=>document.getElementById(id);\nconst ST={free:\"Sotuvda\",hold:\"Bron\",contract:\"Shartnoma\",sold:\"Sotilgan\"};\nconst COL={free:'var(--free)',hold:'var(--hold)',contract:'var(--contract)',sold:'var(--sold)'};\nlet U={},base=null,orig=null,cfg=null,blk='1',flt='all';\nconst clone=o=>JSON.parse(JSON.stringify(o));\nconst fmt=n=>n==null?'':Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g,' ');\nconst parse=s=>{const d=String(s).replace(/[^\\d]/g,'');return d?Number(d):null};\nconst esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));\nconst unit=k=>cfg.units[k]||{s:'free',p:null};\nconst setU=(k,v)=>{const u={...unit(k),...v};if(u.s==='free'&&u.p==null)delete cfg.units[k];else cfg.units[k]=u};\nconst same=(a,b)=>(a?.s||'free')===(b?.s||'free')&&(a?.p??null)===(b?.p??null);\nconst cur=()=>cfg.currency==='USD'?'$':\"so'm\";\nconst keys=()=>Object.keys(U).sort((a,b)=>{const p=k=>k.match(/\\d+/g).map(Number);const x=p(a),y=p(b);return x[0]-y[0]||y[1]-x[1]||x[2]-y[2]});\nfunction changes(){let n=0;for(const k of Object.keys(U))if(!same(orig.units[k],cfg.units[k]))n++;if(orig.currency!==cfg.currency)n++;if(orig.showPrice!==cfg.showPrice)n++;return n}\nfunction bar(t,err){const n=changes();$('msg').textContent=t||(n?n+\" ta o'zgarish saqlanmagan\":\"O'zgarish yo'q\");$('msg').className=err?'err':'';$('save').disabled=!n;$('undo').disabled=!n}\nfunction summary(){const c={free:0,hold:0,contract:0,sold:0};let sum=0;for(const k of Object.keys(U)){const u=unit(k);c[u.s]++;if((u.s==='sold'||u.s==='contract')&&u.p)sum+=u.p}\n  $('sum').innerHTML=Object.keys(ST).map(s=>`<div><b>${c[s]}</b><small><i style=\"background:${COL[s]}\"></i>${ST[s]}</small></div>`).join('')+`<div><b>${Object.keys(U).length}</b><small>Jami xonadon</small></div>`+(sum?`<div><b>${fmt(sum)}</b><small>Sotilgan + shartnoma, ${cur()}</small></div>`:'')}\nfunction tabs(){const bs=[...new Set(Object.keys(U).map(k=>k.match(/^b(\\d+)/)[1]))];\n  $('blk').innerHTML=bs.map(b=>`<button aria-pressed=\"${b===blk}\" data-b=\"${b}\">${b}-blok</button>`).join('');\n  $('flt').innerHTML=[['all','Hammasi'],...Object.entries(ST)].map(([v,t])=>`<button aria-pressed=\"${v===flt}\" data-f=\"${v}\">${t}</button>`).join('')}\nfunction card(k){const u=unit(k),a=U[k],n=k.match(/x(\\d+)$/)[1],ch=!same(orig.units[k],cfg.units[k]);\n  const m2=u.p&&a.area?fmt(u.p/a.area)+' '+cur()+' / m\u00b2':'';\n  return `<div class=\"apt${ch?' ch':''}\" style=\"--c:${COL[u.s]}\" data-k=\"${k}\"><div class=\"t\"><span><b>${n}-x.</b> \u00b7 ${a.rooms} xona</span><span>${String(a.area).replace('.',',')} m\u00b2</span></div>\n   <select aria-label=\"${n}-xonadon holati\">${Object.entries(ST).map(([v,t])=>`<option value=\"${v}\"${v===u.s?' selected':''}>${t}</option>`).join('')}</select>\n   <input inputmode=\"numeric\" aria-label=\"${n}-xonadon narxi, ${cur()}\" placeholder=\"Narx, ${cur()}\" value=\"${fmt(u.p)}\"><div class=\"m2\">${m2}</div></div>`}\nfunction grid(){const by={};for(const k of keys()){const [,b,f]=k.match(/^b(\\d+)-q(\\d+)/);if(b!==blk)continue;if(flt!=='all'&&unit(k).s!==flt)continue;(by[f]=by[f]||[]).push(k)}\n  const fl=Object.keys(by).sort((a,b)=>b-a);\n  $('grid').innerHTML=fl.length?`<h2>${blk}-blok</h2>`+fl.map(f=>`<div class=\"floor\"><b>${f}-qavat</b><div class=\"row\">${by[f].map(card).join('')}</div></div>`).join(''):'<p style=\"color:var(--mute)\">Bu filtr bo\\'yicha xonadon yo\\'q.</p>'}\nfunction logs(l){$('log').innerHTML=l.length?l.map(x=>`<li><b>${esc(x.name||'\u2014')}</b> \u00b7 ${new Date(x.at*1000).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})} \u00b7 ${esc(x.what)}</li>`).join(''):\"<li>Hali o'zgarish yo'q</li>\"}\nfunction all(){summary();tabs();grid();bar();$('cur').value=cfg.currency;$('show').checked=cfg.showPrice}\nasync function load(){const r=await fetch('/api/admin/state',{cache:'no-store'});if(r.status===401){$('gate').textContent=\"Sessiya tugagan. Botda /admin buyrug'ini qayta yuboring.\";$('main').classList.add('hide');$('gate').classList.remove('hide');return}\n  const j=await r.json();U=j.units;base=j.at;orig=j.config;cfg=clone(orig);$('me').textContent=j.me;logs(j.log);$('gate').classList.add('hide');$('main').classList.remove('hide');all()}\n$('grid').addEventListener('change',e=>{const c=e.target.closest('.apt');if(!c)return;const k=c.dataset.k;\n  if(e.target.tagName==='SELECT'){setU(k,{s:e.target.value});c.outerHTML=card(k);summary();bar()}});\n$('grid').addEventListener('input',e=>{if(e.target.tagName!=='INPUT')return;const c=e.target.closest('.apt'),k=c.dataset.k;setU(k,{p:parse(e.target.value)});\n  const u=unit(k),a=U[k];c.querySelector('.m2').textContent=u.p&&a.area?fmt(u.p/a.area)+' '+cur()+' / m\u00b2':'';c.classList.toggle('ch',!same(orig.units[k],cfg.units[k]));bar()});\n$('grid').addEventListener('focusout',e=>{if(e.target.tagName==='INPUT'){const k=e.target.closest('.apt').dataset.k;e.target.value=fmt(unit(k).p);summary()}});\n$('blk').onclick=e=>{const b=e.target.closest('button');if(b){blk=b.dataset.b;tabs();grid()}};\n$('flt').onclick=e=>{const b=e.target.closest('button');if(b){flt=b.dataset.f;tabs();grid()}};\n$('cur').onchange=e=>{cfg.currency=e.target.value;all()};\n$('show').onchange=e=>{cfg.showPrice=e.target.checked;bar()};\n$('m2').oninput=e=>{const v=parse(e.target.value);e.target.value=fmt(v)};\nconst bulk=onlyFree=>{const v=parse($('m2').value);if(!v){$('m2note').textContent='Avval 1 m\u00b2 narxini yozing';return}let n=0;\n  for(const k of Object.keys(U)){if(!k.startsWith('b'+blk+'-'))continue;if(onlyFree&&unit(k).s!=='free')continue;if(!U[k].area)continue;setU(k,{p:Math.round(v*U[k].area/1000)*1000});n++}\n  $('m2note').textContent=`${n} ta xonadonga qo'llandi, hali saqlanmagan`;grid();summary();bar()};\n$('m2free').onclick=()=>bulk(true);$('m2all').onclick=()=>bulk(false);\n$('undo').onclick=()=>{cfg=clone(orig);all();$('m2note').textContent=''};\n$('save').onclick=async()=>{$('save').disabled=true;bar('Saqlanmoqda\u2026');\n  try{const r=await fetch('/api/admin/config',{method:'PUT',headers:{'content-type':'application/json','x-sv':'1'},body:JSON.stringify({base,config:cfg})});const j=await r.json().catch(()=>({}));\n    if(r.status===409){bar(\"Boshqa admin hozirgina o'zgartirdi. Sahifani yangilang, keyin qayta kiriting.\",true);return}\n    if(r.status===401){bar(\"Sessiya tugagan. Botda /admin yuboring.\",true);return}\n    if(!j.ok){bar('Saqlanmadi. Qayta urinib ko\\'ring.',true);return}\n    orig=j.config;cfg=clone(orig);base=j.at;all();bar('Saqlandi. Saytda ~15 soniyada ko\\'rinadi.');\n    const s=await fetch('/api/admin/state',{cache:'no-store'}).then(r=>r.json()).catch(()=>null);if(s?.ok)logs(s.log)}\n  catch(_){bar('Tarmoq xatosi. Qayta urinib ko\\'ring.',true)}};\n$('out').onclick=async()=>{await fetch('/api/admin/logout',{method:'POST',headers:{'x-sv':'1'}}).catch(()=>{});location.replace('/')};\naddEventListener('beforeunload',e=>{if(cfg&&changes()){e.preventDefault();e.returnValue=''}});\nload().catch(()=>{$('gate').textContent='Yuklab bo\\'lmadi. Sahifani yangilang.'});\n</script></body></html>\n";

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
    if (s !== 'free' || p !== null) out.units[k] = { s, p };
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
    const x = a.units[k] || { s: 'free', p: null }, y = b.units[k] || { s: 'free', p: null };
    const m = k.match(/^b(\d+)-q(\d+)-x(\d+)$/), name = `${m[1]}-blok ${m[2]}-q. ${m[3]}-x.`;
    const parts = [];
    if (x.s !== y.s) parts.push(SNAME[y.s]);
    if (x.p !== y.p) parts.push(y.p === null ? "narx o'chirildi" : 'narx ' + y.p.toLocaleString('ru-RU'));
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
    for (const [k, u] of Object.entries(c.units)) pub.units[k] = { s: u.s, p: c.showPrice ? u.p : null };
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
      const lg = (await env.DB.prepare('SELECT l.at, l.what, u.name FROM sv_log l LEFT JOIN users u ON u.id=l.uid ORDER BY l.id DESC LIMIT 40').all()).results;
      return json({ ok: true, me: u?.name || String(uid), config: c, at, units: await units(), log: lg });
    }
    if (!sameOrigin(req)) return json({ ok: false }, 403);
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
      for (let i = 0; i < ch.length; i += 6) await log(env, uid, ch.slice(i, i + 6).join('; '));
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
  if (hookOk || !TOK(env) || origin !== 'https://siyovush.avvall.uz') return;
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
    reply_markup: { inline_keyboard: [[{ text: '🔓 Panelni ochish', url: 'https://siyovush.avvall.uz/k/' + tok }]] } });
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
