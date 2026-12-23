export const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycbzIoeiVh0xLXtn4Qp2EdZt8X7TDz9RRl1hSvDJ_8UdLWfdJ-eKzKD_aR1knV8ETunsjnw/exec'

export const DEFAULT_SHOP_NAME = 'বিসমিল্লাহ টেলিকম'
export const DEFAULT_CURRENCY = '৳'
export const APP_VERSION = 'v2.1.0'
export const APP_RELEASE_DATE = '24/12/2026'

export const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '::1', ''].includes(window.location.hostname)

export const STORAGE_KEYS = {
  API_URL: 'ssi_api_url_v2',
  MODE: 'ssi_mode',
  PIN_EXPIRES_ON: 'ssi_pin_expires_on',
  VERIFIED_PIN: 'ssi_verified_pin',
  LOCAL_DB: 'ssi_local_db_v1',
  COUNT_DRAFT: 'ssi_count_draft_v1',
  INSTALL_SEEN: 'ssi_install_prompt_seen_v1',
  MOBILE_VIEW: 'ssi_mobile_table_view',
  THEME: 'color-scheme'
}

export const UNIT_OPTIONS = ['pcs', 'box', 'pack', 'dozen', 'set']

export const TABS = [
  { id: 'count', label: 'স্টক গণনা', icon: 'bi-clipboard-check' },
  { id: 'report', label: 'রিপোর্ট', icon: 'bi-bar-chart-line' },
  { id: 'catalog', label: 'ক্যাটালগ ও সেটিংস', icon: 'bi-sliders' }
]

export const EMPTY_DB = {
  config: { Shop_Name: DEFAULT_SHOP_NAME, Currency: DEFAULT_CURRENCY, Timezone: 'Asia/Dhaka' },
  categories: [],
  catalog: [],
  details: [],
  counts: []
}
