# MIMI L'Afro Mart – food ordering site

Phone-first static site on GitHub Pages. No build step.

| File | Purpose |
|---|---|
| `index.html` | Public website |
| `admin.html` | Admin panel: sales, products, testimonials, store details |
| `data/store.json` | Products, testimonials and store details (written by the admin panel) |
| `media/` | Photos and videos uploaded from the admin panel |

Test locally with a web server (`python3 -m http.server`); opening the file directly will not load the data.

## Admin panel

Each product can have up to 8 photos; the first is the main one.

Open `/admin.html`. First time on a device: paste a GitHub fine-grained token (this repository only, **Contents: Read and write**) and choose an admin password (10+ characters). Afterwards only the password is needed.

- Product, testimonial and detail changes are committed to `main`; the site updates in about a minute.
- Sales are stored encrypted with the admin password on the `admin-data` branch. A forgotten password cannot be recovered.
- Orders arrive on WhatsApp, so confirmed sales are recorded by hand in the Sales tab.

Pull before editing: the admin panel commits to this repository.
