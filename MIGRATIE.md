# Overstap vanderburgcoaching.com: WordPress -> deze site

Stand: 9 december 2026. Dit document legt vast wat de oude WordPress-site doet (meting, cookies,
SEO) en hoe de overstap met één klik gaat, inclusief terugdraaien.

## Eén klik live, één klik terug

GitHub -> **Actions** -> **Website-modus** -> **Run workflow** -> kies:

| Keuze | Wat er gebeurt |
|---|---|
| `live` | vanderburgcoaching.com toont deze site (binnen ongeveer een minuut, na de uitrol door Cloudflare) |
| `wordpress` | vanderburgcoaching.com toont weer de oude WordPress-site (terugdraaien) |

Hoe het werkt: de Worker (`worker/index.js`) hangt aan het domein. Staat `SITE_MODE` op
`wordpress`, dan stuurt hij elk verzoek ongewijzigd door naar de oude WordPress-server; staat hij op
`live`, dan serveert hij deze site. De actie past alleen `wrangler.jsonc` aan (via
`scripts/site-mode.mjs`) en pusht; Cloudflare Workers Builds rolt het uit. DNS blijft gewoon
naar de WordPress-server wijzen, dus terugdraaien is altijd mogelijk zolang de WordPress-hosting bestaat.

De actie weigert zolang het domein nog niet via Cloudflare loopt (stap A).

## A. Voorbereiding (eenmalig, geen zichtbare verandering voor bezoekers)

1. **Cloudflare -> Add a site -> vanderburgcoaching.com -> Free.** Controleer dat de geïmporteerde DNS-records
   kloppen met de huidige (zie lijst hieronder), vooral de **e-mail (Google Workspace)**.
2. Zet de records `vanderburgcoaching.com` en `www` op **Proxied** (oranje wolk). Zet **SSL/TLS** op **Full (strict)**
   (WordPress heeft een eigen certificaat).
3. **Bij zxcs: eerst DNSSEC uitzetten** (het domein gebruikt nu DNSSEC). Wacht daarna minstens een paar uur en zet dan
   de **nameservers** om naar de twee die Cloudflare opgeeft. Zonder deze volgorde kan het domein (ook de e-mail)
   tijdelijk onbereikbaar worden.
4. Wacht tot Cloudflare meldt dat het domein actief is. Controleer: site werkt, e-mail komt binnen en gaat uit.
   Zet daarna in Cloudflare DNSSEC weer aan (en voer het DS-record in bij zxcs).
5. Draai de actie **Website-modus -> `wordpress`**. Daarmee wordt de Worker aan het domein gekoppeld terwijl bezoekers
   nog steeds WordPress zien. Controleer dat vanderburgcoaching.com normaal werkt. (Lukt de uitrol niet omdat de
   Cloudflare-token geen routes mag aanmaken: voeg de twee routes uit `wrangler.jsonc` eenmalig toe in het
   Cloudflare-dashboard onder Workers -> vanderburgcoaching-editorial -> Domains & Routes.)

Huidige DNS (zxcs, 9-12-2026), moet na de import ook in Cloudflare staan:

- `@` A `185.104.29.154`, AAAA `2a06:2ec0:1::159`; `www` dezelfde adressen
- MX: `ASPMX.L.GOOGLE.com` (1), `ALT1/ALT2.ASPMX.L.GOOGLE.com` (5), `ALT3/ALT4.ASPMX.L.GOOGLE.com` (10), `spamrelay.zxcs.nl` (10)
- TXT `@`: `v=spf1 a mx include:_spf.google.com ip4:185.104.29.154 ip6:2a06:2ec0:1:0:0:0:0:159 include:filter-out.zxcs.nl ~all`
- TXT `_dmarc`: `v=DMARC1; p=none; sp=none;`
- `mail` AAAA `2a06:2ec0:1::159`; DKIM-records (bijv. `google._domainkey`) en eventuele `google-site-verification`
  staan niet altijd in een automatische import: vergelijk met het DNS-overzicht in het zxcs-klantpaneel.

## B. Live gaan

1. Actions -> Website-modus -> `live`.
2. Controleer na ongeveer een minuut: homepage, een oude URL (bijv. `/tarieven/` moet naar `/tarieven.html`),
   `https://www.vanderburgcoaching.com` (moet naar zonder www), de cookiebanner, en in Google Tag Assistant dat
   GTM-KJVLT4J en GT-K5QZ682L laden.
3. Search Console: dien `https://vanderburgcoaching.com/sitemap.xml` in en vraag indexering aan voor de homepage.
4. Google Ads: zet de uiteindelijke URL's van de advertenties op de nieuwe adressen (de redirects werken ook,
   inclusief `?gclid=`, maar directe URL's zijn sneller en netter).
5. Laat de WordPress-hosting minstens 4 weken staan (terugvaloptie). Daarna pas opzeggen, en dan ook
   `ip4:185.104.29.154`/zxcs uit het SPF-record en de `spamrelay.zxcs.nl`-MX halen.

## C. Wat de oude site meet en hoe dat hier is overgenomen

| Onderdeel | WordPress | Deze site |
|---|---|---|
| Google tag `GT-K5QZ682L` (GA4 `G-MDHCLNMW9M`) | Site Kit | `site.json -> tracking.googleTag`, geladen vanuit het TRACKING-blok in `<head>` |
| Tag Manager `GTM-KJVLT4J` | Site Kit | `tracking.gtm`, zelfde container (niets aan veranderd) |
| Consent Mode v2 | Site Kit + Complianz: standaard alles `denied` in EER/CH/VK, `wait_for_update` 500 | identiek (regio-lijst in `tracking.region`) |
| Cookiebanner | Complianz, opt-in, Functioneel/Voorkeuren/Statistieken/Marketing | eigen banner met dezelfde keuzes en teksten, keuze 365 dagen bewaard (`vdb_consent`) |
| Ads-conversie e-mailklik `AW-10834379569/Wud1CMfSwMgdELGGnq4o` | los script op elke pagina | TRACKING-blok (elke `mailto:`-klik) |
| Ads-conversie belklik `.../RqJcCN7zwcgdELGGnq4o` | los script op elke pagina | TRACKING-blok (elke `tel:`-klik) |
| Ads-conversie e-mailklik `.../2ja9CM-Ul6MdELGGnq4o` | GTM-trigger: klik op `mailto:` | werkt vanzelf (GTM-trigger is generiek) |
| Ads-conversie WhatsApp `.../GVAgCM7ulKMdELGGnq4o` | GTM-trigger: klik op `a.qlwapp__button` met tekst "Hoe kan ik je helpen?" | de WhatsApp-knop heeft dezelfde class en tekst (`site.json -> whatsapp.class`) |
| Ads-conversie bellen op contactpagina `.../aTsECLuYl6MdELGGnq4o` | GTM-trigger op een Elementor-element (alleen WordPress-HTML) | TRACKING-blok: `tel:`-klik in de inhoud van de contactpagina |
| Overig in GTM | conversie-linker, Ads-config, automatische events, enhanced conversions (automatisch) | ongewijzigd, zit in de container |

Meting draait alleen op `vanderburgcoaching.com`. Op de test-adressen (workers.dev, github.io) wordt niets
gemeten; om daar toch te testen: voeg `?vdb_track=1` toe aan de URL (geldt voor dat tabblad, `?vdb_track=0` zet het uit).

Let op bij later opschonen in GTM (alleen met toegang tot de container): de e-mailklik telt nu dubbel
(script + GTM, twee verschillende conversie-acties), precies zoals op WordPress. Kijk in Google Ads welke
van de twee "primair" is.

## D. SEO van de oude site (reverse engineered) en wat hier mee gebeurt

**Strategie WordPress-site (Yoast SEO):**
- Lokale landingspagina's: `/coaching-noordwijk/`, `/relatietherapie-katwijk/`, `/relatiecoaching/` (H1 "Coaching en
  Relatietherapie in Zuid-Holland").
- Dienstpagina's met plaatsnaam in de H1: burn-out en stress, EFT, V-Cirkel, individuele coaching voor professionals
  ("... in Noordwijk").
- Eén blogbericht (`/expertises/`) met tags coaching/expertise/noordwijk.
- Titels "Pagina - Van der Burg"; alleen de homepage heeft een meta-description.
- Structured data: alleen Yoast `Organization` + `WebSite` (geen adres, geen LocalBusiness).
- Off-site: Google Bedrijfsprofiel (4,9 sterren), LinkedIn, Instagram, Spotify-podcast.
- Betaald: Google Ads met conversies op bellen, e-mailen en WhatsApp.

**Zwakke plekken op de oude site:** 19 interne links naar `/eft-relatietherapie/` geven een 404; spelfouten in URL's
(`v-crirkle`, `proffesionals`); bijna geen meta-descriptions; geen adres in de structured data.

**Op deze site:**
- Elke pagina heeft een eigen title en description.
- Elke pagina heeft `ProfessionalService` met adres en 12 plaatsen in `areaServed`, plus `Person`.
- `FAQPage` op de EFT-, Katwijk- en V-Cirkel-pagina's.
- Een regiopagina: `werkgebied.html`.
- Canonical-URL's op vanderburgcoaching.com.
- Een sitemap met alle pagina's. robots.txt staat in productie open (op de test-adressen dicht, via de Worker).

**301-redirects:** alle oude URL's staan in `worker/redirects.js`. Daarnaast:
- `www` en `http` gaan in dezelfde stap naar `https://vanderburgcoaching.com`;
- `/pagina` en `/pagina/` gaan naar `/pagina.html`;
- WordPress-techniek (`/wp-content/`, `/wp-admin`, `/feed`, ...) geeft 410;
- onbekende adressen krijgen een nette 404-pagina.

**Gedaan (9-12-2026):** "Noordwijk" staat in de titles van `coaching.html` en `relaties.html`. Elke pagina heeft een
deelafbeelding (`assets/share.jpg`, 1200x630), ingesteld in `site.json -> share`. Een pagina kan een eigen afbeelding
krijgen via `share.pages`, bijvoorbeeld `"relaties.html": "assets/share-relaties.jpg"`, en daarna opnieuw bakken.
De afbeelding werkt pas in previews als de site live staat, omdat de URL naar vanderburgcoaching.com wijst.

**Lokale SEO (9-12-2026, op basis van Search Console):**
- `relatietherapie.html` is samengevoegd in `relaties.html` en `individuele-coaching.html` in `coaching.html` (301-redirects),
  zodat er per onderwerp één Noordwijk-pagina is. Daarvoor concurreerden twee pagina's om "relatietherapie noordwijk" (positie 13)
  en "coach(ing) noordwijk".
- De Katwijk-pagina is versterkt met traject, praktische info, extra FAQ en interne links vanaf Relaties en Werkgebied.
- "Bollenstreek" staat nu in de teksten (Relaties, Coaching, Werkgebied-titel, homepage-omschrijving) en in `areaServed`.
- Nieuwe pagina `eft-relatietherapie-leiden.html`, voor zoekopdrachten als "eft leiden", gelinkt vanaf Relaties en Werkgebied.
- FAQPage-structured data op Relaties, Coaching, Katwijk en Leiden, gegenereerd uit de zichtbare vragen.

**Aandachtspunten:**
1. Na livegang 4-6 weken Search Console volgen (dekking, 404's, posities op "relatietherapie Noordwijk",
   "coaching Noordwijk", "relatietherapie Katwijk").
2. Het contactformulier opent een e-mail (`mailto`). Het telt niet als conversie, net als op WordPress, waar geen formulier was.
