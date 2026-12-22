// Oude WordPress-URL's -> nieuwe pagina's (301, querystring zoals ?gclid= blijft behouden).
// Sleutels: kleine letters, zonder slash aan het eind. Bron: sitemap + interne links van
// vanderburgcoaching.com (WordPress) op 2026-12-09. Zie MIGRATIE.md voor de onderbouwing.
export const REDIRECTS = {
  // pagina's (page-sitemap.xml)
  '/v-crirkle-coaching': '/methode.html#v-cirkel',
  '/individuele-coaching-voor-proffesionals': '/coaching.html',
  '/coaching-noordwijk': '/coaching.html',
  '/burn-out-en-stress-coaching': '/burn-out-stress-coaching.html',
  '/over-deborah': '/over-deborah.html',
  '/eft-therapie': '/methode.html#eft',
  '/relatietherapie-katwijk': '/relatietherapie-katwijk.html',
  '/tarieven': '/tarieven.html',
  '/cookiebeleid-eu': '/cookiebeleid.html',
  '/privacy-beleid': '/privacy-beleid.html',
  '/contact': '/contact.html',
  '/relatiecoaching': '/relaties.html',
  '/coaching-en-relatietherapie': '/aanbod.html',
  // bericht (post-sitemap.xml): V-Cirkel + EFT -> methode
  '/expertises': '/methode.html',
  // werden intern gelinkt maar gaven 404 of een eigen WP-redirect
  '/eft-relatietherapie': '/methode.html#eft',
  '/relatietherapie': '/relaties.html',
  '/kennismaking': '/kennismaking.html',
  '/diensten': '/aanbod.html',
  // gevonden in Search Console (9-12-2026), niet in de WordPress-sitemap
  '/individuele-coaching-noordwijk': '/coaching.html',
  '/aanpak': '/werkwijze.html',
  // samengevoegd op de nieuwe site (9-12-2026): één pagina per onderwerp voor Noordwijk
  '/relatietherapie.html': '/relaties.html',
  '/individuele-coaching.html': '/coaching.html',
  // samengevoegd in methode (22-12-2026): V-Cirkel en EFT als secties op de methodepagina
  '/v-cirkel-coaching.html': '/methode.html#v-cirkel',
  '/v-cirkel-coaching': '/methode.html#v-cirkel',
  '/eft-relatietherapie.html': '/methode.html#eft',
  '/test-relatietherapie.html': '/relaties.html',
  '/test-coaching.html': '/coaching.html',
  '/test-training.html': '/training.html',
  '/test-werkwijze.html': '/werkwijze.html',
  '/test-training-hero.html': '/training.html',
  // archieven
  '/category/uncategorized': '/artikelen.html',
  '/tag/coaching': '/coaching.html',
  '/tag/expertise': '/methode.html',
  '/tag/noordwijk': '/werkgebied.html',
  '/tag/expertises': '/methode.html',
  '/tag/indidivueel': '/coaching.html',
  '/tag/diensten': '/aanbod.html',
  '/author/admin': '/over-deborah.html',
  // Yoast-sitemaps
  '/sitemap_index.xml': '/sitemap.xml',
  '/page-sitemap.xml': '/sitemap.xml',
  '/post-sitemap.xml': '/sitemap.xml',
  '/category-sitemap.xml': '/sitemap.xml',
  '/post_tag-sitemap.xml': '/sitemap.xml',
  '/author-sitemap.xml': '/sitemap.xml',
  '/wp-sitemap.xml': '/sitemap.xml',
};

// Alleen WordPress-techniek: bestaat niet meer -> 410 Gone (duidelijk signaal voor Google en bots).
export const GONE_PREFIXES = ['/wp-content/', '/wp-includes/', '/wp-json', '/wp-admin', '/wp-login.php', '/xmlrpc.php',
  '/feed', '/comments/feed', '/wp-cron.php', '/wp-sitemap', '/tickets-checkout', '/tickets-order'];
