# MIMI L'Afro Mart – food ordering site

Phone-first static site on GitHub Pages. No build step.

| File | Purpose |
|---|---|
| `index.html` | Public website |
| `admin-app/` | Installable admin app: sales, products, testimonials, store details |
| `data/store.json` | Products, testimonials and store details (written by the admin app) |
| `media/` | Photos and videos uploaded from the admin app |

Test locally with a web server (`python3 -m http.server`); opening the file directly will not load the data.

## Payments

Manual Interac e-Transfer. Set `payEmail` and `payName` in `data/store.json` (or Admin, Settings, Payments once connected). Until `payEmail` is set, customers are told the details will be sent on WhatsApp. The owner checks the bank account and records the sale.

Card (Square): set `cardPay` to `true` (Admin, Settings, Payments once connected). Checkout then offers card, and the owner sends a Square payment link for the order total on WhatsApp.

Not built yet: automatic payment confirmation. It needs the bank or provider's API and a server (for example Cloudflare Pages Functions).

## Delivery address and map pin

Delivery orders use Canadian address fields (province list, postal code check). Customers can pin their door on a map; the order includes a Google Maps link.

- Map: Leaflet (`vendor/leaflet/`) with tiles from `settings.mapTiles` (OpenStreetMap by default: best effort, no guarantee, see its tile usage policy).
- Address from pin: set `settings.geoKey` to a Geoapify API key. Empty means customers type the address.

## Admin app

Open `/admin-app/` on the phone and install it (Android: menu, Install app. iPhone: Share, Add to Home Screen).

Starting login: `admin` / `admin`. It can be changed in Settings and applies to that phone only.

**Practice mode (current):** `CONNECT=false` in `admin-app/index.html`. Changes and sales stay on the phone and the website does not change.

Set `CONNECT=true` to save to the website. Each phone then asks once for a GitHub fine-grained token (this repository only, **Contents: Read and write**) and a records password (10+ characters). Practice data is not transferred. The notes below apply to connected mode.

Each product can have up to 8 photos; the first is the main one.

- Product, testimonial and detail changes are committed to `main`; the site updates in about a minute.
- Sales are stored encrypted with the records password on the `admin-data` branch. A forgotten records password cannot be recovered.
- Orders arrive on WhatsApp, so confirmed sales are recorded by hand in the Sales tab.

Pull before editing: the admin app commits to this repository.
