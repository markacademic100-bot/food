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

Manual Interac e-Transfer. Set `payEmail` and `payName` in `data/store.json` (or Admin, Settings, Payments once connected). Once `payEmail` is set, every e-Transfer order carries a line in the WhatsApp message and PDF where the customer confirms they are sending the payment to it. Every order lists a link to the main picture of each food ordered.

**Order PDF:** a themed PDF (shop banner, order number, customer, address and map pin, payment note, food photos with links, total).
- **Cloudflare address (Worker with the R2 bucket):** while the customer fills in the order, the PDF is built and stored (`/api/order-pdf`, saved under `orders/` in R2). **Place My Order** opens the shop chat with a short message and the PDF link; the customer presses send. Links are unguessable but open to anyone who has them. Drafts that are never sent are stored too, so add an R2 lifecycle rule that deletes objects with the prefix `orders/` after a period such as 30 days.
- **Where files cannot be stored (GitHub Pages):** the button hands the PDF to the phone's share menu with a caption; the customer picks WhatsApp and the shop chat. Browsers that cannot share files open the shop chat with the written order and save the PDF to attach.

Card (Square): set `cardPay` to `true` (Admin, Settings, Payments once connected). Checkout then offers card, and the owner sends a Square payment link for the order total on WhatsApp.

Not built yet: automatic payment confirmation. It needs the bank or provider's API and a server (for example Cloudflare Pages Functions).

## Delivery address and map pin

Delivery orders use Canadian address fields (province list, postal code check). Customers can pin their door on a map; the order includes a Google Maps link.

- **Full map (Google Maps):** set `settings.googleKey` in `data/store.json`. Customers get Google's satellite view with all roads, buildings, businesses and place names, plus a street map. They tap or drag to place the pin, or use their location. A **3D view** button shows realistic buildings (Google Earth style) where Google has 3D coverage; elsewhere the view is mostly flat.
- **Getting the key:** in Google Cloud, create a project, turn on billing, enable **Maps JavaScript API**, **Geocoding API** and **Elevation API** (ground height for the 3D camera), then create an API key. Under key restrictions, allow only your website addresses (for example `markacademic100-bot.github.io/*` and your Cloudflare domain) and only those three APIs. Google gives a free monthly allowance (10,000 flat map loads, 5,000 3D loads and 10,000 address lookups when last checked) and charges beyond it, so set a daily quota and a budget alert.
- **If the backend database already holds the store data,** add `googleKey` there; the file is only the fallback.
- **Without a key, or if Google rejects it:** the basic map (Leaflet, `vendor/leaflet/`) uses Esri satellite tiles and `settings.mapTiles` (OpenStreetMap). Esri staff have stated that the keyless Esri service used here is not available for commercial use, so use the Google key (or a licensed tile provider) for the live shop.
- **Address from pin:** uses Google when its key is set. Otherwise `settings.geoKey` (Geoapify). With neither, customers type the address.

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

## Backend (Cloudflare Pages + Turso)

`functions/` holds the server code (Cloudflare Pages Functions). It talks to a Turso database over HTTP.
Tables are created automatically on first use.

Set these in Cloudflare: Workers & Pages > your project > Settings > Variables and Secrets (add them as **secrets**):

| Name | What it is |
|---|---|
| `TURSO_URL` | the database URL, `libsql://...turso.io` |
| `TURSO_AUTH_TOKEN` | the Turso token |
| `SESSION_SECRET` | any long random text (40+ characters) that signs the admin login |
| `ADMIN_PASSWORD` | the first admin password (the first sign-in saves it hashed in the database) |
| `ADMIN_USERNAME` | optional, defaults to `admin` |

Public: `GET /api/store`, `POST /api/orders`. Admin (login cookie): `POST /api/admin/login`, `GET|DELETE /api/admin/me`,
`PUT /api/admin/store`, `GET|PATCH /api/admin/orders`, `POST /api/admin/password`.
Without these secrets the site keeps working from `data/store.json`.

### Deploying as a Cloudflare Worker (static files + API)

`wrangler.jsonc` + `worker.js` run the `/api/*` routes and serve the site files. `.assetsignore` keeps server code and config out of the public files.
The Worker name in `wrangler.jsonc` ("food") must match the Worker's name in the Cloudflare dashboard.
Secrets are added in the dashboard: Workers & Pages > the Worker > Settings > Variables and secrets.

### Photos and videos (Cloudflare R2)

Uploads go to an R2 bucket bound as `PHOTOS` (bucket `food-media`) and are served from `/media/<name>`.
Admin endpoints: `POST /api/admin/upload` (raw file body + Content-Type; photos up to 3 MB: JPG/PNG/WebP, videos up to 25 MB: MP4/MOV/WebM),
`GET|DELETE /api/admin/media`. Files are checked by content, not just by name. Add this to `wrangler.jsonc` once the bucket exists:
`"r2_buckets": [{ "binding": "PHOTOS", "bucket_name": "food-media" }]`
