# Delivery gating

Delivery gating closes the open doors of the digital delivery: guide PDFs stop being public files and the members app stops opening for anyone who types `?paid=true`. It ships **off**. While it is off the site behaves exactly as before.

## What changes when it is on

| | Off (default) | On |
| --- | --- | --- |
| Guide PDFs | Public files under `/media/ebooks/` | Only through `/api/public/download?f=<file>&exp=<unix>&sig=<HMAC-SHA256>`; links expire after 7 days. Requests to `/media/ebooks/*.pdf` go to `/support`. |
| Delivery email (Mundpay webhook) | Public links and attachments, `/faith-app?paid=true` | Signed links and attachments for that order, plus a members link carrying a signed token (`?mt=`) |
| Order Confirmed and Payment Approved pages | Public download buttons | Signed links, only for an order the webhook recorded as paid; otherwise "sent to your email" |
| Members app | Opens for everyone | Needs the signed token from the email or confirmation page; without it the visitor is sent to `/support` |
| "Send to My Email" on Payment Approved | Sends from the browser | Hidden (the webhook email is the delivery) |

## Before turning it on

1. **`MUNDPAY_WEBHOOK_SECRET`** saved in Project Settings → Secrets. Without it anyone could post a fake paid order and receive signed links.
2. **Mundpay postback URL** set to `https://jesuscristoapp2.lovable.app/api/public/mundpay-webhook?token=<the same secret>`, with the paid event enabled. With gating on, the webhook email is the only delivery: if the postback does not arrive, the buyer gets nothing.
3. **`DOWNLOAD_SIGNING_SECRET`** exists in Secrets (already generated; 64 random characters). If it is missing, gating stays off even with the flag on, so no buyer is locked out by a half-configured site.
4. The private storage bucket **`ebooks`** holds every PDF in `public/media/ebooks/` (uploaded on 2026-12-12). After rebuilding a guide, upload the new file to the bucket as well, or signed downloads keep serving the old one.
5. Publish, then make one real purchase with gating still off and confirm the webhook email arrives.

## Turning it on

1. Add the secret `DELIVERY_GATING` with the value `true` and publish.
2. Check, on the published site:
   - `https://jesuscristoapp2.lovable.app/api/public/member-access` answers `{"gating":true,"ok":false}`.
   - A PDF address such as `/media/ebooks/The-60-Sacred-Prayers-Archangel-Michael.pdf` lands on `/support`. **If it still downloads**, the hosting is serving the file before the site's server sees the request; in that case the public copies in `public/media/ebooks/` and `public/2/media/ebooks/` must be deleted (signed downloads read from the private bucket and do not need them). Deleting them makes turning gating off again require restoring those files.
   - A new purchase receives an email whose buttons start with `/api/public/download?` and whose members link carries `mt=`.

To turn it off, delete `DELIVERY_GATING` (or set it to `false`) and publish.

## Limits to know

- Emails sent **before** gating was on carry public links and `?paid=true`; those links stop working once it is on. Earlier buyers who write in need a fresh link (resend the Mundpay postback for their order).
- An order id is the key to the confirmation-page links. Mundpay ids are long random values, but anyone who has the id can fetch that order's links for as long as the order is on record.
- The members app is a static page: its check runs in the visitor's browser, so it stops ordinary sharing, not a determined technical visitor.
- The online reader (`/ebook`), the audio pages (`/prayer-audios`, `/psalm-91-audios`, `/family-blessing-audios`) and the audio files are not gated. The guide link on `/psalm-91-audios` and `/family-blessing-audios` points to the public PDF and lands on `/support` when gating is on; the buyer's copy is in the email.
- The legacy Payment Approved pages still contain a mail credential in the page source. Gating does not remove it; that needs its own change (rotate the credential and move the resend to the server).

## Where the code lives

- `src/lib/delivery-gating.ts`: flag, signatures, members token.
- `src/lib/delivery-access.server.ts`: paid-order record (`delivery_orders` table) and signed links per order.
- `src/routes/api/public/download.ts`, `delivery.ts`, `member-access.ts`: the three endpoints.
- `src/start.ts`: redirects the public PDF paths while gating is on.
