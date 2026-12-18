# Root traffic entry
- [x] Add a first-head inline redirect for root visits with search, preserving search/hash and ignoring saved storage.
- [x] Verify clean root, parameterized root, hash-only navigation and unaffected non-root routes: 12 focused tests and browser checks passed; 337 regression tests passed.

# Offer kits
- [x] Present each tier as a complete kit with a free devotional bonus, delivered by email and on the confirmation page.
- [x] Add the two new bonus guides and highlight what the members app includes on every kit, with delivery and tests.
- [x] Enlarge the kits to 60 / 120 / 180 / 240 prayers, with the new prayers written and delivered in the files and the app reader.
- [ ] Rename the four products in Mundpay with the new kit names (60 / 120 / 180 / 240 Sacred Prayers) — waiting on the user (no Mundpay access from here).

# UTMify and delivery verification
- [x] Use the already-saved BM token for UTMify backup dispatch; 305 regression tests pass, including token fallback, precedence and email delivery on UTMify failure. Bound dispatch to five seconds.
- [x] Check actual Brevo delivery events: recent 06:40 and 06:50 access emails were delivered; the 05:13 access email bounced (mailbox unavailable).
- [ ] Resolve the 05:13 bounced delivery — waiting for the buyer's corrected email; do not resend to the blocked mailbox.
- [ ] Publish this correction — waiting for explicit publication approval.

# Back navigation
- [x] Remove automatic offer-exit and checkout-return interception; preserve explicit /payment-help visits.
- [x] Verify normal Back on desktop and mobile and run recovery regressions (24 tests passed).

# Quiz reference matching
- [x] Match the quiz entrance, name field, spacing, and reward wording to the reference.
- [x] Verify the complete quiz and offer handoff on desktop and mobile.

# Mundpay checkout setup
- [x] Insert the six supplied checkout links and add mapping tests.
- [x] Verify checkout redirects with campaign parameters.
- [x] Configure the 7 Holy Seals checkout with the supplied Mundpay link and test its mapping.
# Mundpay purchase seal
- [x] Install the supplied seal globally and in standalone quiz entries without iframe duplication.
- [x] Verify seal, support modal, and legal links on desktop and mobile.

# Mundpay sales webhook
- [x] Replace the unconfirmed orders API requirement with authenticated postback processing and validation.
- [x] Test authorized and unauthorized delivery paths (mocked services); confirm the live endpoint fails closed before activation.
- [ ] Activate real delivery — waiting for the shared secret to be saved and added to the Mundpay postback URL, then publication and a real payment test.

# Mundpay automatic recovery
- [x] Add authenticated refused/abandoned recovery with exact product links and attribution, without purchase events.
- [x] Add durable duplicate suppression and close recovery on paid/refunded/chargeback/canceled events.
- [x] Test recovery and paid-delivery regressions (71 automated tests; no real provider event).
- [ ] Activate recovery — requires the shared token in Secrets and the Mundpay URL, enabling refused/abandoned events, publication and a real provider event.

# Sanctuary lifetime upsell
- Resumed with owner approval: retain all three upsells and configure Faith Journey first at $37 one-time.
- [x] Replace the subscription copy while preserving the VSL, reveal timing and funnel sequence.
- [x] Support the $37 Sanctuary product in tracking and paid-order delivery, with tests (117 passing).
- [x] Verify the $37 page, original VSL, 392-second reveal, attributed checkout and decline to Holy Seals on desktop and mobile (video progress and external checkout simulated; no real payment).
- [x] Connect the Sanctuary checkout after the owner confirmed repurposing the previous Holy Seals product.
- [x] Restore the Holy Seals buy button and recovery with its replacement Mundpay checkout link.
- [x] Verify the restored Holy Seals checkout and final app navigation on desktop and mobile (external checkout and video progress simulated; no real payment).

# Psalm 91 order bump ($17)
- [x] Write and build the Psalm 91 Divine Shield guide (67 pages, 14 emergency prayers).
- [x] Record the three audio companions and give them a buyer page (/psalm-91-audios).
- [x] Deliver the pack automatically by email when the bump is bought with a kit, with tests (179 passing).
- [ ] Publish, then tick the bump on a real checkout — waiting on the user; the Mundpay product name must keep "Psalm 91".

# Price-specific checkout paths
- [x] Separate front-kit checkout paths while retaining legacy links, attribution and recovery.
- [x] Verify all four kit destinations and manual/automatic navigation in the browser (Mundpay intercepted; no real payment).

# Support email
- [x] Replace personal email across public contacts, purchase pages, delivery, recovery and support notifications.
- [x] Check support/legal/confirmation pages in the browser and run all 193 regression tests, including new delivery/recovery sender assertions.
- [ ] Activate the new Brevo sender — waiting for the owner to confirm the verification email sent to support.fakko.solutions@gmail.com before publishing; no real email dispatch tested.

# Invisible technical fixes only (owner reverted the visible changes)
- [x] Restore every page to the version before the tracking/rebrand requests; keep look, copy and flow.
- [x] One shared browser Purchase tracker; upsells send UpsellPurchase; webhook sends Purchase only for front kits with buyer signals.
- [x] Delivery gating behind DELIVERY_GATING (default off) with docs/DELIVERY_GATING.md.
- [x] Remove the hidden domain-lock script, old-platform comments and the personal email check in the members app.
- [ ] Turn delivery gating on — waiting on the owner: MUNDPAY_WEBHOOK_SECRET, the Mundpay postback URL and a real purchase test first.
- [ ] Publish — waiting on the owner's go-ahead (asked not to publish).


# Imprint privacy
- [x] Remove the personal legal notice and Imprint links from all current entry pages.
- [x] Verify the redirect and remaining legal links in the browser; all 274 existing tests passed.

# Earlier upsell offers
- [x] Reduce offer reveal to 120 / 180 / 120 seconds without changing videos, prices, payment links or layout.
- [x] Verify threshold boundaries in all three running pages and run 277 passing regression tests.
- [ ] Publish the shorter waits — waiting for the owner’s explicit request.

# Meta image campaigns (1-1-1)
- [x] Send the 43 image creatives and 1 video to the new ad account (WebP converted to JPG first).
- [ ] Create one campaign per creative (1 ad set, 1 ad) mirroring the active campaigns: Sales, Purchase, bid cap, US/NZ/CA/GB/AU, 18-65, quiz link — waiting on the owner's daily budget, ad text and start state.
