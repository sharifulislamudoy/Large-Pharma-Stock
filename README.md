# Large Pharma stock count

Phone-first stock counting app (Bangla UI) for about 4,600 products. Static site, no build step, no backend.

- Search by typing or voice (Bangla or English, spelling mistakes allowed)
- Add quantities that keep adding up; edit or delete any entry or product
- Sorted by category, then company
- Excel export of products in stock, followed by products with a suspected brand/category problem
- Works offline after the first visit

## Data

Stock is saved in the browser's localStorage on the device used. It is not shared between devices.
Use Excel > Backup to save a copy and restore it elsewhere.

`products.json` rows: `[id, name, category, company, inactive]`
`issues.json` rows: `[id, type, message, suggested value, value when flagged]`

## Run locally

```powershell
npx serve .
```

## Deploy

Import the repository in Vercel with Framework Preset **Other**. No build command, no environment variables.
