// yangi-uzbekiston.avvall.uz — "Yangi O'zbekiston" 360 showroom.
// Statik fayllar avvall.uz/yangi-uzbekiston/ (GitHub Pages) dan proxy qilinadi.
const ORIGIN = 'https://avvall.uz/yangi-uzbekiston';
export default {
  async fetch(req) {
    const u = new URL(req.url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    let p = u.pathname;
    if (p.endsWith('/')) p += 'index.html';
    const r = await fetch(ORIGIN + p + u.search, { headers: { 'User-Agent': 'avvall-yangiuzb-worker' }, cf: { cacheTtl: 300, cacheEverything: true } });
    const h = new Headers(r.headers);
    h.set('X-Robots-Tag', 'noindex');
    h.set('Cache-Control', p.endsWith('.html') ? 'public, max-age=120' : 'public, max-age=86400');
    return new Response(r.body, { status: r.status, headers: h });
  }
};
