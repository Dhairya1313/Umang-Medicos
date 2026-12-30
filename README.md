# Umang Medicose website

A price check site for the store. There is no online ordering.

## Change medicines, prices or stock

1. Replace `data/medicines.xlsx`. The first sheet is used. It needs a medicine name column and an MRP or selling price column. Generic name, manufacturer, category, form, pack, schedule, batch, expiry and stock are used when present.
   Names are matched to `data/medicine-details.csv`, which holds the tidy name, salt, category, form, pack and prescription label for each name in the sheet, and can hold a row back. Add a line there for each new medicine. Do not use commas inside a cell.
2. In `data/store.json`, set `stockUpdatedOn` to the date of the list. When the full list is in place, set `notice` to an empty string, which removes the bar at the top and lets search engines find the site.
3. Run `npm install` once, then `npm run build`.
4. Read `medicine-report.md`. It lists rows held back (expired, priced above MRP, no price, unreadable expiry, repeated) and rows to check (no expiry, no batch, expiring within 90 days).
5. Commit and push. Vercel builds the site from the repository (framework: Vite, output folder: `dist`).

## Change store details

Everything is in `data/store.json`: name, phone, addresses, licences and pharmacist. The noscript line in `index.html` repeats the phone, address and licence numbers. The photo is `public/pharmacist.jpg`.

The site shows only the Shaukat Ali Road address, as the store asked. The drug licence words the address differently, so ask the drug inspector before relying on the licence page as the official disclosure.

The store sells at MRP. PTR is what the store pays, so it is never shown. This repository is public: delete the PTR column from the sheet before committing it.

`showPurchasePrice` is `false`. While it is off, purchase prices are left out of the published files altogether.

## Counter QR poster

Open `/poster` on the live site and print it. Set `siteUrl` in `data/store.json` once the final address is known.

## Commands

`npm run dev` starts a local copy. `npm test` tests the medicine list checks.
