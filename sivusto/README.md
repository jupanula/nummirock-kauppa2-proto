## Finnish host feedback and event-driven availability - 20 December 2026

Raw Liveto `error.message` is never printed in the Nummirock UI. Known stock, availability, quantity-limit, rule/postage and invalid/ended-cart errors map to Finnish messages. Unknown API errors use a Finnish fallback, preserving uncertainty when addition cannot be confirmed. Raw diagnostics stay in the developer console; Liveto's own iframe remains Liveto's responsibility.

Availability refreshes after an addition or rejection, after a confirmed native cart change/clear, when the tracked basket expires, and when returning to or interacting with a page whose catalogue is at least 60 seconds old. A stale addition preflight resolves the selected ID again; a changed variant, price or quantity limit requires the buyer to review the choice instead of silently substituting it. Known sales start/end times use one-shot timers: the UI re-evaluates the time first and then fetches the current catalogue. Hidden tabs defer background reads until visible. Parallel triggers share one in-flight request per event. A public timestamp query key bypasses an observed intermediate stale availability response; cache:no-store alone was insufficient in the live test. No session or order identifiers enter that query. There is no recurring product polling and no automated cart mutation/retry/hold extension.

Other buyers' stock changes are discovered on the next such read or add response; this is not a pushed realtime stock feed. A failed refresh disables additions rather than treating cached availability as current.

## Valco landing-page product IDs and availability checks - 20 December 2026

Valco buttons now resolve the public **sellable variant IDs** from `featuredProductIds` in `liveto-config.js`:
- `valcoHeadphones: 81091` (current TESTI headphones; category 51138).
- `valcoSpeaker: 81092` (current TESTI Bluetooth speaker; category 51139).

These products belong to **Nummirock Shop**. No separate Valco category/event is required. The same mapping drives the landing-page controls and the Shop links to their details. Prices, limits and availability come from the API, not this mapping. Missing IDs disable purchasing rather than falling back to name matching. Variant matching also works if a product later belongs to a subcategory/group.

**When deleting/recreating test products or switching to production, update both IDs in this one configuration, bump its cache version in page templates, republish and retest both Valco additions.** CMS landing sections use stable keys `data-valco-product="valcoHeadphones"` and `"valcoSpeaker"`; keep the ID mapping in the shared configuration, not duplicated in sections.

Local functional checks cover ID/quantity selection, renamed/regrouped products, missing IDs, sold-out state, exact sales deadline and API removal after expiry. Real-backend test results and cleanup are recorded in the project evidence; fixture tests must not be described as real Liveto schedule tests.

## Active basket button and same-document checkout — 15 December 2026

The floating button is shown only for a server/SDK-confirmed, nonempty basket with a future expiration time. Pending payments, empty/ended orders, missing/elapsed expiry and failed verification do not expose it. Clicking rechecks the order. The enabled checkout adapter never silently falls back to event selection.

The optional adapter pins Liveto's tested public embed build `4c535f6` at iframe creation and subsequently changes only the hash route, preserving its native in-memory cart. No reload, close/reopen cycle or cart replay is used for checkout navigation. A unique query inside the fragment avoids reassigning an identical document URL. All build/route knowledge stays in direct-checkout.js and liveto-config.js. Setting directCheckoutEnabled=false uses the normal Liveto @master loader/event opening; review the pinned build when adopting Liveto updates. No secrets or native customer/order state is copied into config. Asset version 20261215-7.

## Recovery after a cancelled checkout — 15 December 2026

The host no longer blocks cart/add because its previously tracked order is pending or ended. Liveto's SDK/backend remains authoritative; no native order is reset or cancelled by the host. Ended read-only references are forgotten, a different order UUID starts a fresh quantity baseline, and late reads of a previous order cannot replace the new basket. Confirmed basket removal also clears old product-level feedback. No uncertain addition is retried automatically. Cart/app asset version: 20261215-6.

## User test enabled — 15 December 2026

At the user's explicit request, `directCheckoutEnabled` is now `true` for their own prototype testing. The earlier runtime findings below remain unresolved; this is not production approval. Set it back to `false` in `liveto-config.js` to restore official opening. HTML config version updated to 20261215-5.

## Direct checkout status — 15 December 2026

Earlier test outcome (before the user enabled their own test): the adapter was disabled. Live testing found duplicate cart additions on reload in the first version; close lifecycle handling prevented that, but opening after a page transition still returned to the ticket view. Keep the official open/event opening until the adapter has been corrected and retested. The architecture below is not a claim that direct checkout is ready for use.

# Current website preview

Open https://jupanula.github.io/nummirock-kauppa2-proto/sivusto/ or serve this directory with a static HTTP server.

Pages: front page, tickets, shop, Valco and Nummirock saunas. Site navigation remains inside the preview; unfinished destinations are marked unavailable.

IMPORTANT: purchase actions open the original Liveto production shop. Cart additions may reserve stock and payment creates a real order. There is no simulated cart on these pages.

Product data refreshes from the public Liveto product API. A dated saved response is used when the API cannot be reached. Individual hoodie size availability and sauna bookings are not invented. Unconfigured purchase routes are explained in the preview.

The benefit logos are original image assets displayed in greyscale. Public image source URLs are listed in asset-sources.json. No private credentials are required.


## Optional direct checkout (15 December 2026)

Search `directCheckoutEnabled` in `sivusto/liveto-config.js`. Set it to `false` and republish to restore the official `open/event` opening for the floating cart button. No edits to products, cart logic or HTML sections are needed. Omitting `direct-checkout.js` also selects the official opening.

When enabled, `direct-checkout.js` uses Liveto's internal iframe checkout route, not a documented SDK command. Initialization/load failures fall back to the official event view; changes that still initialize but show another view cannot always be detected across origins. Test after Liveto updates and disable if necessary. No cart rows are added by navigation.

CMS migration: load config, optional adapter, cart bridge and app once in the shared template (in that order). Sections contain only markup/data, never copies of the adapter or switch. Theme colors remain in theme.css. Production must separately approve this optional adapter; this prototype does not modify nummirock.fi.
