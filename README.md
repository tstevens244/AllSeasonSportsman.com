# AllSeasonSportsman.com

Online store for All Season Sportsman LLC: replacement gun parts, reloading supplies and hunting gear.
It's the third sales channel after eBay and Amazon, and it reads its catalog from Sellbrite.

## How it works

```
Sellbrite ──(read-only, daily)──> data/products.json ──> build ──> dist/ (static HTML) ──> Cloudflare Pages
                                   data/copy/*.json  ──┘                                  └─ functions/ (checkout, accounts)
                                                                                              └─ D1 database (orders, users)
                                                                                              └─ Veeqo (stub, after payment)
```

* **Static pages** for every product, shelf, gun, caliber and brand, built by `scripts/build.mjs` in about four seconds for 1,800 products. No framework, no runtime dependencies. Pages are plain HTML, so they load fast and are easy for Google to read.
* **Cloudflare Pages Functions** (`functions/`) handle the few dynamic parts: placing orders, accounts and the admin order list. Data lives in Cloudflare D1. The free tiers should cover this store.
* **Shared rules** (`src/lib/rules.js`) for stock, shipping and the California block run in the browser *and* on the server. The server re-checks every order against `dist/data/catalog.json` and never trusts prices from the browser.

## Store settings

Almost everything a non-developer would change is in **`config/site.js`**: shipping methods and prices, handling time, hide-or-show out-of-stock items, the California rule, payment mode and the home page photo. Items marked `GUESS` need a decision. How products are sorted into sections and shelves is in **`config/shelves.js`** (see below).

| Rule | Where | Notes |
|---|---|---|
| No backorders | `catalog.allowBackorders = false` | Cart quantity is capped at Sellbrite's available count. |
| Out-of-stock items | `catalog.hideOutOfStock` | `false` shows them with an "Out of stock" label. `true` drops their pages. |
| California block | `californiaRule` | Brand `Wilson` or `Wilson Combat` today. Add the tag `no-ca` in Sellbrite, or a custom attribute `NoCA = Yes`, to block any other product. |
| Shipping | `shipping.methods` | Free standard plus paid faster option ($12.95 is a guess). |
| Payments | `payments` | **Orders are locked** (`ordersLocked: true`): checkout looks finished, but the browser shows a notice instead of submitting and the server refuses every order. Set it to `false` to take order requests (customer gets an emailed payment link) until a processor is connected. |

## Running it locally

```bash
npm install
npm run build          # builds dist/ from sample data (or data/products.json if present)
npm test               # rules, shelves, names, diagrams, search, stock, Veeqo payload
npm run db:init        # creates the local D1 tables
npm run dev            # http://localhost:8788 with the Functions and local database
```

## Product data

* `npm run sync` pulls products and stock from the Sellbrite API into `data/products.json`. It **only sends GET requests**; never add writes to it. It needs `SELLBRITE_TOKEN` and `SELLBRITE_SECRET` in `.dev.vars` (local, git-ignored) or as Cloudflare Pages secrets. `npm run build` runs the sync first, so every Cloudflare build pulls fresh data; if Sellbrite fails, the build fails and the last good version stays live. `npm run build:offline` skips the sync. Without the keys the build uses `data/sample-products.json` (24 made-up products).
* `data/products.json` is git-ignored because this repo is public.
* Sellbrite's category paths come from eBay and are often wrong for a shopper, so the site doesn't use them. It sorts by brand and name instead (next section).
* **Test copies**: Cloudflare builds one for every branch, without the Sellbrite keys. `scripts/test-copy-data.mjs` gives those builds the product list the live store already publishes at `/data/catalog.json`, so they show real products. Descriptions and extra photos aren't in that list.
* Product photos come straight from Sellbrite's image CDN. Products with no photo get a placeholder.

## How the store is arranged

The home page is a wall of small photos: every kind of thing in stock, in six sections, so any shelf is one click away. Above it are the guns and calibers people ask for most.

* **Sections and shelves** are listed in `config/shelves.js`, followed by the rules that put each product on a shelf by reading its brand and name. A small part can be on two shelves (a trigger spring is under Springs and under Triggers). A shelf with nothing in stock hides itself.
* **Guns and calibers** are read from the product name too. If the name doesn't say, the product gets no label, so nobody is told a part fits when we don't know. `/for/1911/` and the other pages like it, the filters on each shelf and the search box all use the same rules.
* **New products** sort themselves by the same rules at the next build. When no rule knows an item, it goes to the general shelf of the right section ("More Gun Parts" and so on, hidden while they are empty). The section comes from a word in the name, then a gun in the name, then the Sellbrite category, then whatever the brand usually makes. `/admin/shelves/` lists these items so someone can give them a shelf.
* **To move one product**, add its part number to `placed` in `config/shelves.js`. That beats the rules. A Sellbrite custom field called `Shelf`, or a tag like `shelf: Springs`, does the same if Sellbrite's API sends it. Its docs list custom fields but not tags, and neither has been tried on a real product yet.
* **To check the sorting**, run `npm run shelves`. It counts every shelf and lists products no rule matched. `npm run shelves -- "Springs"` and `npm run shelves -- fits glock` list what's on one shelf or for one gun.
* **Shelf photos** are `public/img/shelves/<shelf-name>.webp`, 240 x 180, on white. A shelf without one uses its first product's photo.
* **Names**: listing names carry part numbers and "Choose Size" notes meant for eBay. `src/lib/names.js` tidies what's shown. Page addresses still come from the listing name, so they never change.
* **Sizes**: when three or more sizes of the same thing are in stock, lists show one line that opens a page to choose the size.

### Parts diagrams

The pages for the 1911, the Glock and the Ruger 10/22 (`/for/1911/` and so on) open with a numbered drawing of the gun. A number shows the products for that part, with their live price and stock and an Add button. Each item page links back to its own number.

* **What goes under a number** is in `config/diagrams.js`: a name for the part and what a listing's name has to say. New listings sort themselves by it at the next build. For a listing with a misleading name, put its part number in `skus`. Whatever matches no number stays on the page, below the diagram, and `/admin/shelves/` lists the gun parts among them.
* **The picks** above a drawing (1911 size, Glock model and generation) only hide what a listing's name rules out. When a name doesn't say, the product stays and a note tells the customer to check its page first. `src/lib/diagrams.js` reads the names. `src/lib/diagram-rules.js` compares them with the picks, in the build and in the browser.
* **The pictures** and the place of every number are made together by a drawing program that isn't in this repository. `public/img/diagrams/README.md` says where it is and how to add a gun.
* **Never give a number to a different part.** People link to numbers and write them down.

### Logo, favicon and share picture

| File | Used for |
|---|---|
| `public/img/logo.svg` | Header logo. `logo.png` is the same logo for search engines. |
| `public/favicon.ico`, `public/favicon.svg`, `public/apple-touch-icon.png` | Browser tab, Google results and phone home screen. Google does not list SVG as a supported favicon, so keep the `.ico`. |
| `public/img/share-card.png` | Picture shown when someone shares a link to any page that isn't a product (`shareImage` in `config/site.js`). |

Product links share the product's own first photo. Products with no photo use the share picture. `shareTags()` in `src/templates/layout.js` writes the tags.

### Product copy

Sellbrite descriptions are thin, so the site can use its own copy from `data/copy/<SKU>.json`. `npm run copy -- --limit 25` writes these with Claude (needs `ant auth login` or `ANTHROPIC_API_KEY`; about a cent per product). It never overwrites a file, so edits are safe. Every generated file says `"reviewed": false` until someone checks it. The prompt tells Claude not to invent fitment or specs.

## Live stock

Stock on the site is never more than about a minute behind Sellbrite, without rebuilding:

* The build bakes each SKU's stock into the pages and `/data/catalog.json`, and records when it was pulled in `/data/stock-meta.json`.
* `GET /api/stock?skus=A,B` (`functions/_lib/stock.js`) asks Sellbrite only for inventory changed since that pull (`GET /inventory?updated_at_min=...`, usually one request), lays it over the snapshot and caches the answer for 60 seconds. `/js/stock.js` calls it on every page load and updates the badges, the buy box and the cart.
* When an order is placed, the server asks Sellbrite for each item's exact stock (`GET /inventory?sku=...`, no cache) and refuses the order if Sellbrite can't be reached.

Reading is GET only and uses the same `SELLBRITE_TOKEN` / `SELLBRITE_SECRET` Pages secrets as the build. A rebuild every few hours keeps the "changed since" list short.

**Website sales lower stock in Sellbrite** (owner's decision, 2026-12-25), so eBay, Amazon and Walmart don't sell the same unit. Sellbrite holds the stock and Veeqo only receives orders, so Veeqo can't do it. When an order is marked paid (`markOrderPaid` in `functions/_lib/order-paid.js`, called by the payment processor's webhook later, or by the shop with `POST /api/admin/order-paid` for emailed payment links), `functions/_lib/sellbrite-stock-write.js` reads each sold SKU's count and sets `available` to that minus the quantity sold (`PUT /inventory`). It is the only write the site makes to Sellbrite: one field, only the SKUs on the order. Unpaid orders never touch Sellbrite. Marking paid twice never lowers stock twice. If the write fails, the order is flagged and an alert says to fix it by hand. Turn it off with `stockWriteBack.enabled` in `config/site.js`. Set `SELLBRITE_WAREHOUSE_UUID` if Sellbrite ever has more than one warehouse.

## Deploying (first time)

1. Done 2026-12-20: Pages project `allseasonsportsman` is connected to this repo (Git integration). Build command `npm run build`, output `dist`. Every push deploys; https://allseasonsportsman.pages.dev is the preview address (not indexed, see `public/_headers`).
2. Sellbrite: in Cloudflare, Workers & Pages > allseasonsportsman > Settings > Variables and Secrets, add secrets `SELLBRITE_TOKEN` and `SELLBRITE_SECRET` (from Sellbrite > Settings > API), then retry the latest deployment.
3. Stock refresh: in Cloudflare, Settings > Builds > Deploy hooks, create a hook; save its URL as the GitHub repository secret `CF_PAGES_DEPLOY_HOOK`. `.github/workflows/deploy.yml` pings it every 3 hours (once the workflow is on `main`).
4. Database: done 2026-12-25. D1 database `allseasonsportsman` is bound as `DB` in `wrangler.toml`. After changing `schema.sql`, run it in Cloudflare under D1 > allseasonsportsman > Console (or `npx wrangler d1 execute allseasonsportsman --remote --file=schema.sql`). Before taking orders, add secrets `ADMIN_TOKEN` (long random string) and optionally `ORDER_NOTIFY_WEBHOOK`.
5. Point the domain at the Pages project (Cloudflare DNS), then submit `https://allseasonsportsman.com/sitemap.xml` to Google Search Console.

## Orders

* New orders and order requests go to D1 and (if set) the notify webhook.
* `/admin/` lists recent orders. It asks for `ADMIN_TOKEN`. Putting `/admin/*` behind Cloudflare Access is a good next step.
* `functions/_lib/veeqo.js` builds and sends the Veeqo order. It does nothing until `VEEQO_API_KEY` and `VEEQO_CHANNEL_ID` are set **and** the order is paid.
* Stock is not reserved in Sellbrite when someone places an order request; the site only reads Sellbrite.

## SEO

* One page per product at `/p/<name>-<sku>/` with a unique title (`src/lib/titles.js` puts the part number right after the brand), meta description, canonical URL, Open Graph tags and `Product` + `Offer` structured data (price, stock, condition, free shipping, handling and transit time).
* `BreadcrumbList` on every product, shelf and guide page; `Organization` and `WebSite` with a site search box on the home page; `CollectionPage` on sections, shelves, guns, calibers and brands.
* Each parts diagram is one large picture with its numbers in it, listed in `sitemap.xml` for Google Images. The parts and prices next to it are plain HTML.
* `sitemap.xml` and `robots.txt` (cart, checkout, account and API are blocked).
* Guides (`content/guides/*.md`) for how-to content. Policy pages live in `content/pages/*.md`.

## Not done yet

* Payment processing (deferred: most processors refuse these products).
* Sales tax, password reset emails, order confirmation emails.
* Section photos are free Unsplash photos picked by description (`config/shelves.js`, and `lifestyle` in `config/site.js` for the home page); swap in your own any time.
* Product lists load full-size photos from Sellbrite, which has no small ones. Once the store is on its own domain, Cloudflare can shrink them on the way.
* Lawyer review of the returns, privacy and terms pages (first drafts are in `content/pages/`).
