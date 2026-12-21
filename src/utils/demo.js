import { DEFAULT_CURRENCY, DEFAULT_SHOP_NAME } from './constants.js'

/** Rich mobile-accessories demo dataset (localhost Demo Mode ONLY) */
export function createSeedDb() {
  return {
    config: { Shop_Name: DEFAULT_SHOP_NAME, Currency: DEFAULT_CURRENCY, Timezone: 'Asia/Dhaka', App_PIN: '1234' },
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
  }
}
