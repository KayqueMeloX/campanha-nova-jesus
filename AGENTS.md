<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Quiz delivery
- Keep `public/funnel.html` and `public/index.html` identical whenever changing the static quiz so alternate entry paths share the same experience.

## Checkout configuration
- The four front kits on `/offer` and on the White Page `/` go through `/checkout/<tier>?gateway=vendepay` and redirect to the VendePay URLs in `src/lib/vendepay-links.ts`. A `/checkout/<tier>` visit without that marker still embeds the Prism plans. `ACTIVE_GATEWAY` in `src/lib/whop-links.ts` stays `"whop"` for unmarked checkout visits. VendePay returns carry no marker, so the browser remembers `faith_checkout_gateway=vendepay` before leaving for checkout; those buyers then use the VendePay upsell URLs. KashPay URLs stay in `src/lib/kashpay-links.ts` for in-flight `gateway=kashpay` visits, and `/api/public/kashpay-webhook` stays registered. Whop buyers keep Whop 1-click when a saved card is known and otherwise the hosted Whop checkout. Mundpay URLs stay in `checkout-links.ts` for an explicit mundpay lookup, and `/api/public/mundpay-webhook` stays registered for in-flight Mundpay orders.
- Use price-specific `/checkout/<tier>` paths for front kits and share CheckoutHandoff with the legacy `/checkout`; path tiers override stale query selectors so analytics separates kits without changing payment logic.
- Keep payment destinations in `src/lib/checkout-links.ts` (Whop plan URLs from `whop-links.ts`), the VendePay front, upsell and VIP URLs in `src/lib/vendepay-links.ts`, and the KashPay front and upsell URLs in `src/lib/kashpay-links.ts`, and test each supplied mapping independently so similarly priced tiers and upsells cannot be confused.
- Keep upsell USD values in `UPSELL_VALUES` for both checkout entry points; repurposed payment links must be removed from their former product to prevent wrong-product purchases.
- Keep the Sanctuary lifetime offer on `/faith-journey` with its existing VSL and timed reveal; its decline continues to `/faith-protection`, preserving the three-step funnel.
- VIP Blessing collections (`vip147`/`vip197`/`vip297`) sell through the VendePay URLs in `src/lib/vendepay-links.ts`. Mundpay VIP ids stay in `src/lib/vip-blessing.ts` so the Mundpay webhook can still identify those collections; do not invent Whop ids for them.

## VendePay sales webhook
- VendePay postbacks go to `/api/public/vendepay-webhook`. When `VENDEPAY_WEBHOOK_SECRET` is set, verify HMAC-SHA256 (`x-vendepay-signature`, `x-webhook-signature`, `x-hub-signature-256` or `x-signature`, with or without `sha256=`, or the timestamped `t=,v1=` form) or a matching `?token=` / `x-webhook-token`. When the secret is unset, accept the payload so the dashboard test can succeed. A `webhook.test` / ping with no customer or order returns `{ ok: true, test: true }`.
- Map all 13 VendePay products by product UUID, checkout code or name: the four front kits, both order bumps, the four post-purchase offers and the three VIP Blessing collections. `$47` is never resolved by price alone. A kit paid with bumps on the same sale delivers the kit files plus each bump PDF and audio page once. Duplicate `sale.approved` events must not send a second access email (`delivery_orders.order_id` = `vendepay:<order_id>`).
- Paid orders reuse the shared delivery path (Meta CAPI, UTMify with `platform: "VendePay"`, Brevo `[Access Granted]`). Refund, chargeback, refused and waiting-payment events go to UTMify and do not deliver. The VendePay webhook is the only Meta Purchase / UpsellPurchase for those sales; the browser must not fire Purchase on a VendePay return.

## KashPay sales webhook
- KashPay postbacks go to `/api/public/kashpay-webhook` and are verified with `KASHPAY_WEBHOOK_SECRET` (`X-KashPay-Signature: sha256=` HMAC-SHA256 of the raw body). `order.paid` reuses the same delivery path as Whop. Duplicate `order.paid` events must not send a second access email. Refund and chargeback events are acknowledged and do not deliver.
- KashPay order bumps are matched by `bumpForName` before kits and upsells. An offer with no name may use $17 or $12. KashPay documents each paid bump as its own `order.paid` (`offers[].type` = `order_bump`, `parent_order_id` = the main order); a kit paid with bumps on the same order still delivers the kit files plus each bump PDF and audio page. Meta and UTMify use that event's paid amount.
- KashPay thank-you redirects happen only after `status=paid` and do not append the order id. The KashPay webhook is the only Meta Purchase / UpsellPurchase and the only UTMify order for those sales; the browser must not fire Purchase or UpsellPurchase on a KashPay return. InitiateCheckout stays on the checkout click.

## Whop sales webhook
- Whop postbacks go to `/api/public/whop-webhook` and are verified with `WHOP_WEBHOOK_SECRET` (Standard Webhooks). Delivery, Meta CAPI, UTMify and Brevo reuse the same product mapping as Mundpay; the Whop payment id is the Meta event id. Duplicate `payment.succeeded` events must not send a second access email.
- 1-click upsells post to `/api/public/whop-upsell` and charge the saved Whop card; any miss falls back to the hosted Whop checkout for that plan.

## Mundpay sales webhook
- Mundpay postbacks: enforce `?token=` only when `MUNDPAY_WEBHOOK_SECRET` is set (Mundpay has no signing field); otherwise rely on strict payload validation. Paid orders are also sent to UTMify from the webhook as a backup to Mundpay's native integration, reusing the Mundpay order id so UTMify merges instead of duplicating.
- Before a paid order goes to UTMify, `src/lib/meta-ad-lookup.ts` restores a missing Meta ad id by name through the Meta connection gateway, fail-open and never guessing between two matching ads, because UTMify only attributes `<name>|<id>`.
- Read Meta CAPI credentials from server secrets during dispatch, including the managed Meta connection, so no private token is embedded in the client-reachable module.
- Mundpay paid orders are never dropped: any success status counts as paid, amounts under 1000 are read as dollars, and an unrecognised product falls back to the order total so tracking still fires.
- Mundpay products are identified by name before price, because several products share $47; each paid order emails every product it contains (order bumps included).
- Recovery uses official refused/incomplete/abandoned_cart statuses only after shared-token verification, with a service-only database lease and Brevo idempotency; paid/refunded/chargeback/canceled states permanently suppress reminders, because repeated or delayed postbacks must not chase completed orders. Pending payments are not declines; recovery links preserve attribution and identify the main product before totals.

## Meta Purchase (browser)
- Browser Purchase lives only in `public/purchase-tracker.js` (root layout and static post-purchase pages): one shared record keeps a front sale to one Purchase, eventID = Mundpay order id as in the webhook.
- Upsell payments and webhook orders without a front kit send `UpsellPurchase`, so Meta optimises on front sales; site-generated app links carry `delivery=1` so visits are not counted as sales.

## Meta server events
- The Meta event type for a paid order is decided by product name and offer role before price (`metaEventForProducts(products, offers)`), because upsells share kit prices and the order-total fallback would otherwise report them as Purchase.
- Browser Lead and InitiateCheckout are also posted to `/api/public/meta-event` with the pixel's event id; lookup-key rules live in `src/lib/meta-signals.ts` and are shared by the browser, that route and the webhook, so saved checkout signals (`meta_checkout_signals`, service-only, 14 days) can be found again from the order's tracking. Signal values are never logged, and payload values win over saved ones.
- Inside the `/quiz` frame the quiz forwards `fbq` to the parent page and loads no pixel of its own; direct visits keep their own pixels.

## Back navigation recovery
- Do not intercept browser Back or checkout returns on the offer; retain /payment-help and its attributed checkout links for explicit recovery visits.
- Embedded Whop checkout keeps a history guard on `/checkout` so browser Back returns to the pricing page that opened it (`/offer`, `/`, or `/payment-help`) with quiz state and UTMs intact. The offer page itself still must not trap Back.

## Offer kits
- Offer-page card headings come from `title` in `OFFER_KITS`; `name` and `mundpayName` stay untouched, because delivery and the webhook identify kits by them.
- Keep front-offer kit names, contents and the free bonus in `src/lib/offer-kits.ts`, and build delivery emails with `deliveryFilesFor`, so pages never promise an item the order does not deliver.
- Mundpay names for front kits must keep "<N> Sacred Prayers" and avoid "seal", "protection" and "activation", because the webhook identifies products by name.
- Prayer counts per kit live in `OFFER_KITS`; the prayers themselves live in `scripts/prayers/*.txt`, and `scripts/build-prayer-guides.py` regenerates the PDFs and `public/media/prayers-data.js` from them, so the page, the app reader and the files never disagree.
- Mundpay names carrying a pre-enlargement count are mapped to the current guide for that price, so no buyer receives less than the page promises.

- Guides, audios and pages promised per kit live in `KIT_GUIDES`, `DEVOTIONAL_AUDIOS` and `kitLinksFor` in `src/lib/offer-kits.ts`; the email and the confirmation page both read them, so a kit never gets a different bundle in each place.
- The Blueprint and family guides are built by `scripts/build-offer-deliverables.py` from `scripts/deliverables/*.txt`, and the build fails under 201 pages, because the offer page promises 200+.

## Offer page look
- The offer page uses the `.theme-faith` tokens and `font-display` utility in `src/styles.css`, with its web fonts linked from the route's own `head()`, so the look stays scoped to that page and other pages load no extra fonts.

## Order bumps
- Order bumps live in `src/lib/order-bumps.ts` as their own product kind and are matched by name before any other product, because bump copy can contain words that identify upsells; each bump's text lives in `scripts/deliverables/` and its PDF is rebuilt by its own script, which fails when a promised prayer is missing.

## Support email
- Keep public support contacts, delivery/recovery senders, reply addresses and support notifications aligned when the owner changes the support mailbox, so no entry point exposes a retired personal address.

## Delivery gating
- Signed downloads and members tokens sit behind `DELIVERY_GATING` (default off, `src/lib/delivery-gating.ts`); gated paths check `gatingSecret()` and otherwise keep public delivery, so no buyer loses access. See `docs/DELIVERY_GATING.md`; keep the private `ebooks` bucket in step with rebuilt guides.

## White Page
- Keep `/` as the public White Page for My Faith Sanctuary: English, transparent one-time prices for Seed $27, Roots $47, Harvest $77 and Legacy $100, delivered PDFs, members-area access, FAQ, and footer links to `/refund`, `/support`, `/privacy`, `/terms` and `support.fakko.solutions@gmail.com`. Do not put quiz hype, countdown timers or income promises on `/`. Buy now buttons use the same `/checkout/<tier>?gateway=vendepay` handoff as `/offer`, and the page must not link to `/quiz` or `/offer`.
- `/` always renders the White Page, including visits with query strings or hashes such as `/?utm_source=whop`. Do not redirect `/` to `/quiz`. `/quiz` itself stays the quiz.

## Funnel look, copy and flow
- Technical fixes must leave every page's visible text, layout, brand names, titles/meta and step order untouched, because the owner rejected a rebrand and copy rewrite; visible changes need his explicit request.

## Mundpay 1-click upsells
- 1-click link ids per front kit live in `src/lib/mundpay-upsell-links.ts`; upsell pages use them only when `?k=<kit>` (or the remembered kit) is known and the visit is not a Whop return, so an in-flight Mundpay buyer is not sent to a new checkout. The wheel renders outside `UpsellShell` so `?d=1` can open it before the video reveal.

## Retired personal legal notice
- Keep `/imprint` as a permanent redirect to `/support`, with no personal data or public navigation links, to protect privacy while preserving old bookmarks.
