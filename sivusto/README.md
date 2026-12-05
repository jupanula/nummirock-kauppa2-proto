# Nummirock – sivuston uusi ostoon ohjaava prototyyppi

5.12.2026. Avaa index.html HTTP-palvelimen kautta. GitHub Pages -polku: /sivusto/. Liput ja Shop ovat erillisiä sivuja. Vanhat protot säilyvät.

Nummirockin sivuilla ei ole kokovalitsimia, määräsäätimiä tai ostoskoria. Valitse → avaa relevantin Liveto-listauksen havainteen. Demovalinnat tapahtuvat vain modalin sisällä. Ei tilauksia, varauksia, maksua tai oikeaa Liveto-SDK:ta. Modaali on selvästi merkitty simulaatioksi.

Tuotetiedot ovat Liveton 28.11.2026 snapshotista. 5.12. uusi haku palautti HTTP403. Hupparin kuva on nykyisen /tuotteet-sivun kuvaviite ja kokojen saatavuus on havainne. Variantin sold_out/is_available-tietojen soveltuvuus sekä Unisex/Ladyfit-ryhmitys on varmistettava Livetossa. Postitusmaksu ei ole fyysisen shopin tuote. Majoitus ja saunat ovat kategoriateasereita, joiden linkit johtavat nykyisille tuotantosivuille.

Yksi alatunnisteen kytkin näyttää/piilottaa kaikki tekniset tiedot. Oletus on piilotettu. API-haun kokeilu käyttää 12s aikakatkaisua ja ei muuta vakaata esikatselua. Kaikki diagnostiikka ja kytkin poistetaan ennen julkaisua. Kuvanavaus toimii klikkauksella, Escape-näppäimellä ja sulkupainikkeella.

Tuotantohandoffin dokumentoitu komento: LIVETO_JS_API('open/event',{event:'nummirock-2027',view:'tickets'}) tai nummirock-shop/merchandise. Molemmat tapahtumat ja yhteinen kauppa pitää varmistaa upotuskonfiguraatiossa. Tuotekohtaista esivalintaa ei luvata.

Ennen julkaisua: vahvista tuoteryhmät ja variantit, kuvien ja hintojen ajantasaisuus, aidot kokokohtaiset saldot, molemmat modalin avaukset ja yhteinen kori; siirrä hyväksytyt osat CMS:ään; ratkaise saapumistietojen sijoitus ja vanhojen URLien uudelleenohjaukset. Tämä proto ei muuta tuotantoa.

---

## Current agreed plan — 5 December 2026

**Start here for future work. This section supersedes conflicting earlier proposals and task lists below. Older entries and PDFs are project history, not the current implementation specification.**

### Purpose and boundaries

Build Nummirock-owned landing pages that explain and promote products, use Liveto as the primary source for product data and availability, and lead visitors into the Liveto V2 modal to complete their purchase. Avoid maintaining a second product catalogue in the CMS. A local JSON enrichment layer is optional only for genuine gaps; do not make it the default source.

Nummirock has no size selectors, quantity controls, add-to-cart events, cart, cart totals or checkout. Both ticket and merchandise buttons say **Valitse →**. The button opens the relevant Liveto listing; it does not add, reserve or preselect a product. Size/model selection, cart additions, cross-selling, buyer details and payment belong to Liveto. A short page-level explanation makes that handoff clear without repeating long labels on each button.

User reports that Liveto confirmed one cart and one transaction can include tickets, merchandise, accommodation and services. This is the intended supported direction; the combined configuration still needs end-to-end verification. Future embeddable-shop and host-side cart-editing features have no promised deadline and are not dependencies for this project.

### Pages and presentation

- Future `/liput`: tickets only, with shop promotion and relevant service teasers. Replace the current `/liput_ja_sijainti` navigation destination when approved.
- Future `/shop`: physical merchandise, grouped by product. Show available model/size variants as text; distinguish confirmed sold-out sizes without interactive selectors. Do not equate group availability with size-level stock. Replace the current `/tuotteet` navigation destination when approved.
- Use existing Nummirock branding and ticket typography. Merch should closely resemble the existing `/tuotteet` presentation, with clickable image enlargement.
- Cross-promote tickets and shop in both directions. Dedicated Valco, Hevimaja, tent and sauna landing pages describe their products and lead to Liveto. Charter buses may be added later. These later pages are not yet implementation commitments.
- Accommodation slots/cabins, sauna slots and other services must not flood the physical shop as individual products. Use category teasers and dedicated landing pages. Cabins typically have stock one for a full-festival reservation; exact schema must be verified.
- Arrival information leaves the ticket page. Final placement is undecided; it may be distributed across existing map/contact/guide/bus pages, rather than a new arrival page. Preserve information until that decision.
- **The user controls CMS template structure and SECTION placement. Do not override surrounding columns or move unrelated sections through SECTION CSS.**

### Prototype and implementation sequence

1. Review the separate GitHub site preview: https://jupanula.github.io/nummirock-kauppa2-proto/sivusto/ . Tickets: `liput.html`; merchandise: `shop.html`. Local source: `outputs/sivusto-proto/`. Earlier root and `/seuraava-vaihe/` prototypes remain unchanged.
2. Align the presentation and handoff with the user, Tero and Liveto. Keep coordination proportional to the benefit; do not restart broad test-shop work by default.
3. Once the user gets Liveto access, inspect actual categories, product groups, variants and capacity fields. Define a stable identifier-based classification/mapping before instructing Tero to configure the catalogue. Do not guess categories from product names.
4. Transfer approved sections into hidden CMS pages and connect the real read API and modal. The user publishes CMS changes. Navigation changes, old-URL redirects and release occur only after approval and verification.

The current preview uses a saved **28 November 2026** API catalogue and explicitly illustrative hoodie size availability/grouping. The hoodie image is a current-site reference, not a confirmed 2027 product image. Its modal is a clearly marked simulation with a shared demo cart, no real SDK, reservations or payment. Do not report simulation tests as proof of production capabilities.

### Diagnostics, resilience and release

One switch shows/hides all API and prototype diagnostics; default hidden. Remove both the diagnostic output and switch before consumer release. Keep technical information separate from customer-facing listings.

Liveto must not block the rest of the site. Preserve bounded API requests, slow/error feedback, manual retry and stale-data labelling. Existing test implementation uses 5-second slow feedback and a 12-second timeout. Avoid parser-blocking SDK loading. Decide an appropriate last-successful-data/cache policy before release; a central cache is proposed, not implemented. Keep a direct purchase route and Tiketti alternative where appropriate.

Do not calculate host-side delivery or checkout totals. Use: “Mahdolliset toimitus- ja maksutapakulut lisätään tilaukseen. Tarkista lopullinen summa Liveton kaupassa ennen maksamista.” A shipping-fee API row is not a normal physical product card.

### Open questions and required verification

- **Liveto / user with platform access:** Which stable event/category/group/variant identifiers classify physical goods, tickets, accommodation and services? Can one hoodie expose Unisex/Ladyfit and independently stocked sizes in the required grouping? Which fields reliably express variant availability, sold-out state and sales periods?
- **Liveto configuration:** Does the intended V2 embed contain every relevant event and preserve one shared cart? The loader inspected 5 December listed only `nummirock-2027`; do not assume it also exposes merchandise.
- **Modal navigation:** `LIVETO_JS_API('open/event', {event:'nummirock-2027', view:'tickets'})` and `nummirock-shop / merchandise` are documented routes that skip event selection. Verify readiness handling, both real views and shared-cart continuity. Product-specific focus is unconfirmed; current buttons should open the relevant listing without claiming product preselection.
- **User / Tero:** Confirm actual catalogue, pricing, images, descriptions and which products are approved for sale. Existing API presence is not business approval. Confirm specialist-page categories and promotional priorities.
- **Implementation:** Choose/cache policy and test slow, failed, empty and stale responses. Inspect SDK failures separately from catalogue failures. Preserve usable pages and clear purchase alternatives.
- **User / CMS:** Decide arrival-content placement, page destinations, navigation updates and old-URL redirects. Hidden/unlinked URLs and noindex are not access control.
- **Release:** Verify real variant stock, product visibility, both modal entries, mixed-product cart and the approved checkout testing process; test mobile and accessibility; remove diagnostics and demo assumptions before routing public traffic.

**Standing user instruction:** If a requested feature cannot be delivered by Liveto on this schedule, explain the limitation first and do not implement it unless the user explicitly asks again after that explanation. Do not invent support or substitute undocumented modal/DOM hacks.

### Evidence and sources

- Meeting 4 December 2026: direction and expectations confirmed; no additional documentation supplied. Participants reported by user: Mikko (tech), Leea and Tero.
- Supplied technical documentation: `sources/Liveto-vastaukset-teknisiin-kysymyksiin-2026-11-27.pdf`; extracted command reference in `work/latest-liveto.txt`.
- Loader retrieved 5 December: `work/liveto-embed-20261205.js`; saved official application help: `work/drop-app.js`.
- 28 November slowness screenshots: `evidence/2026-11-28-liveto-tuotehaun-hitaus/`, with notes and SHA-256 checksums. They show observed slow/timeout states, not the root cause or long-term outage rate.
- Fresh 5 December catalogue requests from the execution environment returned HTTP 403. This alone does not establish a general Liveto outage.
- First new preview commit: `25de2a4a036dce1154f03493eb19b71d554a461e`. GitHub Pages deployment and both published product pages verified. Local test record: `outputs/sivusto-proto-verification-2026-12-05.txt`.


## Help-centre review — 5 December 2026

Scope: crawled the public Finnish Intercom help centre from the three user-supplied entry points, following same-site article and collection links. Archived 76 pages, including 53 distinct article URLs; no HTTP fetch failures. All article text was indexed/screened for integration relevance. Sales/products, event setup, shop tools/V2, visibility troubleshooting, forms, orders and analytics received focused review. This is not a claim that every unrelated operational paragraph or external video was studied. 118 unique external video/legacy-resource links were inventoried, not watched. No Liveto account inspection, edits, test orders or prototype changes were made.

Archive: `sources/liveto-help-2026-12-05/manifest.json`, `html/`, `text/`, `external-resources.txt`, `article-index.tsv`. Retrieval date is an archive date, not proof that all guidance is up to date. Some articles mix old-shop and V2 sections; do not transfer old-shop phase instructions to V2 without verification.

### Findings that affect our plan

1. Merchandise exists in the general product model. “Myynti & ilmoittautuminen” documents Muu with a more specific product-type dropdown and cites oheistuotteet as an example. “Tapahtumatiedot” also describes Muu event format for merchandise sales. Ticket-oriented wording therefore does not establish that merchandise is unsupported.
2. Distinguish event category, product subcategory (alakategoria), product category (tuotekategoria), and products inside that category. These are different concepts. The sales guide describes a T-paita as a possible product-category name, several products within it, and shared total quantity. In our previously observed API, categories were returned as parent records with variants; the exact admin-to-API identifier mapping remains a verification task, not established by the help centre.
3. Critical stock gap: documented category total quantity is shared across child products. The guide does not establish an independent per-size inventory control. Do not prescribe “one hoodie category containing all sizes” until confirming separate size capacities, parent caps, live variant availability and the response when only one size sells out. If separate inventory requires separate categories, investigate Liveto subcategories and stable frontend grouping instead of silently adopting shared stock or using form answers as inventory variants.
4. Product images are explicitly supported at product level under advanced settings. Category descriptions, translations, sales periods, visibility and order limits are documented. PDF delivery is configurable; an order confirmation is sent regardless. Merchandise PDF settings should be intentional, not inherited from ticket defaults.
5. V2 has a dedicated Oheistuotteet module, with a choice of events to show. It also documents cart-stage suggestions, all-products or selected-product/category triggers, and grouping suggestions by subcategory. These support our category-level cross-selling direction; they do not prove Nummirock's current configuration is correct.
6. New product-opening lead: the V2 section says opening buttons can target different views and a particular product; it also mentions “ohjelmatuote”. This does not yet identify a command/ID for arbitrary hoodie-product focus. Update the old open question from “no evidence” to “public guide claims some product targeting; obtain exact command in admin Opasteet/Esikatselu and verify applicability”. Do not invent the command or assume all product types work the same. The supplied open/event command remains the confirmed documented event/view-level route.
7. Visibility depends on more than stock: sale window, category/product visibility, event-page/shop inclusion and publication/activity. A draft can exist without being purchasable; API presence is not sales approval. The FAQ and advanced “list before sale starts” option must be interpreted together, not as a blanket rule that pre-sale products can never be displayed.
8. Price terminology needs care: the admin product guide describes a tax-inclusive entry price excluding Liveto's service fee, while customer purchase guidance describes the displayed ticket price including applicable service fee. Do not change our API price math from this alone. Compare a real admin product, its API response and its actual modal price before release; never add a service fee twice.
9. Scheduled products and quantities are documented and may suit timed sauna services. This does not mean full-festival stock-one cabin reservations require a calendar. Determine that business model separately.
10. Buyer forms and participant forms have different scopes. Documented conditional logic is based on dropdown/checkbox answers, not proof of cart-dependent shipping rules. Delivery-charge automation, destination-based postage, free-shipping thresholds and fulfilment workflow remain unanswered by this review.
11. The analytics article documents a separate tracking bridge and forwarding to existing analytics tools with consent handling. It describes item-list, cart-add/remove, checkout and purchase events. Our Valitse click opens a view and is not an add-to-cart event. Do not equate conversion tracking with permission to edit the cart; do not install tracking as part of this documentation review.
12. Order-management guidance allows organiser-created orders, stock reservation and possible fees. Do not casually create test orders in the live account. Admin functionality is not evidence that the public integration API supports host-side cart editing.

### Minimal read-only platform inspection next

- Open an existing hoodie, inspect category and child-product advanced settings: where can stock per model/size be assigned, and which IDs/availability fields result? Do not change or save live products during inspection.
- Inspect Tapahtumakaupat 2.0: selected events, enabled Oheistuotteet module, event inclusion, suggestions and product visibility.
- Open Opasteet / Upota kauppa verkkosivullesi and Esikatselu: record exact generated commands for tickets, merchandise and any product-specific target. Record which identifiers each expects; do not treat private account pages as public documentation.
- Compare one ticket and one physical product across admin, read API and modal, including price, fees, images, sold-out state and PDF/confirmation behaviour.
- Only then give Tero a verified product-structure recipe. No need to ask Leea/Mikko broad questions already answered by these guides; reserve questions for the remaining stock, targeting and fulfilment gaps.

### Primary sources

- https://intercom.help/liveto-suomi/fi/articles/9395174-myynti-ilmoittautuminen
- https://intercom.help/liveto-suomi/fi/articles/9393579-tyokalut-skannerisovellus-tapahtumakaupat (explicitly separate old shop and V2 sections)
- https://intercom.help/liveto-suomi/fi/articles/9394273-tapahtumatiedot
- https://intercom.help/liveto-suomi/fi/articles/9214948-mita-tehda-kun-luomani-tuotteet-eivat-nay-kaupassa
- https://intercom.help/liveto-suomi/fi/articles/9423775-lomakkeet
- https://intercom.help/liveto-suomi/fi/articles/9394166-tilaustenhallinta
- https://intercom.help/liveto-suomi/fi/articles/17139242-tapahtumakauppa-2-0-analytiikka
- https://intercom.help/liveto-suomi/fi/articles/9207778-ostaminen-ja-ilmoittautuminen-tapahtumaan
