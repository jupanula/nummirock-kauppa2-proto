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
