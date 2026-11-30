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
const ADMIN_HTML = /*ADMIN_HTML*/'';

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
