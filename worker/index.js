// Cloudflare Worker voor vanderburgcoaching.com (static assets + regels ervoor).
//
// SITE_MODE (wrangler.jsonc, gezet door de GitHub-actie "Website-modus"):
//   "live"      -> vanderburgcoaching.com toont deze (nieuwe) site
//   "wordpress" -> verzoeken op vanderburgcoaching.com gaan ongewijzigd door naar de oude
//                  WordPress-server (terugval / situatie voor de overstap)
// Test-adressen (workers.dev e.d.) tonen altijd de nieuwe site, met noindex.
import { REDIRECTS, GONE_PREFIXES } from './redirects.js';

const PROD = 'vanderburgcoaching.com';
const PROD_HOSTS = new Set([PROD, 'www.' + PROD]);
const ROBOTS_LIVE = 'User-agent: *\nAllow: /\n\nSitemap: https://' + PROD + '/sitemap.xml\n';
const ROBOTS_TEST = 'User-agent: *\nDisallow: /\n';
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function redirect(url, status = 301) {
  return new Response(null, { status, headers: { Location: url.toString(), 'Cache-Control': 'public, max-age=3600' } });
}

function withHeaders(res, isProd) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY)) if (!r.headers.has(k)) r.headers.set(k, v);
  if (isProd) r.headers.set('Strict-Transport-Security', 'max-age=31536000');
  else r.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return r;
}

async function asset(env, req, url, path) {
  const u = new URL(url); u.pathname = path; u.search = '';
  return env.ASSETS.fetch(new Request(u.toString(), { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers: req.headers }));
}

async function notFound(env, req, url) {
  const res = await asset(env, req, url, '/404.html');
  let body = res.ok ? await res.text() : 'Pagina niet gevonden';
  // relatieve links/afbeeldingen moeten ook werken op diepe paden
  body = body.replace(/<head>/i, '<head>\n<base href="/">');
  return new Response(body, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
}

export async function handle(req, env) {
  const url = new URL(req.url);
  const isProd = PROD_HOSTS.has(url.hostname);

  if (isProd && (env.SITE_MODE || 'wordpress') !== 'live') return fetch(req); // naar de oude WordPress-server

  // 1. Eén adres: https://vanderburgcoaching.com (www en http -> 301, in dezelfde stap als een oude-URL-redirect)
  let hostFix = false;
  if (isProd && (url.hostname !== PROD || url.protocol === 'http:')) {
    url.hostname = PROD; url.protocol = 'https:'; url.port = ''; hostFix = true;
  }

  const path = url.pathname;
  if (path === '/robots.txt') {
    return new Response(isProd ? ROBOTS_LIVE : ROBOTS_TEST, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  // 2. Oude WordPress-adressen
  const key = (path.length > 1 ? path.replace(/\/+$/, '') : path).toLowerCase();
  if (REDIRECTS[key]) { const to = new URL(REDIRECTS[key], url); to.search = url.search; return redirect(to); }
  if (GONE_PREFIXES.some((p) => key === p || key.startsWith(p.endsWith('/') ? p : p + '/') || key === p.replace(/\/$/, '')))
    return withHeaders(new Response('Deze pagina bestaat niet meer.', { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }), isProd);
  if (path === '/' && (url.searchParams.has('s') || url.searchParams.has('p') || url.searchParams.has('page_id'))) {
    for (const k of ['s', 'p', 'page_id']) url.searchParams.delete(k);
    return redirect(url);
  }

  if (hostFix) return redirect(url);

  // 3. Bestanden serveren: "/" -> index.html; "/pagina" of "/pagina/" -> 301 naar "/pagina.html"
  let res;
  if (path.endsWith('/')) {
    res = await asset(env, req, url, path + 'index.html');
    if (res.status === 404 && path !== '/') {
      const html = await asset(env, req, url, path.replace(/\/+$/, '') + '.html');
      if (html.ok) { const to = new URL(path.replace(/\/+$/, '') + '.html', url); to.search = url.search; return redirect(to); }
    }
  } else {
    res = await env.ASSETS.fetch(req);
    if (res.status === 404 && !/\.[a-z0-9]+$/i.test(path)) {
      const html = await asset(env, req, url, path + '.html');
      if (html.ok) { const to = new URL(path + '.html', url); to.search = url.search; return redirect(to); }
    }
  }
  if (res.status === 404) res = await notFound(env, req, url);
  return withHeaders(res, isProd);
}

export default { fetch: handle };
