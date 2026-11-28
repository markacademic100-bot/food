# MIMI L'Afro Mart – food ordering site

Phone-first static site on GitHub Pages. No build step.

| File | Purpose |
|---|---|
| `index.html` | Public website |
| `admin-app/` | Installable admin app: sales, products, testimonials, store details |
| `data/store.json` | Products, testimonials and store details (written by the admin app) |
| `media/` | Photos and videos uploaded from the admin app |

Test locally with a web server (`python3 -m http.server`); opening the file directly will not load the data.

## Admin app

Open `/admin-app/` on the phone and install it (Android: menu, Install app. iPhone: Share, Add to Home Screen).

First login on a phone: `admin` / `admin`, then enter once a GitHub fine-grained token (this repository only, **Contents: Read and write**) and a records password (10+ characters). The login can be changed in Settings and applies to that phone only. The login alone gives no access to the store; the token does.

Each product can have up to 8 photos; the first is the main one.

- Product, testimonial and detail changes are committed to `main`; the site updates in about a minute.
- Sales are stored encrypted with the records password on the `admin-data` branch. A forgotten records password cannot be recovered.
- Orders arrive on WhatsApp, so confirmed sales are recorded by hand in the Sales tab.

Pull before editing: the admin app commits to this repository.
