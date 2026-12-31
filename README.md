# Large Pharma stock count

Phone-first stock counting app (Bangla UI) for about 4,600 products. Static page plus one Vercel function (`api/items.js`) and PostgreSQL.

- Search by typing or voice (Bangla or English, spelling mistakes allowed)
- Add quantities that keep adding up; edit or delete any entry or product
- Sorted by category, then company
- Cartons: close the open carton to print a slip of what went in since the last one
- Excel export of products in stock, followed by products with a suspected brand/category problem
- Works offline after the first visit

## Data

Every change is saved on the phone first, then synced to PostgreSQL, so it works offline.
Quantities are merged entry by entry: two phones can count the same product.
Tables are created on the first request (`lp_stock_items`).

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `APP_PIN` | Access code for the app, at least 8 characters |

`products.json` rows: `[id, name, category, company, inactive]`
`issues.json` rows: `[id, type, message, suggested value, value when flagged]`

## Run locally

```powershell
npm install
npx vercel dev
```

## Deploy

Import the repository in Vercel with Framework Preset **Other**, add both variables, deploy.
