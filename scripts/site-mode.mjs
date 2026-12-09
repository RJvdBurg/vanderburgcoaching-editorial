// Zet de website-modus in wrangler.jsonc (wordt aangeroepen door de GitHub-actie "Website-modus").
//   node scripts/site-mode.mjs live        -> vanderburgcoaching.com toont de nieuwe site
//   node scripts/site-mode.mjs wordpress   -> vanderburgcoaching.com toont weer de oude WordPress-site
//   node scripts/site-mode.mjs uit         -> geen koppeling met het domein (alleen de test-adressen)
// "live" en "wordpress" koppelen de Worker aan het domein; dat kan pas als het domein via Cloudflare loopt.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolveNs } from 'node:dns/promises';

const mode = process.argv[2];
if (!['live', 'wordpress', 'uit'].includes(mode)) { console.error('Gebruik: live | wordpress | uit'); process.exit(2); }

if (mode !== 'uit' && !process.argv.includes('--skip-dns-check')) {
  let ns = [];
  try { ns = await resolveNs('vanderburgcoaching.com'); } catch (e) { /* valt hieronder af */ }
  console.log('Nameservers:', ns.join(', ') || '(onbekend)');
  if (!ns.some((n) => /\.ns\.cloudflare\.com$/i.test(n))) {
    console.error('vanderburgcoaching.com loopt nog niet via Cloudflare. Doe eerst de voorbereiding uit MIGRATIE.md (stap A).');
    process.exit(1);
  }
}

const file = new URL('../wrangler.jsonc', import.meta.url);
const src = readFileSync(file, 'utf8');
const routes = mode === 'uit' ? [] : [
  { pattern: 'vanderburgcoaching.com/*', zone_name: 'vanderburgcoaching.com' },
  { pattern: 'www.vanderburgcoaching.com/*', zone_name: 'vanderburgcoaching.com' },
];
const block = '// MODUS:START (niet met de hand aanpassen, gebruik de GitHub-actie "Website-modus")\n' +
  '  "vars": { "SITE_MODE": ' + JSON.stringify(mode === 'live' ? 'live' : 'wordpress') + ' },\n' +
  '  "routes": ' + JSON.stringify(routes) + '\n' +
  '  // MODUS:END';
const re = /\/\/ MODUS:START[\s\S]*?\/\/ MODUS:END/;
if (!re.test(src)) { console.error('MODUS-markers niet gevonden in wrangler.jsonc'); process.exit(1); }
writeFileSync(file, src.replace(re, () => block));
console.log('Modus gezet op:', mode);
