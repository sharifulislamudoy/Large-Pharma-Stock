# Large Pharma stock

Phone-first app (Bangla UI), installable on the home screen (PWA). Static pages plus Vercel functions.

- `index.html`: live stock. Shows the shop admin site's own stock exactly as it is, minus included, and refreshes every 10 seconds. Search, filter, sort.
- `pending.html`: purchases still to be entered on that site, for the Processing and Shipped orders of a time range
- `count.html`: stock counting by hand, kept apart from the live stock (PostgreSQL, works offline, cartons, Excel, backup)

The first two only read the shop's site (`lib/shop.js`); nothing is written to it.

## Data

Every change is saved on the phone first, then synced to PostgreSQL, so it works offline.
Quantities are merged entry by entry: two phones can count the same product.
Tables are created on the first request (`lp_stock_items`).

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `APP_PIN` | Access code for the app, at least 8 characters |
| `SHOP_URL` | Shop admin site, e.g. `https://shop.example.com` (for the live pages) |
| `SHOP_USER`, `SHOP_PASS` | Login for that site, used on the server only |

`shop-catalog.json`: category and company per SKU for the live stock page
`products.json` rows: `[id, name, category, company, inactive]`
`issues.json` rows: `[id, type, message, suggested value, value when flagged]`

Left to enter = boxes ordered in the range that the stock, without later orders, does not cover (`pending-calc.js`).

## Run locally

```powershell
npm install
npx vercel dev
node --test
```

## Deploy

Import the repository in Vercel with Framework Preset **Other**, add both variables, deploy.
