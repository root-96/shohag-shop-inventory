(() => {
  const { createApp, ref, reactive, computed, watch, onMounted, nextTick } = Vue;
  const { useStorage, useOnline, useClipboard } = VueUse;
  // Unwraps Vue reactive Proxy wrappers safely (structuredClone throws DataCloneError on Proxies)
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbzIoeiVh0xLXtn4Qp2EdZt8X7TDz9RRl1hSvDJ_8UdLWfdJ-eKzKD_aR1knV8ETunsjnw/exec';
  const APP_VERSION = 'v1.0.2';
  const APP_RELEASE_DATE = '20/12/2026';
  const IS_LOCALHOST = ['localhost', '127.0.0.1', '::1', ''].includes(window.location.hostname);
  const EMPTY_DB = {
    config: { Shop_Name: 'Shohag Shop', Currency: '৳', Timezone: 'Asia/Dhaka' },
    categories: [],
    catalog: [],
    details: [],
    counts: []
  };

  // Rich mobile-accessories demo dataset (localhost Demo Mode ONLY)
  const SEED_DB = {
    config: { Shop_Name: 'Shohag Shop', Currency: '৳', Timezone: 'Asia/Dhaka', App_PIN: '1234', Master_PIN: '9999' },
    categories: ['Charger', 'Cable', 'Cover', 'Tempered Glass', 'Earphone & Audio'],
    catalog: [
      { itemId: 'ITM-001', category: 'Charger', itemName: '20W Type-C Fast Adapter (PD)', unit: 'pcs', unitCost: 340, minQty: 5, active: true, sortOrder: 1, note: 'Original box pack' },
      { itemId: 'ITM-002', category: 'Charger', itemName: '18W Micro/USB Charger Set', unit: 'pcs', unitCost: 190, minQty: 6, active: true, sortOrder: 2, note: 'Regular fast charger' },
      { itemId: 'ITM-003', category: 'Charger', itemName: '33W SuperVOOC Adapter', unit: 'pcs', unitCost: 460, minQty: 3, active: true, sortOrder: 3, note: 'Realme/Oppo' },
      { itemId: 'ITM-004', category: 'Cable', itemName: 'Type-C Fast Data Cable (1m)', unit: 'pcs', unitCost: 85, minQty: 10, active: true, sortOrder: 4, note: 'Braided 3A' },
      { itemId: 'ITM-005', category: 'Cable', itemName: 'Micro USB Good Cable', unit: 'pcs', unitCost: 55, minQty: 10, active: true, sortOrder: 5, note: 'Standard fast' },
      { itemId: 'ITM-006', category: 'Cable', itemName: 'iPhone Lightning Cable', unit: 'pcs', unitCost: 130, minQty: 5, active: true, sortOrder: 6, note: 'Foxconn quality' },
      { itemId: 'ITM-007', category: 'Cover', itemName: 'Back Cover (৳80 Rate Bucket)', unit: 'pcs', unitCost: 80, minQty: 15, active: true, sortOrder: 7, note: 'Silicone / Matte mix' },
      { itemId: 'ITM-008', category: 'Cover', itemName: 'Back Cover (৳130 Rate Bucket)', unit: 'pcs', unitCost: 130, minQty: 10, active: true, sortOrder: 8, note: 'Camera protect / MagSafe' },
      { itemId: 'ITM-009', category: 'Cover', itemName: 'Transparent Clear Cover', unit: 'pcs', unitCost: 45, minQty: 15, active: true, sortOrder: 9, note: 'Mixed models' },
      { itemId: 'ITM-010', category: 'Tempered Glass', itemName: '9D Full Glue Glass (৳35 Rate)', unit: 'pcs', unitCost: 35, minQty: 20, active: true, sortOrder: 10, note: 'Mixed Android models' },
      { itemId: 'ITM-011', category: 'Tempered Glass', itemName: 'Matte Gaming Glass (৳55 Rate)', unit: 'pcs', unitCost: 55, minQty: 10, active: true, sortOrder: 11, note: 'Anti-fingerprint' },
      { itemId: 'ITM-012', category: 'Tempered Glass', itemName: 'UV Curved Glass Pack', unit: 'pcs', unitCost: 165, minQty: 4, active: true, sortOrder: 12, note: 'With UV glue & light' },
      { itemId: 'ITM-013', category: 'Earphone & Audio', itemName: 'Wired Earphone 3.5mm (৳110)', unit: 'pcs', unitCost: 110, minQty: 8, active: true, sortOrder: 13, note: 'With mic' },
      { itemId: 'ITM-014', category: 'Earphone & Audio', itemName: 'Bluetooth Neckband (Entry)', unit: 'pcs', unitCost: 420, minQty: 4, active: true, sortOrder: 14, note: '20h backup' },
      { itemId: 'ITM-015', category: 'Earphone & Audio', itemName: 'TWS Earbuds (M10 / Budget)', unit: 'pcs', unitCost: 480, minQty: 3, active: true, sortOrder: 15, note: 'Powerbank case' },
      { itemId: 'ITM-016', category: 'Earphone & Audio', itemName: 'Type-C to 3.5mm Converter', unit: 'pcs', unitCost: 75, minQty: 5, active: true, sortOrder: 16, note: 'DAC chip' }
    ],
    details: [
      // 2026-11-30 Monthly
      { entryId: '2026-11-30_ITM-001', date: '2026-11-30', category: 'Charger', itemId: 'ITM-001', itemName: '20W Type-C Fast Adapter (PD)', unit: 'pcs', qty: 12, unitCost: 340, lineTotal: 4080 },
      { entryId: '2026-11-30_ITM-002', date: '2026-11-30', category: 'Charger', itemId: 'ITM-002', itemName: '18W Micro/USB Charger Set', unit: 'pcs', qty: 14, unitCost: 190, lineTotal: 2660 },
      { entryId: '2026-11-30_ITM-003', date: '2026-11-30', category: 'Charger', itemId: 'ITM-003', itemName: '33W SuperVOOC Adapter', unit: 'pcs', qty: 6, unitCost: 460, lineTotal: 2760 },
      { entryId: '2026-11-30_ITM-004', date: '2026-11-30', category: 'Cable', itemId: 'ITM-004', itemName: 'Type-C Fast Data Cable (1m)', unit: 'pcs', qty: 30, unitCost: 85, lineTotal: 2550 },
      { entryId: '2026-11-30_ITM-005', date: '2026-11-30', category: 'Cable', itemId: 'ITM-005', itemName: 'Micro USB Good Cable', unit: 'pcs', qty: 24, unitCost: 55, lineTotal: 1320 },
      { entryId: '2026-11-30_ITM-006', date: '2026-11-30', category: 'Cable', itemId: 'ITM-006', itemName: 'iPhone Lightning Cable', unit: 'pcs', qty: 10, unitCost: 130, lineTotal: 1300 },
      { entryId: '2026-11-30_ITM-007', date: '2026-11-30', category: 'Cover', itemId: 'ITM-007', itemName: 'Back Cover (৳80 Rate Bucket)', unit: 'pcs', qty: 45, unitCost: 80, lineTotal: 3600 },
      { entryId: '2026-11-30_ITM-008', date: '2026-11-30', category: 'Cover', itemId: 'ITM-008', itemName: 'Back Cover (৳130 Rate Bucket)', unit: 'pcs', qty: 22, unitCost: 130, lineTotal: 2860 },
      { entryId: '2026-11-30_ITM-009', date: '2026-11-30', category: 'Cover', itemId: 'ITM-009', itemName: 'Transparent Clear Cover', unit: 'pcs', qty: 36, unitCost: 45, lineTotal: 1620 },
      { entryId: '2026-11-30_ITM-010', date: '2026-11-30', category: 'Tempered Glass', itemId: 'ITM-010', itemName: '9D Full Glue Glass (৳35 Rate)', unit: 'pcs', qty: 65, unitCost: 35, lineTotal: 2275 },
      { entryId: '2026-11-30_ITM-011', date: '2026-11-30', category: 'Tempered Glass', itemId: 'ITM-011', itemName: 'Matte Gaming Glass (৳55 Rate)', unit: 'pcs', qty: 28, unitCost: 55, lineTotal: 1540 },
      { entryId: '2026-11-30_ITM-012', date: '2026-11-30', category: 'Tempered Glass', itemId: 'ITM-012', itemName: 'UV Curved Glass Pack', unit: 'pcs', qty: 7, unitCost: 165, lineTotal: 1155 },
      { entryId: '2026-11-30_ITM-013', date: '2026-11-30', category: 'Earphone & Audio', itemId: 'ITM-013', itemName: 'Wired Earphone 3.5mm (৳110)', unit: 'pcs', qty: 18, unitCost: 110, lineTotal: 1980 },
      { entryId: '2026-11-30_ITM-014', date: '2026-11-30', category: 'Earphone & Audio', itemId: 'ITM-014', itemName: 'Bluetooth Neckband (Entry)', unit: 'pcs', qty: 8, unitCost: 420, lineTotal: 3360 },
      { entryId: '2026-11-30_ITM-015', date: '2026-11-30', category: 'Earphone & Audio', itemId: 'ITM-015', itemName: 'TWS Earbuds (M10 / Budget)', unit: 'pcs', qty: 6, unitCost: 480, lineTotal: 2880 },
      { entryId: '2026-11-30_ITM-016', date: '2026-11-30', category: 'Earphone & Audio', itemId: 'ITM-016', itemName: 'Type-C to 3.5mm Converter', unit: 'pcs', qty: 10, unitCost: 75, lineTotal: 750 },

      // 2026-12-07 Weekly
      { entryId: '2026-12-07_ITM-001', date: '2026-12-07', category: 'Charger', itemId: 'ITM-001', itemName: '20W Type-C Fast Adapter (PD)', unit: 'pcs', qty: 9, unitCost: 340, lineTotal: 3060 },
      { entryId: '2026-12-07_ITM-002', date: '2026-12-07', category: 'Charger', itemId: 'ITM-002', itemName: '18W Micro/USB Charger Set', unit: 'pcs', qty: 10, unitCost: 190, lineTotal: 1900 },
      { entryId: '2026-12-07_ITM-003', date: '2026-12-07', category: 'Charger', itemId: 'ITM-003', itemName: '33W SuperVOOC Adapter', unit: 'pcs', qty: 5, unitCost: 460, lineTotal: 2300 },
      { entryId: '2026-12-07_ITM-004', date: '2026-12-07', category: 'Cable', itemId: 'ITM-004', itemName: 'Type-C Fast Data Cable (1m)', unit: 'pcs', qty: 24, unitCost: 85, lineTotal: 2040 },
      { entryId: '2026-12-07_ITM-005', date: '2026-12-07', category: 'Cable', itemId: 'ITM-005', itemName: 'Micro USB Good Cable', unit: 'pcs', qty: 19, unitCost: 55, lineTotal: 1045 },
      { entryId: '2026-12-07_ITM-006', date: '2026-12-07', category: 'Cable', itemId: 'ITM-006', itemName: 'iPhone Lightning Cable', unit: 'pcs', qty: 8, unitCost: 130, lineTotal: 1040 },
      { entryId: '2026-12-07_ITM-007', date: '2026-12-07', category: 'Cover', itemId: 'ITM-007', itemName: 'Back Cover (৳80 Rate Bucket)', unit: 'pcs', qty: 38, unitCost: 80, lineTotal: 3040 },
      { entryId: '2026-12-07_ITM-008', date: '2026-12-07', category: 'Cover', itemId: 'ITM-008', itemName: 'Back Cover (৳130 Rate Bucket)', unit: 'pcs', qty: 19, unitCost: 130, lineTotal: 2470 },
      { entryId: '2026-12-07_ITM-009', date: '2026-12-07', category: 'Cover', itemId: 'ITM-009', itemName: 'Transparent Clear Cover', unit: 'pcs', qty: 30, unitCost: 45, lineTotal: 1350 },
      { entryId: '2026-12-07_ITM-010', date: '2026-12-07', category: 'Tempered Glass', itemId: 'ITM-010', itemName: '9D Full Glue Glass (৳35 Rate)', unit: 'pcs', qty: 50, unitCost: 35, lineTotal: 1750 },
      { entryId: '2026-12-07_ITM-011', date: '2026-12-07', category: 'Tempered Glass', itemId: 'ITM-011', itemName: 'Matte Gaming Glass (৳55 Rate)', unit: 'pcs', qty: 21, unitCost: 55, lineTotal: 1155 },
      { entryId: '2026-12-07_ITM-012', date: '2026-12-07', category: 'Tempered Glass', itemId: 'ITM-012', itemName: 'UV Curved Glass Pack', unit: 'pcs', qty: 5, unitCost: 165, lineTotal: 825 },
      { entryId: '2026-12-07_ITM-013', date: '2026-12-07', category: 'Earphone & Audio', itemId: 'ITM-013', itemName: 'Wired Earphone 3.5mm (৳110)', unit: 'pcs', qty: 14, unitCost: 110, lineTotal: 1540 },
      { entryId: '2026-12-07_ITM-014', date: '2026-12-07', category: 'Earphone & Audio', itemId: 'ITM-014', itemName: 'Bluetooth Neckband (Entry)', unit: 'pcs', qty: 6, unitCost: 420, lineTotal: 2520 },
      { entryId: '2026-12-07_ITM-015', date: '2026-12-07', category: 'Earphone & Audio', itemId: 'ITM-015', itemName: 'TWS Earbuds (M10 / Budget)', unit: 'pcs', qty: 5, unitCost: 480, lineTotal: 2400 },
      { entryId: '2026-12-07_ITM-016', date: '2026-12-07', category: 'Earphone & Audio', itemId: 'ITM-016', itemName: 'Type-C to 3.5mm Converter', unit: 'pcs', qty: 8, unitCost: 75, lineTotal: 600 },

      // 2026-12-14 Weekly (includes restock + 3 low-stock items)
      { entryId: '2026-12-14_ITM-001', date: '2026-12-14', category: 'Charger', itemId: 'ITM-001', itemName: '20W Type-C Fast Adapter (PD)', unit: 'pcs', qty: 15, unitCost: 340, lineTotal: 5100 },
      { entryId: '2026-12-14_ITM-002', date: '2026-12-14', category: 'Charger', itemId: 'ITM-002', itemName: '18W Micro/USB Charger Set', unit: 'pcs', qty: 4, unitCost: 190, lineTotal: 760 },
      { entryId: '2026-12-14_ITM-003', date: '2026-12-14', category: 'Charger', itemId: 'ITM-003', itemName: '33W SuperVOOC Adapter', unit: 'pcs', qty: 8, unitCost: 460, lineTotal: 3680 },
      { entryId: '2026-12-14_ITM-004', date: '2026-12-14', category: 'Cable', itemId: 'ITM-004', itemName: 'Type-C Fast Data Cable (1m)', unit: 'pcs', qty: 35, unitCost: 85, lineTotal: 2975 },
      { entryId: '2026-12-14_ITM-005', date: '2026-12-14', category: 'Cable', itemId: 'ITM-005', itemName: 'Micro USB Good Cable', unit: 'pcs', qty: 16, unitCost: 55, lineTotal: 880 },
      { entryId: '2026-12-14_ITM-006', date: '2026-12-14', category: 'Cable', itemId: 'ITM-006', itemName: 'iPhone Lightning Cable', unit: 'pcs', qty: 3, unitCost: 130, lineTotal: 390 },
      { entryId: '2026-12-14_ITM-007', date: '2026-12-14', category: 'Cover', itemId: 'ITM-007', itemName: 'Back Cover (৳80 Rate Bucket)', unit: 'pcs', qty: 50, unitCost: 80, lineTotal: 4000 },
      { entryId: '2026-12-14_ITM-008', date: '2026-12-14', category: 'Cover', itemId: 'ITM-008', itemName: 'Back Cover (৳130 Rate Bucket)', unit: 'pcs', qty: 24, unitCost: 130, lineTotal: 3120 },
      { entryId: '2026-12-14_ITM-009', date: '2026-12-14', category: 'Cover', itemId: 'ITM-009', itemName: 'Transparent Clear Cover', unit: 'pcs', qty: 28, unitCost: 45, lineTotal: 1260 },
      { entryId: '2026-12-14_ITM-010', date: '2026-12-14', category: 'Tempered Glass', itemId: 'ITM-010', itemName: '9D Full Glue Glass (৳35 Rate)', unit: 'pcs', qty: 75, unitCost: 35, lineTotal: 2625 },
      { entryId: '2026-12-14_ITM-011', date: '2026-12-14', category: 'Tempered Glass', itemId: 'ITM-011', itemName: 'Matte Gaming Glass (৳55 Rate)', unit: 'pcs', qty: 18, unitCost: 55, lineTotal: 990 },
      { entryId: '2026-12-14_ITM-012', date: '2026-12-14', category: 'Tempered Glass', itemId: 'ITM-012', itemName: 'UV Curved Glass Pack', unit: 'pcs', qty: 3, unitCost: 165, lineTotal: 495 },
      { entryId: '2026-12-14_ITM-013', date: '2026-12-14', category: 'Earphone & Audio', itemId: 'ITM-013', itemName: 'Wired Earphone 3.5mm (৳110)', unit: 'pcs', qty: 12, unitCost: 110, lineTotal: 1320 },
      { entryId: '2026-12-14_ITM-014', date: '2026-12-14', category: 'Earphone & Audio', itemId: 'ITM-014', itemName: 'Bluetooth Neckband (Entry)', unit: 'pcs', qty: 9, unitCost: 420, lineTotal: 3780 },
      { entryId: '2026-12-14_ITM-015', date: '2026-12-14', category: 'Earphone & Audio', itemId: 'ITM-015', itemName: 'TWS Earbuds (M10 / Budget)', unit: 'pcs', qty: 7, unitCost: 480, lineTotal: 3360 },
      { entryId: '2026-12-14_ITM-016', date: '2026-12-14', category: 'Earphone & Audio', itemId: 'ITM-016', itemName: 'Type-C to 3.5mm Converter', unit: 'pcs', qty: 6, unitCost: 75, lineTotal: 450 }
    ],
    counts: [
      { date: '2026-12-14', periodType: 'Weekly', itemsCounted: 16, totalUnits: 313, totalInvested: 35185, changeAmount: 6150, lowStockCount: 3, notes: 'নতুন চার্জার ও গ্লাস স্টক উঠেছে (Sample)', updatedAt: '2026-12-14 21:15:00' },
      { date: '2026-12-07', periodType: 'Weekly', itemsCounted: 16, totalUnits: 271, totalInvested: 29035, changeAmount: -7655, lowStockCount: 0, notes: 'সাপ্তাহিক স্টক গণনা (Sample)', updatedAt: '2026-12-07 21:00:00' },
      { date: '2026-11-30', periodType: 'Monthly', itemsCounted: 16, totalUnits: 341, totalInvested: 36690, changeAmount: 0, lowStockCount: 0, notes: 'নভেম্বর মাসিক ক্লোজিং স্টক (Sample)', updatedAt: '2026-11-30 22:00:00' }
    ]
  };

  createApp({
    setup() {
      const isOnline = useOnline();
      const { copy } = useClipboard();

      // Connection & Auth state (ssi_* prefix keeps storage isolated from shohag-shop-journal)
      const apiUrl = useStorage('ssi_api_url_v2', DEFAULT_API_URL);
      const pinExpiresOn = useStorage('ssi_pin_expires_on', '');
      const pinTier = useStorage('ssi_pin_tier', '');
      const verifiedPin = useStorage('ssi_verified_pin', '');
      const isGasHosted = Boolean(window.google && window.google.script && window.google.script.run);
      const allowLocalDemo = IS_LOCALHOST;
      const localDb = allowLocalDemo ? useStorage('ssi_local_db_v1', clone(SEED_DB)) : ref(null);
      if (!allowLocalDemo) {
        try { localStorage.removeItem('ssi_local_db_v1'); } catch {}
        if (!apiUrl.value && DEFAULT_API_URL) apiUrl.value = DEFAULT_API_URL;
      }

      const effectiveApiUrl = computed(() => isGasHosted ? '' : (apiUrl.value || (allowLocalDemo ? '' : DEFAULT_API_URL)));
      const db = reactive(allowLocalDemo && !effectiveApiUrl.value ? clone(localDb.value) : clone(EMPTY_DB));

      // Local input sync draft cache (persisted across refresh per date, highlighted amber)
      const countDrafts = useStorage('ssi_count_draft_v1', {});

      const saving = ref(false);
      const loadingLive = ref(false);
      const syncing = ref(false);
      const activeTab = ref('count');
      const selectedDate = ref(dayjs().format('YYYY-MM-DD'));
      const pinInput = ref('');
      const pinError = ref('');
      const pinChecking = ref(false);
      const showPin = ref(false);
      const newPin = ref('');
      const isUnlocked = computed(() => Boolean(verifiedPin.value) && Boolean(pinExpiresOn.value) && dayjs().format('YYYY-MM-DD') <= pinExpiresOn.value);

      // PWA install
      const deferredInstallPrompt = ref(null);
      const installPromptSeen = useStorage('ssi_install_prompt_seen_v1', false);
      const installDialog = ref(null);
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
      const isStandalone = ref(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
      const canInstallPwa = computed(() => Boolean(deferredInstallPrompt.value) && !isStandalone.value);
      let installPopupTimer = null;

      // Theme state (System / Light / Dark synced with color-scheme meta & cross-tab storage)
      const darkMql = window.matchMedia('(prefers-color-scheme: dark)');
      const systemTheme = ref(darkMql.matches ? 'dark' : 'light');
      const readStoredTheme = () => {
        try {
          const v = localStorage.getItem('color-scheme');
          return (v === 'light' || v === 'dark') ? v : 'system';
        } catch {
          return 'system';
        }
      };
      const themePref = ref(readStoredTheme());
      const resolvedTheme = computed(() => themePref.value === 'system' ? systemTheme.value : themePref.value);

      function applyTheme() {
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.content = themePref.value === 'system' ? 'light dark' : themePref.value;
        document.documentElement.dataset.bsTheme = resolvedTheme.value;
      }

      function setTheme(mode) {
        themePref.value = mode;
        try {
          if (mode === 'system') localStorage.removeItem('color-scheme');
          else localStorage.setItem('color-scheme', mode);
        } catch {}
        applyTheme();
      }

      function toggleTheme() {
        const target = resolvedTheme.value === 'dark' ? 'light' : 'dark';
        setTheme(target === systemTheme.value ? 'system' : target);
      }

      // Mobile Cards / Table toggle preference
      const mobileTableView = useStorage('ssi_mobile_table_view', 'cards');
      const toggleMobileTableView = () => {
        mobileTableView.value = mobileTableView.value === 'cards' ? 'table' : 'cards';
      };

      // Dialog & Toast refs
      const quickAddDialog = ref(null);
      const connectDialog = ref(null);
      const confirmDialog = ref(null);
      const toastEl = ref(null);
      const toastState = reactive({ open: false, title: '', type: 'success' });
      const confirmState = reactive({ title: '', message: '', confirmText: 'OK', cancelText: '', danger: false });
      let toastTimer = null;

      const toastIcon = computed(() => {
        if (toastState.type === 'warning') return 'fa-triangle-exclamation text-warning';
        if (toastState.type === 'error') return 'fa-circle-xmark text-danger';
        if (toastState.type === 'info') return 'fa-circle-info text-primary';
        return 'fa-circle-check text-success';
      });

      function showToast(title, type = 'success') {
        toastState.title = title;
        toastState.type = type;
        toastState.open = true;
        clearTimeout(toastTimer);
        const el = toastEl.value;
        if (el && typeof el.showPopover === 'function') {
          try { if (!el.matches(':popover-open')) el.showPopover(); } catch {}
        }
        toastTimer = setTimeout(() => {
          toastState.open = false;
          if (el && typeof el.hidePopover === 'function') {
            try { if (el.matches(':popover-open')) el.hidePopover(); } catch {}
          }
        }, 2400);
      }

      function showDialog({ title, message, confirmText = 'ঠিক আছে', cancelText = '', danger = false }) {
        const dlg = confirmDialog.value;
        if (!dlg) return Promise.resolve(false);
        confirmState.title = title;
        confirmState.message = message;
        confirmState.confirmText = confirmText;
        confirmState.cancelText = cancelText;
        confirmState.danger = danger;
        return new Promise((resolve) => {
          const onClose = () => {
            const val = dlg.returnValue;
            dlg.returnValue = '';
            resolve(val === 'confirm');
          };
          dlg.addEventListener('close', onClose, { once: true });
          dlg.showModal();
        });
      }

      function setupLightDismissFallback(dlg) {
        if (!dlg || ('closedBy' in HTMLDialogElement.prototype)) return;
        dlg.addEventListener('click', (event) => {
          if (event.target !== dlg) return;
          const rect = dlg.getBoundingClientRect();
          const inside = (
            rect.top <= event.clientY &&
            event.clientY <= rect.top + rect.height &&
            rect.left <= event.clientX &&
            event.clientX <= rect.left + rect.width
          );
          if (!inside) dlg.close();
        });
      }

      // Tabs
      const tabs = [
        { id: 'count', label: 'স্টক গণনা', icon: 'fa-solid fa-clipboard-check' },
        { id: 'report', label: 'রিপোর্ট', icon: 'fa-solid fa-chart-column' },
        { id: 'catalog', label: 'ক্যাটালগ ও সেটিংস', icon: 'fa-solid fa-sliders' }
      ];

      function onTabKeydown(event, currentId) {
        const idx = tabs.findIndex((t) => t.id === currentId);
        if (idx === -1) return;
        let nextIdx = idx;
        if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIdx = 0;
        else if (event.key === 'End') nextIdx = tabs.length - 1;
        else return;
        event.preventDefault();
        activeTab.value = tabs[nextIdx].id;
        nextTick(() => document.getElementById('tab-' + tabs[nextIdx].id)?.focus());
      }

      // Count Form & Baseline State
      const unitOptions = ['pcs', 'box', 'pack', 'dozen', 'set'];
      const formQty = reactive({});
      const formCost = reactive({});
      const formPeriodType = ref('Weekly');
      const formNotes = ref('');
      const updateCatalogCosts = ref(true);

      // Baseline saved state from Google Sheet (or localDb) for selectedDate
      const savedBaseline = reactive({
        periodType: 'Weekly',
        notes: '',
        qtys: {},
        costs: {}
      });

      const countSearch = ref('');
      const countCategoryFilter = ref('ALL');
      const countViewFilter = ref('all');

      // Report State
      const historyPeriodFilter = ref('ALL');
      const reportBreakdownDate = ref('');

      // Catalog & Settings State
      const catalogSearch = ref('');
      const catalogCatFilter = ref('ALL');
      const catalogActiveOnly = ref(true);
      const deletedCatalogIds = ref([]);
      const newCategoryName = ref('');
      const newItemUseCustomCat = ref(false);
      const newItem = reactive({
        category: '',
        customCategory: '',
        itemName: '',
        unit: 'pcs',
        unitCost: 0,
        minQty: 0,
        note: ''
      });

      // Quick Add Item Modal State
      const qaUseCustomCat = ref(false);
      const qaForm = reactive({
        category: '',
        customCategory: '',
        itemName: '',
        unit: 'pcs',
        unitCost: 0,
        minQty: 0,
        initialQty: 0,
        note: ''
      });

      // Sync Modal draft
      const draftApiUrl = ref(apiUrl.value);

      // Computed Helpers
      const shopName = computed(() => db.config?.Shop_Name || 'Shohag Shop');
      const currency = computed(() => db.config?.Currency || '৳');
      const modeLabel = computed(() => {
        if (isGasHosted) return 'Apps Script';
        if (effectiveApiUrl.value) return 'Google Sheet';
        return allowLocalDemo ? 'Local Demo' : 'Not Connected';
      });
      const isTodayDate = computed(() => selectedDate.value >= dayjs().format('YYYY-MM-DD'));

      const numVal = (v) => {
        const n = Number(v);
        return Number.isFinite(n) && n > 0 ? n : 0;
      };

      const activeCatalog = computed(() => (db.catalog || [])
        .filter((it) => it.active)
        .sort((a, b) => a.sortOrder - b.sortOrder));

      const allCategories = computed(() => {
        const seen = new Set();
        const out = [];
        for (const c of (db.categories || [])) {
          const name = String(c || '').trim();
          if (name && !seen.has(name)) {
            seen.add(name);
            out.push(name);
          }
        }
        for (const it of (db.catalog || [])) {
          const name = String(it.category || '').trim();
          if (name && !seen.has(name)) {
            seen.add(name);
            out.push(name);
          }
        }
        return out;
      });

      const activeCategories = computed(() => {
        const activeSet = new Set(activeCatalog.value.map((it) => it.category));
        return allCategories.value.filter((c) => activeSet.has(c));
      });

      // Local Draft Cache Helpers
      function currentDraft() {
        const all = countDrafts.value || {};
        return all[selectedDate.value] || null;
      }

      function ensureDraftForDate(date) {
        const all = clone(countDrafts.value || {});
        if (!all[date]) {
          all[date] = { qtys: {}, costs: {}, updatedAt: new Date().toISOString() };
        }
        if (!all[date].qtys) all[date].qtys = {};
        if (!all[date].costs) all[date].costs = {};
        return all;
      }

      function pruneAndSaveDraft(all, date) {
        const d = all[date];
        if (d) {
          const hasQtys = d.qtys && Object.keys(d.qtys).length > 0;
          const hasCosts = d.costs && Object.keys(d.costs).length > 0;
          const hasPeriod = d.periodType !== undefined;
          const hasNotes = d.notes !== undefined;
          if (!hasQtys && !hasCosts && !hasPeriod && !hasNotes) {
            delete all[date];
          } else {
            d.updatedAt = new Date().toISOString();
          }
        }
        countDrafts.value = all;
      }

      function clearDraftForDate(date) {
        const all = clone(countDrafts.value || {});
        if (all[date]) {
          delete all[date];
          countDrafts.value = all;
        }
      }

      function isQtyCached(itemId) {
        const d = currentDraft();
        return Boolean(d && d.qtys && Object.prototype.hasOwnProperty.call(d.qtys, itemId));
      }

      function isCostCached(itemId) {
        const d = currentDraft();
        return Boolean(d && d.costs && Object.prototype.hasOwnProperty.call(d.costs, itemId));
      }

      const isPeriodCached = computed(() => {
        const d = currentDraft();
        return Boolean(d && d.periodType !== undefined);
      });

      const isNotesCached = computed(() => {
        const d = currentDraft();
        return Boolean(d && d.notes !== undefined);
      });

      const cachedItemEditCount = computed(() => {
        const d = currentDraft();
        if (!d) return 0;
        const ids = new Set([
          ...Object.keys(d.qtys || {}),
          ...Object.keys(d.costs || {})
        ]);
        return ids.size;
      });

      const cachedEditCount = computed(() => {
        const d = currentDraft();
        if (!d) return 0;
        let count = Object.keys(d.qtys || {}).length + Object.keys(d.costs || {}).length;
        if (d.periodType !== undefined) count += 1;
        if (d.notes !== undefined) count += 1;
        return count;
      });

      function onQtyInput(itemId, raw) {
        const val = raw === '' ? 0 : Math.max(0, Number(raw));
        const clean = Number.isFinite(val) ? val : 0;
        formQty[itemId] = raw === '' ? '' : clean;

        const date = selectedDate.value;
        const all = ensureDraftForDate(date);
        if (clean === numVal(savedBaseline.qtys[itemId])) {
          delete all[date].qtys[itemId];
        } else {
          all[date].qtys[itemId] = clean;
        }
        pruneAndSaveDraft(all, date);
      }

      function onCostInput(itemId, raw) {
        const val = raw === '' ? 0 : Math.max(0, Number(raw));
        const clean = Number.isFinite(val) ? val : 0;
        formCost[itemId] = raw === '' ? '' : clean;

        const date = selectedDate.value;
        const all = ensureDraftForDate(date);
        if (clean === numVal(savedBaseline.costs[itemId])) {
          delete all[date].costs[itemId];
        } else {
          all[date].costs[itemId] = clean;
        }
        pruneAndSaveDraft(all, date);
      }

      function stepQty(itemId, delta) {
        const next = Math.max(0, numVal(formQty[itemId]) + delta);
        onQtyInput(itemId, String(next));
      }

      // Sync period & notes edits to local draft
      let loadingForm = false;
      watch(formPeriodType, (val) => {
        if (loadingForm) return;
        const date = selectedDate.value;
        const all = ensureDraftForDate(date);
        if (val === savedBaseline.periodType) {
          delete all[date].periodType;
        } else {
          all[date].periodType = val;
        }
        pruneAndSaveDraft(all, date);
      });

      watch(formNotes, (val) => {
        if (loadingForm) return;
        const date = selectedDate.value;
        const all = ensureDraftForDate(date);
        if ((val || '') === (savedBaseline.notes || '')) {
          delete all[date].notes;
        } else {
          all[date].notes = val || '';
        }
        pruneAndSaveDraft(all, date);
      });

      // Live Calculations
      function lineTotal(itemId) {
        return Math.round(numVal(formQty[itemId]) * numVal(formCost[itemId]) * 100) / 100;
      }

      const liveItemsCounted = computed(() => activeCatalog.value.filter((it) => numVal(formQty[it.itemId]) > 0).length);
      const liveTotalUnits = computed(() => activeCatalog.value.reduce((s, it) => s + numVal(formQty[it.itemId]), 0));
      const liveTotalInvested = computed(() => activeCatalog.value.reduce((s, it) => s + lineTotal(it.itemId), 0));
      const liveLowStockCount = computed(() => activeCatalog.value.filter((it) => it.minQty > 0 && numVal(formQty[it.itemId]) <= it.minQty).length);

      const isSavedDay = computed(() => (db.counts || []).some((c) => c.date === selectedDate.value));

      const latestPriorCount = computed(() => {
        const sorted = [...(db.counts || [])].sort((a, b) => b.date.localeCompare(a.date));
        return sorted.find((c) => c.date < selectedDate.value) || null;
      });

      const latestPriorCountDate = computed(() => {
        if (latestPriorCount.value) return latestPriorCount.value.date;
        const sorted = [...(db.counts || [])].sort((a, b) => b.date.localeCompare(a.date));
        const other = sorted.find((c) => c.date !== selectedDate.value);
        return other ? other.date : '';
      });

      const liveChangeAmount = computed(() => {
        if (!latestPriorCount.value) return 0;
        return liveTotalInvested.value - Number(latestPriorCount.value.totalInvested || 0);
      });

      // Filtered & Grouped Count Items
      const groupedCountItems = computed(() => {
        const q = countSearch.value.toLowerCase();
        const cat = countCategoryFilter.value;
        const view = countViewFilter.value;

        const filtered = activeCatalog.value.filter((it) => {
          if (cat !== 'ALL' && it.category !== cat) return false;
          if (q && !it.itemName.toLowerCase().includes(q) && !(it.note || '').toLowerCase().includes(q)) return false;
          if (view === 'stocked' && numVal(formQty[it.itemId]) <= 0) return false;
          if (view === 'low' && !(it.minQty > 0 && numVal(formQty[it.itemId]) <= it.minQty)) return false;
          if (view === 'cached' && !isQtyCached(it.itemId) && !isCostCached(it.itemId)) return false;
          return true;
        });

        const groupsMap = new Map();
        for (const it of filtered) {
          if (!groupsMap.has(it.category)) {
            groupsMap.set(it.category, { category: it.category, items: [], subtotal: 0 });
          }
          const g = groupsMap.get(it.category);
          g.items.push(it);
          g.subtotal += lineTotal(it.itemId);
        }
        return Array.from(groupsMap.values());
      });

      // Formatting (always strict DD/MM/YYYY without timezone drift)
      const fmtDate = (d) => {
        if (!d) return '—';
        const s = String(d).trim();
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
        const ymd = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (ymd) return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;
        const parsed = dayjs(s);
        return parsed.isValid() ? parsed.format('DD/MM/YYYY') : s;
      };
      const openDatePicker = (e) => { e?.target?.showPicker?.(); };
      const fmtMoney = (n) => currency.value + Math.round(Number(n) || 0).toLocaleString('en-IN');
      const fmtSigned = (n) => {
        const v = Math.round(Number(n) || 0);
        return (v > 0 ? '+' : v < 0 ? '-' : '') + currency.value + Math.abs(v).toLocaleString('en-IN');
      };

      function periodBadgeClass(period) {
        if (period === 'Monthly') return 'text-bg-primary';
        if (period === 'Special') return 'text-bg-warning';
        return 'badge-subtle border';
      }

      // Report Computeds
      const sortedCountsDesc = computed(() => [...(db.counts || [])].sort((a, b) => b.date.localeCompare(a.date)));

      const filteredCounts = computed(() => {
        if (historyPeriodFilter.value === 'ALL') return sortedCountsDesc.value;
        return sortedCountsDesc.value.filter((c) => c.periodType === historyPeriodFilter.value);
      });

      const summaryKpis = computed(() => {
        const latest = sortedCountsDesc.value[0];
        if (!latest) {
          return [
            { label: 'সর্বশেষ স্টক ইনভেস্ট', val: fmtMoney(0), cls: '', sub: 'কোনো গণনা নেই' },
            { label: 'আগের তুলনায় পরিবর্তন', val: fmtSigned(0), cls: '', sub: '' },
            { label: 'আইটেম / ইউনিট', val: '0 / 0', cls: '', sub: '' },
            { label: 'লো-স্টক আইটেম', val: '0', cls: '', sub: '' }
          ];
        }
        const prev = sortedCountsDesc.value[1];
        let pctStr = '';
        if (prev && prev.totalInvested > 0) {
          const pct = ((latest.changeAmount / prev.totalInvested) * 100).toFixed(1);
          pctStr = (latest.changeAmount >= 0 ? '+' : '') + pct + '% vs ' + fmtDate(prev.date);
        }
        return [
          { label: 'সর্বশেষ স্টক ইনভেস্ট', val: fmtMoney(latest.totalInvested), cls: 'text-primary', sub: fmtDate(latest.date) + ' · ' + latest.periodType },
          { label: 'আগের তুলনায় পরিবর্তন', val: fmtSigned(latest.changeAmount), cls: latest.changeAmount >= 0 ? 'text-profit' : 'text-loss', sub: pctStr },
          { label: 'স্টকে আইটেম / ইউনিট', val: `${latest.itemsCounted} / ${latest.totalUnits}`, cls: '', sub: 'সক্রিয় ক্যাটালগ: ' + activeCatalog.value.length },
          { label: 'লো-স্টক আইটেম', val: String(latestLowStockItems.value.length), cls: latestLowStockItems.value.length > 0 ? 'text-loss' : 'text-profit', sub: latestLowStockItems.value.length > 0 ? 'রিস্টক প্রয়োজন' : 'সব ঠিক আছে' }
        ];
      });

      const categoryBreakdown = computed(() => {
        const targetDate = reportBreakdownDate.value || sortedCountsDesc.value[0]?.date || '';
        if (!targetDate) return [];
        const rows = (db.details || []).filter((d) => d.date === targetDate && Number(d.qty) > 0);
        if (rows.length === 0) return [];
        const map = new Map();
        let grand = 0;
        for (const r of rows) {
          const cat = r.category || 'General';
          if (!map.has(cat)) map.set(cat, { category: cat, items: 0, units: 0, invested: 0 });
          const entry = map.get(cat);
          entry.items += 1;
          entry.units += Number(r.qty) || 0;
          const line = Number(r.lineTotal) || (Number(r.qty) * Number(r.unitCost)) || 0;
          entry.invested += line;
          grand += line;
        }
        return Array.from(map.values())
          .map((x) => ({
            ...x,
            pct: grand > 0 ? Math.round((x.invested / grand) * 100) : 0
          }))
          .sort((a, b) => b.invested - a.invested);
      });

      const latestLowStockItems = computed(() => {
        const latestDate = sortedCountsDesc.value[0]?.date;
        if (!latestDate) return [];
        const qtyByItem = {};
        for (const d of (db.details || [])) {
          if (d.date === latestDate) qtyByItem[d.itemId] = Number(d.qty) || 0;
        }
        return activeCatalog.value
          .filter((it) => it.minQty > 0 && (qtyByItem[it.itemId] ?? 0) <= it.minQty)
          .map((it) => ({
            itemId: it.itemId,
            itemName: it.itemName,
            category: it.category,
            unit: it.unit,
            minQty: it.minQty,
            qty: qtyByItem[it.itemId] ?? 0
          }));
      });

      // Catalog Filter
      const filteredCatalog = computed(() => {
        const q = catalogSearch.value.toLowerCase();
        return (db.catalog || []).filter((it) => {
          if (catalogActiveOnly.value && !it.active) return false;
          if (catalogCatFilter.value !== 'ALL' && it.category !== catalogCatFilter.value) return false;
          if (q && !it.itemName.toLowerCase().includes(q) && !(it.note || '').toLowerCase().includes(q)) return false;
          return true;
        });
      });

      const countItemsInCat = (cat) => (db.catalog || []).filter((it) => it.category === cat).length;

      // Form Load & Merge Local Draft
      function loadDateIntoForm(date) {
        loadingForm = true;
        const countRow = (db.counts || []).find((c) => c.date === date);
        const dayDetails = (db.details || []).filter((d) => d.date === date);
        const detMap = new Map(dayDetails.map((d) => [d.itemId, d]));

        savedBaseline.periodType = countRow?.periodType || 'Weekly';
        savedBaseline.notes = countRow?.notes || '';
        savedBaseline.qtys = {};
        savedBaseline.costs = {};

        for (const k of Object.keys(formQty)) delete formQty[k];
        for (const k of Object.keys(formCost)) delete formCost[k];

        for (const it of (db.catalog || [])) {
          const det = detMap.get(it.itemId);
          const baseQty = det ? numVal(det.qty) : 0;
          const baseCost = det ? numVal(det.unitCost) : numVal(it.unitCost);
          savedBaseline.qtys[it.itemId] = baseQty;
          savedBaseline.costs[it.itemId] = baseCost;
          formQty[it.itemId] = baseQty;
          formCost[it.itemId] = baseCost;
        }

        formPeriodType.value = savedBaseline.periodType;
        formNotes.value = savedBaseline.notes;

        // Overlay any unsaved local cached draft for this date
        const draft = (countDrafts.value || {})[date];
        if (draft) {
          if (draft.periodType !== undefined) formPeriodType.value = draft.periodType;
          if (draft.notes !== undefined) formNotes.value = draft.notes;
          if (draft.qtys) {
            for (const [id, q] of Object.entries(draft.qtys)) {
              if (Object.prototype.hasOwnProperty.call(formQty, id)) {
                formQty[id] = q;
              }
            }
          }
          if (draft.costs) {
            for (const [id, c] of Object.entries(draft.costs)) {
              if (Object.prototype.hasOwnProperty.call(formCost, id)) {
                formCost[id] = c;
              }
            }
          }
        }
        nextTick(() => { loadingForm = false; });
      }

      watch(selectedDate, (d) => loadDateIntoForm(d));
      watch(sortedCountsDesc, (rows) => {
        if (rows.length > 0 && (!reportBreakdownDate.value || !rows.some((r) => r.date === reportBreakdownDate.value))) {
          reportBreakdownDate.value = rows[0].date;
        }
      }, { immediate: true });

      // API / Transport Layer (strictly POST, cache: 'no-store', AbortSignal.timeout(15000))
      const GAS_WRAPPERS = {
        bootstrap: 'apiBootstrap',
        verifyPin: 'apiVerifyPin',
        saveCount: 'apiSaveCount',
        deleteCount: 'apiDeleteCount',
        quickAddItem: 'apiQuickAddItem',
        saveCatalog: 'apiSaveCatalog'
      };

      async function callBackend(action, payload = {}, pinOverride = null) {
        const pin = pinOverride !== null ? pinOverride : (verifiedPin.value || pinInput.value);
        if (isGasHosted) {
          return new Promise((resolve, reject) => {
            const fn = GAS_WRAPPERS[action];
            const arg = action === 'bootstrap' || action === 'verifyPin' ? pin : { ...payload, pin };
            window.google.script.run
              .withSuccessHandler((res) => (res && res.ok ? resolve(res.data || res) : reject(new Error(res?.error || 'Apps Script error'))))
              .withFailureHandler((err) => reject(new Error(err?.message || 'Apps Script error')))[fn](arg);
          });
        }
        const url = effectiveApiUrl.value;
        if (!url) throw new Error('Apps Script URL সেট করা নেই।');
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action, pin, payload }),
          cache: 'no-store',
          signal: AbortSignal.timeout(15000)
        });
        const text = await res.text();
        let json;
        try {
          json = JSON.parse(text);
        } catch {
          throw new Error('Google Sheet থেকে সঠিক উত্তর পাওয়া যায়নি। Apps Script Deploy চেক করুন।');
        }
        if (!json.ok) throw new Error(json.error || 'Request failed');
        return json.data !== undefined ? json.data : json;
      }

      function applyServerData(data) {
        if (!data) return;
        db.config = data.config || db.config;
        db.categories = data.categories || [];
        db.catalog = data.catalog || [];
        db.details = data.details || [];
        db.counts = data.counts || [];
        deletedCatalogIds.value = [];
        loadDateIntoForm(selectedDate.value);
      }

      function persistLocalDb() {
        if (allowLocalDemo && !effectiveApiUrl.value) {
          localDb.value = clone(db);
        }
      }

      // Auth
      function setPinSession(pin, authMeta) {
        const days = Math.max(1, Number(authMeta?.unlockDays || 1));
        verifiedPin.value = pin;
        pinTier.value = authMeta?.pinType || (days >= 30 ? 'master' : 'daily');
        pinExpiresOn.value = dayjs().add(days - 1, 'day').format('YYYY-MM-DD');
      }

      async function unlockWithPin() {
        pinError.value = '';
        const entered = pinInput.value.trim();
        if (!entered) {
          pinError.value = 'পিন লিখুন';
          return;
        }
        if (isGasHosted || effectiveApiUrl.value) {
          pinChecking.value = true;
          try {
            const res = await fetchOrGasVerify(entered);
            setPinSession(entered, res.auth);
            applyServerData(res.data);
            pinInput.value = '';
            showToast('স্বাগতম! লাইভ স্টক ডাটা লোড হয়েছে।', 'success');
          } catch (err) {
            pinError.value = err.message || 'ভুল পিন বা নেটওয়ার্ক সমস্যা';
          } finally {
            pinChecking.value = false;
          }
          return;
        }

        if (!allowLocalDemo) {
          pinError.value = 'প্রথমে Google Sheet Sync থেকে Apps Script URL সেট করুন।';
          return;
        }

        // Localhost Demo Mode check
        const appPin = String(db.config?.App_PIN || '1234').trim();
        const masterPin = String(db.config?.Master_PIN || '9999').trim();
        if (entered === masterPin) {
          setPinSession(entered, { pinType: 'master', unlockDays: 30 });
        } else if (entered === appPin) {
          setPinSession(entered, { pinType: 'daily', unlockDays: 1 });
        } else {
          pinError.value = 'ভুল পিন! (Local Demo PIN: 1234)';
          return;
        }
        pinInput.value = '';
        loadDateIntoForm(selectedDate.value);
        showToast('Local Demo আনলক হয়েছে', 'success');
      }

      async function fetchOrGasVerify(pin) {
        if (isGasHosted) {
          return new Promise((resolve, reject) => {
            window.google.script.run
              .withSuccessHandler((res) => (res && res.ok ? resolve(res) : reject(new Error(res?.error || 'Invalid PIN'))))
              .withFailureHandler((err) => reject(new Error(err?.message || 'Apps Script error')))
              .apiBootstrap(pin);
          });
        }
        const res = await fetch(effectiveApiUrl.value, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'bootstrap', pin, payload: {} }),
          cache: 'no-store',
          signal: AbortSignal.timeout(15000)
        });
        const json = JSON.parse(await res.text());
        if (!json.ok) throw new Error(json.error || 'Invalid PIN');
        return json;
      }

      function lockNow() {
        verifiedPin.value = '';
        pinExpiresOn.value = '';
        pinTier.value = '';
        pinInput.value = '';
        showToast('অ্যাপ লক করা হয়েছে', 'info');
      }

      async function refreshLive() {
        if (!isGasHosted && !effectiveApiUrl.value) {
          showToast(allowLocalDemo ? 'Local Demo মোডে চলছে' : 'Apps Script URL যুক্ত করুন', 'info');
          return;
        }
        syncing.value = true;
        try {
          const data = await callBackend('bootstrap');
          applyServerData(data);
          showToast('লাইভ ডাটা সিঙ্ক হয়েছে', 'success');
        } catch (err) {
          showToast(err.message || 'সিঙ্ক ব্যর্থ হয়েছে', 'error');
        } finally {
          syncing.value = false;
        }
      }

      // Count Actions
      function shiftDate(delta) {
        const next = dayjs(selectedDate.value).add(delta, 'day').format('YYYY-MM-DD');
        const today = dayjs().format('YYYY-MM-DD');
        selectedDate.value = next > today ? today : next;
      }

      function openDate(date) {
        selectedDate.value = date;
        activeTab.value = 'count';
      }

      function copyPreviousCount() {
        const prevDate = latestPriorCountDate.value;
        if (!prevDate) {
          showToast('আগের কোনো সংরক্ষিত গণনা নেই', 'warning');
          return;
        }
        const prevDetails = (db.details || []).filter((d) => d.date === prevDate);
        const detMap = new Map(prevDetails.map((d) => [d.itemId, d]));
        const date = selectedDate.value;
        const all = ensureDraftForDate(date);

        let copiedCount = 0;
        for (const it of activeCatalog.value) {
          const prev = detMap.get(it.itemId);
          const nextQty = prev ? numVal(prev.qty) : 0;
          const nextCost = prev ? numVal(prev.unitCost) : numVal(it.unitCost);
          formQty[it.itemId] = nextQty;
          formCost[it.itemId] = nextCost;
          if (nextQty !== numVal(savedBaseline.qtys[it.itemId])) {
            all[date].qtys[it.itemId] = nextQty;
          } else {
            delete all[date].qtys[itemIdSafe(it.itemId)];
          }
          if (nextCost !== numVal(savedBaseline.costs[it.itemId])) {
            all[date].costs[it.itemId] = nextCost;
          } else {
            delete all[date].costs[itemIdSafe(it.itemId)];
          }
          if (nextQty > 0) copiedCount += 1;
        }
        pruneAndSaveDraft(all, date);
        showToast(`${fmtDate(prevDate)}-এর ${copiedCount} টি আইটেম কপি হয়েছে (সেভ বাকি)`, 'info');
      }

      function itemIdSafe(id) { return String(id); }

      async function clearAllInputs() {
        const ok = await showDialog({
          title: 'সব ইনপুট মুছুন',
          message: `${fmtDate(selectedDate.value)} তারিখের সব ইনপুট ০ করে লোকাল ক্যাশ মুছে ফেলতে চান? (Google Sheet-এ আগে সেভ করা ডাটা ডিলিট হবে না, শুধু ফর্ম ও ক্যাশ পরিষ্কার হবে।)`,
          confirmText: 'হ্যাঁ, সব মুছুন',
          cancelText: 'না',
          danger: true
        });
        if (!ok) return;

        loadingForm = true;
        for (const it of (db.catalog || [])) {
          formQty[it.itemId] = 0;
          formCost[it.itemId] = numVal(it.unitCost);
        }
        formNotes.value = '';
        formPeriodType.value = savedBaseline.periodType || 'Weekly';
        clearDraftForDate(selectedDate.value);
        nextTick(() => { loadingForm = false; });
        showToast('সব ইনপুট ও লোকাল ক্যাশ মুছে ফেলা হয়েছে', 'info');
      }

      function recomputeLocalCounts() {
        const countsMap = new Map((db.counts || []).map((c) => [c.date, c]));
        const dates = Array.from(countsMap.keys()).sort((a, b) => a.localeCompare(b));
        let prevInvested = null;
        const rebuilt = [];
        for (const dt of dates) {
          const base = countsMap.get(dt);
          const dayRows = (db.details || []).filter((d) => d.date === dt);
          const itemsCounted = dayRows.filter((d) => Number(d.qty) > 0).length;
          const totalUnits = dayRows.reduce((s, d) => s + (Number(d.qty) || 0), 0);
          const totalInvested = dayRows.reduce((s, d) => s + (Number(d.lineTotal) || 0), 0);
          const changeAmount = prevInvested === null ? 0 : totalInvested - prevInvested;
          prevInvested = totalInvested;
          rebuilt.push({
            ...base,
            itemsCounted,
            totalUnits,
            totalInvested,
            changeAmount
          });
        }
        db.counts = rebuilt.sort((a, b) => b.date.localeCompare(a.date));
      }

      async function saveCount() {
        if (activeCatalog.value.length === 0) {
          showToast('আগে ক্যাটালগে অন্তত ১টি আইটেম যোগ করুন', 'warning');
          return;
        }
        const date = selectedDate.value;
        const existingDateIds = new Set((db.details || []).filter((d) => d.date === date).map((d) => d.itemId));
        const itemsPayload = activeCatalog.value.map((it) => ({
          itemId: it.itemId,
          category: it.category,
          itemName: it.itemName,
          unit: it.unit,
          qty: numVal(formQty[it.itemId]),
          unitCost: numVal(formCost[it.itemId])
        }));

        // Zero out any previously saved inactive items on that date
        for (const oldId of existingDateIds) {
          if (!itemsPayload.some((x) => x.itemId === oldId)) {
            const catItem = (db.catalog || []).find((c) => c.itemId === oldId);
            itemsPayload.push({
              itemId: oldId,
              category: catItem?.category || 'General',
              itemName: catItem?.itemName || oldId,
              unit: catItem?.unit || 'pcs',
              qty: 0,
              unitCost: catItem ? numVal(catItem.unitCost) : 0
            });
          }
        }

        const payload = {
          date,
          periodType: formPeriodType.value,
          notes: formNotes.value,
          lowStockCount: liveLowStockCount.value,
          updateCatalogCosts: Boolean(updateCatalogCosts.value),
          items: itemsPayload
        };

        if (isGasHosted || effectiveApiUrl.value) {
          saving.value = true;
          try {
            const data = await callBackend('saveCount', payload);
            clearDraftForDate(date);
            applyServerData(data);
            showToast('স্টক গণনা Google Sheet-এ সেভ হয়েছে!', 'success');
          } catch (err) {
            showToast(err.message || 'সেভ করা যায়নি (ডাটা ক্যাশে আছে)', 'error');
          } finally {
            saving.value = false;
          }
          return;
        }

        // Local Demo save
        db.details = (db.details || []).filter((d) => d.date !== date);
        for (const it of itemsPayload) {
          if (it.qty > 0) {
            db.details.push({
              entryId: `${date}_${it.itemId}`,
              date,
              category: it.category,
              itemId: it.itemId,
              itemName: it.itemName,
              unit: it.unit,
              qty: it.qty,
              unitCost: it.unitCost,
              lineTotal: Math.round(it.qty * it.unitCost * 100) / 100
            });
          }
          if (payload.updateCatalogCosts) {
            const catItem = (db.catalog || []).find((c) => c.itemId === it.itemId);
            if (catItem && catItem.unitCost !== it.unitCost) {
              catItem.unitCost = it.unitCost;
            }
          }
        }
        const idx = (db.counts || []).findIndex((c) => c.date === date);
        const nowStr = dayjs().format('YYYY-MM-DD HH:mm:ss');
        const rowObj = {
          date,
          periodType: payload.periodType,
          itemsCounted: liveItemsCounted.value,
          totalUnits: liveTotalUnits.value,
          totalInvested: liveTotalInvested.value,
          changeAmount: 0,
          lowStockCount: payload.lowStockCount,
          notes: payload.notes,
          updatedAt: nowStr
        };
        if (idx >= 0) db.counts[idx] = rowObj;
        else db.counts.push(rowObj);
        recomputeLocalCounts();
        clearDraftForDate(date);
        persistLocalDb();
        loadDateIntoForm(date);
        showToast('স্টক গণনা সেভ হয়েছে (Local Demo)', 'success');
      }

      async function deleteCount(date) {
        const ok = await showDialog({
          title: 'স্টক গণনা ডিলিট করুন',
          message: `${fmtDate(date)} তারিখের সম্পূর্ণ স্টক গণনা মুছে ফেলতে চান?`,
          confirmText: 'ডিলিট করুন',
          cancelText: 'বাতিল',
          danger: true
        });
        if (!ok) return;

        if (isGasHosted || effectiveApiUrl.value) {
          saving.value = true;
          try {
            const data = await callBackend('deleteCount', { date });
            clearDraftForDate(date);
            applyServerData(data);
            showToast('স্টক গণনা মুছে ফেলা হয়েছে', 'info');
          } catch (err) {
            showToast(err.message || 'ডিলিট করা যায়নি', 'error');
          } finally {
            saving.value = false;
          }
          return;
        }

        db.counts = (db.counts || []).filter((c) => c.date !== date);
        db.details = (db.details || []).filter((d) => d.date !== date);
        clearDraftForDate(date);
        recomputeLocalCounts();
        persistLocalDb();
        if (selectedDate.value === date) loadDateIntoForm(date);
        showToast('স্টক গণনা মুছে ফেলা হয়েছে', 'info');
      }

      // Quick Add Item Modal
      function openQuickAddModal() {
        const cats = allCategories.value;
        qaUseCustomCat.value = cats.length === 0;
        qaForm.category = cats[0] || '';
        qaForm.customCategory = '';
        qaForm.itemName = '';
        qaForm.unit = 'pcs';
        qaForm.unitCost = 0;
        qaForm.minQty = 0;
        qaForm.initialQty = 0;
        qaForm.note = '';
        quickAddDialog.value?.showModal();
      }
      function closeQuickAddModal() { quickAddDialog.value?.close(); }
      function onQaCatChange() {
        if (qaForm.category === '__NEW__') {
          qaUseCustomCat.value = true;
          qaForm.category = allCategories.value[0] || '';
        }
      }

      async function submitQuickAdd() {
        const catName = (qaUseCustomCat.value ? qaForm.customCategory : qaForm.category).trim();
        const itemName = qaForm.itemName.trim();
        if (!catName || !itemName) {
          showToast('ক্যাটাগরি ও আইটেমের নাম দিন', 'warning');
          return;
        }
        const initialQty = numVal(qaForm.initialQty);
        const unitCost = numVal(qaForm.unitCost);
        const minQty = Math.max(0, Math.round(Number(qaForm.minQty) || 0));

        // Snapshot existing ids to detect the newly added itemId
        const beforeIds = new Set((db.catalog || []).map((c) => c.itemId));

        if (isGasHosted || effectiveApiUrl.value) {
          saving.value = true;
          try {
            const data = await callBackend('quickAddItem', {
              category: catName,
              itemName,
              unit: qaForm.unit,
              unitCost,
              minQty,
              active: true,
              note: qaForm.note
            });
            applyServerData(data);
            const created = (db.catalog || []).find((c) => !beforeIds.has(c.itemId))
              || (db.catalog || []).find((c) => c.itemName === itemName && c.category === catName);
            if (created && initialQty > 0) {
              onQtyInput(created.itemId, String(initialQty));
            }
            closeQuickAddModal();
            showToast('নতুন আইটেম ক্যাটালগে যোগ হয়েছে', 'success');
          } catch (err) {
            showToast(err.message || 'আইটেম যোগ করা যায়নি', 'error');
          } finally {
            saving.value = false;
          }
          return;
        }

        // Local Demo quick add
        let maxNum = 0;
        let maxSort = 0;
        for (const c of (db.catalog || [])) {
          const m = String(c.itemId).match(/ITM-(\d+)/i);
          if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
          maxSort = Math.max(maxSort, Number(c.sortOrder) || 0);
        }
        const newId = 'ITM-' + String(maxNum + 1).padStart(3, '0');
        db.catalog.push({
          itemId: newId,
          category: catName,
          itemName,
          unit: qaForm.unit,
          unitCost,
          minQty,
          active: true,
          sortOrder: maxSort + 1,
          note: qaForm.note
        });
        if (!db.categories.includes(catName)) db.categories.push(catName);
        persistLocalDb();
        loadDateIntoForm(selectedDate.value);
        if (initialQty > 0) {
          onQtyInput(newId, String(initialQty));
        }
        closeQuickAddModal();
        showToast('নতুন আইটেম যোগ হয়েছে', 'success');
      }

      // Catalog & Settings Actions
      function onNewItemCatChange() {
        if (newItem.category === '__NEW__') {
          newItemUseCustomCat.value = true;
          newItem.category = allCategories.value[0] || '';
        }
      }

      watch(allCategories, (cats) => {
        if (!newItem.category && cats.length > 0) newItem.category = cats[0];
      }, { immediate: true });

      function addCategoryOnly() {
        const name = newCategoryName.value.trim();
        if (!name) return;
        if (allCategories.value.some((c) => c.toLowerCase() === name.toLowerCase())) {
          showToast('এই ক্যাটাগরি আগেই আছে', 'warning');
          return;
        }
        db.categories.push(name);
        newCategoryName.value = '';
        persistLocalDb();
        showToast('ক্যাটাগরি যোগ হয়েছে (Sheet-এ সেভ করতে Save Catalog চাপুন)', 'info');
      }

      function removeEmptyCategory(catName) {
        if (countItemsInCat(catName) > 0) return;
        db.categories = (db.categories || []).filter((c) => c !== catName);
        persistLocalDb();
      }

      async function addCatalogItem() {
        const catName = (newItemUseCustomCat.value ? newItem.customCategory : newItem.category).trim();
        const itemName = newItem.itemName.trim();
        if (!catName || !itemName) {
          showToast('ক্যাটাগরি ও আইটেমের নাম দিন', 'warning');
          return;
        }
        let maxNum = 0;
        let maxSort = 0;
        for (const c of (db.catalog || [])) {
          const m = String(c.itemId).match(/ITM-(\d+)/i);
          if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
          maxSort = Math.max(maxSort, Number(c.sortOrder) || 0);
        }
        const newId = 'ITM-' + String(maxNum + 1).padStart(3, '0');
        const created = {
          itemId: newId,
          category: catName,
          itemName,
          unit: newItem.unit,
          unitCost: numVal(newItem.unitCost),
          minQty: Math.max(0, Math.round(Number(newItem.minQty) || 0)),
          active: true,
          sortOrder: maxSort + 1,
          note: newItem.note
        };
        if (!db.categories.includes(catName)) db.categories.push(catName);
        db.catalog.push(created);

        newItem.itemName = '';
        newItem.customCategory = '';
        newItem.unitCost = 0;
        newItem.minQty = 0;
        newItem.note = '';
        newItemUseCustomCat.value = false;
        newItem.category = catName;

        await saveCatalog();
      }

      async function markCatalogItemDeleted(it) {
        const ok = await showDialog({
          title: 'আইটেম মুছুন',
          message: `"${it.itemName}" ক্যাটালগ থেকে মুছে ফেলতে চান? (Save Catalog চাপলে Google Sheet থেকেও মুছে যাবে।)`,
          confirmText: 'মুছুন',
          cancelText: 'বাতিল',
          danger: true
        });
        if (!ok) return;
        deletedCatalogIds.value.push(it.itemId);
        db.catalog = (db.catalog || []).filter((x) => x.itemId !== it.itemId);
        persistLocalDb();
        loadDateIntoForm(selectedDate.value);
      }

      async function saveCatalog() {
        const payload = {
          items: clone(db.catalog),
          categories: clone(allCategories.value),
          deletedIds: clone(deletedCatalogIds.value)
        };
        if (isGasHosted || effectiveApiUrl.value) {
          saving.value = true;
          try {
            const data = await callBackend('saveCatalog', payload);
            applyServerData(data);
            showToast('ক্যাটালগ সেভ হয়েছে', 'success');
          } catch (err) {
            showToast(err.message || 'সেভ করা যায়নি', 'error');
          } finally {
            saving.value = false;
          }
          return;
        }
        deletedCatalogIds.value = [];
        persistLocalDb();
        loadDateIntoForm(selectedDate.value);
        showToast('ক্যাটালগ সেভ হয়েছে (Local Demo)', 'success');
      }

      async function updateAppPin() {
        const nextPin = newPin.value.trim();
        if (nextPin.length < 4) {
          showToast('পিন কমপক্ষে ৪ সংখ্যার হতে হবে', 'warning');
          return;
        }
        if (isGasHosted || effectiveApiUrl.value) {
          saving.value = true;
          try {
            await callBackend('saveCatalog', { appPin: nextPin });
            setPinSession(nextPin, { pinType: 'daily', unlockDays: 1 });
            newPin.value = '';
            showToast('নতুন দৈনিক পিন আপডেট হয়েছে', 'success');
          } catch (err) {
            showToast(err.message || 'পিন আপডেট ব্যর্থ হয়েছে', 'error');
          } finally {
            saving.value = false;
          }
          return;
        }
        db.config.App_PIN = nextPin;
        setPinSession(nextPin, { pinType: 'daily', unlockDays: 1 });
        newPin.value = '';
        persistLocalDb();
        showToast('পিন আপডেট হয়েছে (Local Demo)', 'success');
      }

      // Report Helpers
      function jumpToLowStock() {
        countViewFilter.value = 'low';
        countCategoryFilter.value = 'ALL';
        activeTab.value = 'count';
      }

      async function copyWhatsAppSummary() {
        const latest = sortedCountsDesc.value[0];
        if (!latest) return;
        const cats = categoryBreakdown.value
          .slice(0, 6)
          .map((c) => `• ${c.category}: ${fmtMoney(c.invested)} (${c.pct}%)`)
          .join('\n');
        const msg = [
          `📦 *${shopName.value} — Stock Inventory*`,
          `📅 তারিখ: ${fmtDate(latest.date)} (${latest.periodType})`,
          `💰 মোট স্টক ইনভেস্ট: *${fmtMoney(latest.totalInvested)}*`,
          `📊 আগের তুলনায়: ${fmtSigned(latest.changeAmount)}`,
          `🔢 আইটেম / ইউনিট: ${latest.itemsCounted} / ${latest.totalUnits}`,
          latestLowStockItems.value.length > 0 ? `⚠️ লো-স্টক আইটেম: ${latestLowStockItems.value.length} টি` : '✅ কোনো লো-স্টক নেই',
          cats ? `\n*ক্যাটাগরি হিসাব:*\n${cats}` : ''
        ].filter(Boolean).join('\n');

        await copy(msg);
        showToast('WhatsApp স্টক রিপোর্ট কপি হয়েছে!', 'success');
      }

      // Sync Modal & Install PWA
      function openConnectModal() {
        draftApiUrl.value = effectiveApiUrl.value;
        connectDialog.value?.showModal();
      }
      function closeConnectModal() { connectDialog.value?.close(); }

      async function connectSheet() {
        const url = draftApiUrl.value.trim();
        if (!url) {
          showToast('সঠিক Apps Script /exec URL দিন', 'warning');
          return;
        }
        apiUrl.value = url;
        closeConnectModal();
        if (isUnlocked.value) {
          await refreshLive();
        } else {
          showToast('URL সেভ হয়েছে — এবার পিন দিয়ে আনলক করুন', 'info');
        }
      }

      function useLocalMode() {
        if (!allowLocalDemo) return;
        apiUrl.value = '';
        draftApiUrl.value = '';
        Object.assign(db, clone(localDb.value));
        loadDateIntoForm(selectedDate.value);
        closeConnectModal();
        showToast('Local Demo মোড চালু হয়েছে', 'info');
      }

      async function useDefaultSheet() {
        apiUrl.value = DEFAULT_API_URL;
        draftApiUrl.value = DEFAULT_API_URL;
        closeConnectModal();
        if (isUnlocked.value) {
          await refreshLive();
        } else {
          showToast('ডিফল্ট Google Sheet সেট হয়েছে — পিন দিয়ে আনলক করুন', 'info');
        }
      }

      async function resetLocalDemo() {
        if (!allowLocalDemo) return;
        const ok = await showDialog({
          title: 'Local Demo রিসেট',
          message: 'Local Demo-র সব ডাটা ও ক্যাশ রিসেট করে নমুনা ডাটা ফিরিয়ে আনতে চান?',
          confirmText: 'রিসেট করুন',
          cancelText: 'বাতিল',
          danger: true
        });
        if (!ok) return;
        localDb.value = clone(SEED_DB);
        countDrafts.value = {};
        if (!effectiveApiUrl.value) {
          Object.assign(db, clone(SEED_DB));
          loadDateIntoForm(selectedDate.value);
        }
        closeConnectModal();
        showToast('Local Demo রিসেট হয়েছে', 'success');
      }

      function showInstallPopupOnce() {
        if (installPromptSeen.value || isStandalone.value || isGasHosted) return;
        if (connectDialog.value?.open || confirmDialog.value?.open || quickAddDialog.value?.open || installDialog.value?.open) return;
        installPromptSeen.value = true;
        installDialog.value?.showModal();
      }

      async function installPwa() {
        installPromptSeen.value = true;
        const promptEvent = deferredInstallPrompt.value;
        if (!promptEvent) {
          closeConnectModal();
          installDialog.value?.showModal();
          return;
        }
        closeInstallModal();
        closeConnectModal();
        promptEvent.prompt();
        const choice = await promptEvent.userChoice.catch(() => ({ outcome: 'dismissed' }));
        deferredInstallPrompt.value = null;
        if (choice?.outcome === 'accepted') {
          showToast('অ্যাপ ইনস্টল শুরু হয়েছে!', 'success');
        }
      }
      function closeInstallModal() {
        installPromptSeen.value = true;
        const dlg = installDialog.value;
        if (dlg && dlg.open) {
          dlg.close();
          dlg.returnValue = '';
        }
      }

      onMounted(async () => {
        applyTheme();
        darkMql.addEventListener('change', (e) => {
          systemTheme.value = e.matches ? 'dark' : 'light';
          applyTheme();
        });
        window.addEventListener('storage', (e) => {
          if (e.key === 'color-scheme') {
            themePref.value = readStoredTheme();
            applyTheme();
          }
        });

        setupLightDismissFallback(quickAddDialog.value);
        setupLightDismissFallback(connectDialog.value);
        setupLightDismissFallback(installDialog.value);
        setupLightDismissFallback(confirmDialog.value);

        if ('serviceWorker' in navigator && !isGasHosted) {
          navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
        }
        window.addEventListener('beforeinstallprompt', (e) => {
          e.preventDefault();
          deferredInstallPrompt.value = e;
          if (!installPromptSeen.value && !isStandalone.value && !isGasHosted) {
            clearTimeout(installPopupTimer);
            installPopupTimer = setTimeout(showInstallPopupOnce, 400);
          }
        });
        window.addEventListener('appinstalled', () => {
          clearTimeout(installPopupTimer);
          installPromptSeen.value = true;
          closeInstallModal();
          deferredInstallPrompt.value = null;
          isStandalone.value = true;
          showToast('অ্যাপ ইনস্টল হয়েছে!', 'success');
        });
        if (!installPromptSeen.value && !isStandalone.value && !isGasHosted) {
          installPopupTimer = setTimeout(showInstallPopupOnce, 1200);
        }

        if (allowLocalDemo && !effectiveApiUrl.value && db.config) {
          if (!db.config.App_PIN) db.config.App_PIN = '1234';
          if (!db.config.Master_PIN) db.config.Master_PIN = '9999';
        }
        loadDateIntoForm(selectedDate.value);
        if (isUnlocked.value && (isGasHosted || effectiveApiUrl.value)) {
          loadingLive.value = true;
          try {
            const data = await callBackend('bootstrap');
            if (data) applyServerData(data);
          } catch (err) {
            showToast(err.message || 'Offline / sync failed', 'warning');
          } finally {
            loadingLive.value = false;
          }
        }
      });

      return {
        APP_VERSION, APP_RELEASE_DATE,
        isOnline, db, saving, loadingLive, syncing, activeTab, tabs, selectedDate,
        pinInput, pinError, pinChecking, showPin, newPin, isUnlocked, allowLocalDemo,
        canInstallPwa, isStandalone, isIos, installPwa, installDialog, closeInstallModal,
        themePref, systemTheme, resolvedTheme, setTheme, toggleTheme,
        mobileTableView, toggleMobileTableView,
        quickAddDialog, connectDialog, confirmDialog, toastEl, toastState, toastIcon, confirmState,
        shopName, currency, modeLabel, unitOptions,
        formQty, formCost, formPeriodType, formNotes, updateCatalogCosts,
        countSearch, countCategoryFilter, countViewFilter,
        historyPeriodFilter, reportBreakdownDate,
        catalogSearch, catalogCatFilter, catalogActiveOnly,
        newCategoryName, newItemUseCustomCat, newItem, qaUseCustomCat, qaForm, draftApiUrl,
        activeCatalog, allCategories, activeCategories, groupedCountItems,
        isQtyCached, isCostCached, isPeriodCached, isNotesCached, cachedItemEditCount, cachedEditCount,
        onQtyInput, onCostInput, stepQty, lineTotal,
        liveItemsCounted, liveTotalUnits, liveTotalInvested, liveLowStockCount, liveChangeAmount,
        isSavedDay, latestPriorCountDate, isTodayDate,
        fmtDate, openDatePicker, fmtMoney, fmtSigned, numVal, periodBadgeClass,
        filteredCounts, summaryKpis, categoryBreakdown, latestLowStockItems,
        filteredCatalog, countItemsInCat,
        unlockWithPin, lockNow, refreshLive, onTabKeydown,
        shiftDate, openDate, copyPreviousCount, clearAllInputs, saveCount, deleteCount,
        openQuickAddModal, closeQuickAddModal, onQaCatChange, submitQuickAdd,
        onNewItemCatChange, addCategoryOnly, removeEmptyCategory, addCatalogItem, markCatalogItemDeleted, saveCatalog, updateAppPin,
        jumpToLowStock, copyWhatsAppSummary,
        openConnectModal, closeConnectModal, connectSheet, useLocalMode, useDefaultSheet, resetLocalDemo
      };
    }
  }).mount('#app');
})();
