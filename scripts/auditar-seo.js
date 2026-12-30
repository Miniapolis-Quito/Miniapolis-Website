/** Evidencia pública reproducible; no lee cuentas, cookies ni datos de clientes. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { measurement as site } from '../portal/js/medicion-config.js';

const pages = new Map(site.pages.map((p) => [new URL(p.path, site.url).href, p.title]));
const www = new URL(site.url);
www.hostname = `www.${www.hostname}`;
const aliases = [site.url.replace('https:', 'http:'), www.href,
  ...['index.html', 'posiciones', 'posiciones/', 'app.html', 'admin.html'].map((ruta) => new URL(ruta, site.url).href)];
const robots = new URL('robots.txt', site.url).href;
const sitemap = new URL('sitemap.xml', site.url).href;
const missing = new URL('no-existe-seo-check', site.url).href;
const targets = [...pages.keys(), ...aliases, robots, sitemap, missing];

async function inspect(url) {
  const redirects = [];
  let current = url;
  for (let tries = 0; tries < 8; tries += 1) {
    const response = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    if ([301, 302, 303, 307, 308].includes(response.status) && response.headers.has('location')) {
      redirects.push({ url: current, status: response.status, location: response.headers.get('location') });
      current = new URL(response.headers.get('location'), current).href;
      continue;
    }
    const body = await response.text();
    const blocks = [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    return { url, finalUrl: current, status: response.status, redirects,
      headers: Object.fromEntries(['content-type', 'cache-control', 'strict-transport-security', 'content-security-policy', 'x-robots-tag', 'last-modified'].map((key) => [key, response.headers.get(key)])),
      bytes: Buffer.byteLength(body), sha256: createHash('sha256').update(body).digest('hex'),
      title: body.match(/<title>([^<]*)<\/title>/)?.[1] || null,
      canonical: body.match(/rel="canonical" href="([^"]+)"/)?.[1] || null,
      robots: body.match(/name="robots" content="([^"]+)"/)?.[1] || null,
      siteName: body.match(/property="og:site_name" content="([^"]+)"/)?.[1] || null,
      structuredData: blocks.map(([, value]) => { try { return JSON.parse(value); } catch { return 'INVALID_JSON'; } }),
      ...(current === robots || current === sitemap ? { content: body } : {}),
    };
  }
  throw new Error('Demasiadas redirecciones');
}

const results = await Promise.all(targets.map(async (url) => { try { return await inspect(url); } catch (error) { return { url, error: error.message }; } }));
const issues = [];
for (const r of results) {
  const fail = (reason) => issues.push(`${r.url} — ${reason}`);
  if (r.error) { fail(r.error); continue; }
  if (r.status !== (r.url === missing ? 404 : 200)) fail(`HTTP ${r.status}`);
  if (aliases.includes(r.url)) {
    if (r.finalUrl !== site.url || !r.redirects.length || r.redirects.some((s) => ![301, 308].includes(s.status))) fail('redirección inesperada');
  } else if (r.redirects.length) fail('redirección innecesaria');
  if (pages.has(r.url)) {
    if (r.canonical !== r.url || r.title !== pages.get(r.url)) fail('título o URL canónica incorrectos');
    if (/\b(noindex|none)\b/i.test([r.robots, r.headers['x-robots-tag']].join(' '))) fail('indexación bloqueada');
    if (!r.structuredData.some((d) => d['@graph']?.some((n) => n.url === r.url && n.name === r.title))) fail('falta la página en JSON-LD');
  }
  if (r.url === robots && (!r.content?.includes(`Sitemap: ${sitemap}`) || /^Disallow:\s*\/\s*$/mi.test(r.content))) fail('revisar robots.txt');
  if (r.url === sitemap) {
    const urls = [...(r.content || '').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (urls.length !== pages.size || [...pages.keys()].some((url) => !urls.includes(url))) fail('el mapa no coincide con las páginas del portal');
  }
}
const output = { checkedAt: new Date().toISOString(), site: site.url, results, issues };
const dest = process.argv[2];
if (dest) fs.writeFileSync(dest, `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify(results.map(({ url, status, canonical, robots, error }) => ({ url, status, canonical, robots, error })), null, 2));
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
}
