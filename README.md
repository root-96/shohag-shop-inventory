# বিসমিল্লাহ টেলিকম — স্টক ও ইনভেন্টরি

Manual weekly & monthly inventory stocktake and investment tracker built with **Vue 3 SFC + Vite + Bootstrap 5 + Chart.js**, backed by **Google Sheets + Google Apps Script** (`code.js`).

**Live App (GitHub Pages):** `https://root-96.github.io/shohag-shop-inventory/`  
**Live Google Sheet:** [বিসমিল্লাহ টেলিকম Inventory](https://docs.google.com/spreadsheets/d/1-LYdGFslrC_EJ0E5l8C4Cle5EVczdcu8kqSpsk1_qWg/edit)  
**Release History:** See [`CHANGELOG.md`](CHANGELOG.md).

## Stack & Architecture
- **Frontend:** Vue 3 (SFC, JavaScript — no TypeScript), Vite, Bootstrap 5, Bootstrap Icons, Chart.js (lazy-loaded in `ReportTab.vue`), tested with Vitest + jsdom.
- **Modular Source:**
  - `src/utils/` — Pure date (`dd/mm/yyyy`), formatting, storage, browser, demo dataset, and inventory math utilities.
  - `src/composables/` — `useUi`, `useAuthSync`, `useCount`, `useCatalog`, `useReport`, and singleton coordinator `useAppStore`.
  - `src/components/` — `PinLockScreen`, `TopBar`, `ValuationBar`, `AppTabs`, `CountTab`, `ReportTab` (async chunk), `CatalogTab`, `ToastPopover`, and native `<dialog>` modals under `dialogs/`.
- **Build & Deploy:** Local build via `pnpm` and static deploy to the `gh-pages` branch via `gh-pages -d dist` (no GitHub-side build).

## Key Features
- **Manual Periodic Stocktake (No Barcode/QR):** Count items weekly, monthly, or on special stocktake dates with `−` / `+` steppers, inline buying-cost (`কেনা দাম`) editing, category filter pills, search, and **Copy Previous Count**.
- **Local Input Sync + Amber Cache Highlight:** Unsaved changes (`qty`, `unitCost`, `periodType`, `notes`) auto-sync to `localStorage` (`ssi_count_draft_v1`) per date and highlight in warm amber until saved to Google Sheet or cleared via **সব মুছুন (Clear All)**.
- **Price-Locked History & Insights:** Each saved count locks `Qty × Unit_Cost`, plus KPI cards, Chart.js stock investment trend chart, category `%` breakdown bars, low-stock alerts, WhatsApp summary copy, and a remembered mobile **Cards / Table** toggle.
- **Theme & Auth:** System / Light / Dark mode (`color-scheme`) and Daily PIN (`App_PIN`, 1 day per browser).

## 1. Local Development & Testing

```powershell
pnpm install
pnpm run dev
```

Run unit tests and production build:

```powershell
pnpm test
pnpm run build
```

On `localhost`, switch between **Google Sheet** and **Local Demo Mode** (`Daily PIN: 1234`) anytime inside **Google Sheet Sync**.

## 2. Deploy Locally to GitHub Pages

```powershell
pnpm run deploy
```

This runs `vite build` locally and publishes `dist/` directly to the `gh-pages` branch.

## 3. Live Google Sheet Backend

1. Deployed Apps Script Web App URL is pre-configured in `src/utils/constants.js`, connected to [বিসমিল্লাহ টেলিকম Inventory](https://docs.google.com/spreadsheets/d/1-LYdGFslrC_EJ0E5l8C4Cle5EVczdcu8kqSpsk1_qWg/edit).
2. **Daily PIN (`App_PIN`):** Stored in `Catalog!K5:L5` (`1234` by default) — changeable anytime in **ক্যাটালগ ও সেটিংস**.
3. To re-deploy backend changes in [`code.js`](code.js): run `clasp push` and deploy a new Web App version (**Execute as:** `Me`, **Who has access:** `Anyone`).
