# Shohag Shop Inventory

Manual weekly & monthly inventory stocktake and investment tracker backed by **Google Sheets + Google Apps Script** (`code.js`) with a mobile-first Vue 3 + Bootstrap 5 CSS PWA front end.

**Live App (GitHub Pages):** `https://root-96.github.io/shohag-shop-inventory/`  
**Live Google Sheet:** [Shohag Shop Inventory](https://docs.google.com/spreadsheets/d/1-LYdGFslrC_EJ0E5l8C4Cle5EVczdcu8kqSpsk1_qWg/edit)  
**Release History:** See [`CHANGELOG.md`](CHANGELOG.md).

## Key Features
- **Manual Periodic Stocktake (No Barcode/QR):** Count items weekly, monthly, or on special stocktake dates with `−` / `+` steppers, inline buying-cost (`কেনা দাম`) editing, category filter, search, and **Copy Previous Count**.
- **Local Input Sync + Amber Cache Highlight:** Any unsaved changes (`qty`, `unitCost`, `periodType`, `notes`) automatically sync to `localStorage` (`ssi_count_draft_v1`) per date so refreshes or customer interruptions never lose work. Cached inputs are highlighted in warm amber until you save to Google Sheet or tap **সব মুছুন (Clear All)**.
- **Price-Locked History:** Each saved stocktake records `Qty × Unit_Cost` for that date in `Count_Details`, so future supplier cost changes never alter past monthly/weekly totals.
- **Insights & Report:** Category investment breakdown (`%` bars), low-stock alerts (`Min_Qty`), Weekly/Monthly filterable history with a remembered mobile **Cards / Table** toggle, and 1-tap WhatsApp summary copy.
- **Theme & Auth:** System / Light / Dark mode (`color-scheme`), Daily PIN (`App_PIN`, 1 day) + silent Admin PIN (`Master_PIN`, 30 days).

## 1. Run Locally

```powershell
python -m http.server 8081
```

Open `http://localhost:8081` in your browser. By default, the app connects directly to the deployed Google Apps Script Web App (`Google Sheet` mode). On public hosting, it runs strictly live-only (`cache: 'no-store'`) for Sheet data while keeping unsaved count drafts safely synced in `localStorage` until saved. Local Demo Mode (`Daily PIN: 1234`) can be switched on via **Google Sheet Sync → Local Demo Mode** on `localhost`.

## 2. Live Google Sheet & PIN Modes

1. The deployed Apps Script Web App URL (`https://script.google.com/macros/s/AKfycbzIoeiVh0xLXtn4Qp2EdZt8X7TDz9RRl1hSvDJ_8UdLWfdJ-eKzKD_aR1knV8ETunsjnw/exec`) is pre-configured as the default backend in `app.js`, connected to [Shohag Shop Inventory](https://docs.google.com/spreadsheets/d/1-LYdGFslrC_EJ0E5l8C4Cle5EVczdcu8kqSpsk1_qWg/edit).
2. **Daily PIN (`App_PIN`):** Stored privately in `Catalog!K5:L5` (`1234` by default) — unlocks for **1 day** per browser and can be updated anytime in the **ক্যাটালগ ও সেটিংস** tab.
3. **Admin Master PIN (`Master_PIN`):** Stored privately in `Catalog!K6:L6` — unlocks silently for **1 month** per browser.
4. To re-deploy backend changes in [`code.js`](code.js): run `clasp push` and deploy a new Web App version (**Execute as:** `Me`, **Who has access:** `Anyone`).

## 3. Install as Android / Mobile App (PWA)

- Includes `manifest.webmanifest`, 192×192 / 512×512 / maskable icons (`icons/icon-*.png`), and a strictly **network-only** service worker (`sw.js`) so live ledger data is never served stale.
- Open the hosted URL in Chrome on Android and tap **Install** (or **⋮ → Install app / Add to Home screen**).
