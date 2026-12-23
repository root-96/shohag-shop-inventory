import { computed, reactive, ref, watch } from 'vue'
import { clone, numVal } from '../utils/format.js'
import { nextItemId } from '../utils/inventory.js'

const CATALOG_TRACKED_FIELDS = ['itemName', 'category', 'unit', 'unitCost', 'minQty', 'note', 'active']

export function createCatalogStore({
  db,
  isRemoteMode,
  saving,
  dialogRefs,
  closeDialog,
  callBackend,
  applyServerData,
  persistLocalDb,
  showToast,
  showDialog,
  reloadCountForm,
  onQuickAddQty
}) {
  const catalogSearch = ref('')
  const catalogCatFilter = ref('ALL')
  const catalogActiveOnly = ref(true)
  const deletedCatalogIds = ref([])
  const categoriesDirty = ref(false)
  const catalogBaseline = reactive({})
  const newCategoryName = ref('')
  const newItemUseCustomCat = ref(false)
  const newItem = reactive({
    category: '',
    customCategory: '',
    itemName: '',
    unit: 'pcs',
    unitCost: 0,
    minQty: 0,
    note: ''
  })

  const qaUseCustomCat = ref(false)
  const qaForm = reactive({
    category: '',
    customCategory: '',
    itemName: '',
    unit: 'pcs',
    unitCost: 0,
    minQty: 0,
    initialQty: 0,
    note: ''
  })

  const activeCatalog = computed(() =>
    (db.catalog || []).filter((it) => it.active).sort((a, b) => a.sortOrder - b.sortOrder)
  )

  const allCategories = computed(() => {
    const seen = new Set()
    const out = []
    for (const c of db.categories || []) {
      const name = String(c || '').trim()
      if (name && !seen.has(name)) {
        seen.add(name)
        out.push(name)
      }
    }
    for (const it of db.catalog || []) {
      const name = String(it.category || '').trim()
      if (name && !seen.has(name)) {
        seen.add(name)
        out.push(name)
      }
    }
    return out
  })

  const activeCategories = computed(() => {
    const activeSet = new Set(activeCatalog.value.map((it) => it.category))
    return allCategories.value.filter((c) => activeSet.has(c))
  })

  const filteredCatalog = computed(() => {
    const q = catalogSearch.value.toLowerCase()
    return (db.catalog || []).filter((it) => {
      if (catalogActiveOnly.value && !it.active) return false
      if (catalogCatFilter.value !== 'ALL' && it.category !== catalogCatFilter.value) return false
      if (q && !it.itemName.toLowerCase().includes(q) && !(it.note || '').toLowerCase().includes(q)) return false
      return true
    })
  })

  const countItemsInCat = (cat) => (db.catalog || []).filter((it) => it.category === cat).length

  watch(
    allCategories,
    (cats) => {
      if (!newItem.category && cats.length > 0) newItem.category = cats[0]
    },
    { immediate: true }
  )

  function syncCatalogBaseline() {
    categoriesDirty.value = false
    for (const k of Object.keys(catalogBaseline)) delete catalogBaseline[k]
    for (const it of db.catalog || []) {
      catalogBaseline[it.itemId] = {
        itemName: String(it.itemName || '').trim(),
        category: String(it.category || '').trim(),
        unit: String(it.unit || 'pcs'),
        unitCost: numVal(it.unitCost),
        minQty: Math.max(0, Math.round(Number(it.minQty) || 0)),
        note: String(it.note || '').trim(),
        active: Boolean(it.active)
      }
    }
  }
  syncCatalogBaseline()

  function isCatalogFieldDirty(item, field) {
    const base = catalogBaseline[item.itemId]
    if (!base) return true
    if (field === 'unitCost') return numVal(item.unitCost) !== base.unitCost
    if (field === 'minQty') return Math.max(0, Math.round(Number(item.minQty) || 0)) !== base.minQty
    if (field === 'active') return Boolean(item.active) !== base.active
    return String(item[field] || '').trim() !== base[field]
  }

  const catalogDirty = computed(
    () =>
      categoriesDirty.value ||
      deletedCatalogIds.value.length > 0 ||
      (db.catalog || []).some((it) => CATALOG_TRACKED_FIELDS.some((f) => isCatalogFieldDirty(it, f)))
  )

  function markCatalogDirty() {
    // Kept for template/API compatibility; catalogDirty is derived from baseline comparison.
  }

  function clearDeletedIds() {
    deletedCatalogIds.value = []
    categoriesDirty.value = false
    syncCatalogBaseline()
  }

  function openQuickAddModal() {
    const cats = allCategories.value
    qaUseCustomCat.value = cats.length === 0
    qaForm.category = cats[0] || ''
    qaForm.customCategory = ''
    qaForm.itemName = ''
    qaForm.unit = 'pcs'
    qaForm.unitCost = 0
    qaForm.minQty = 0
    qaForm.initialQty = 0
    qaForm.note = ''
    dialogRefs.quickAdd?.showModal()
  }

  function closeQuickAddModal() {
    closeDialog('quickAdd')
  }

  function appendLocalCatalogItem({ category, itemName, unit, unitCost, minQty, note }) {
    const { itemId, sortOrder } = nextItemId(db.catalog)
    db.catalog.push({
      itemId,
      category,
      itemName,
      unit,
      unitCost: numVal(unitCost),
      minQty: Math.max(0, Math.round(Number(minQty) || 0)),
      active: true,
      sortOrder,
      note
    })
    if (!db.categories.includes(category)) db.categories.push(category)
    return itemId
  }

  function onQaCatChange() {
    if (qaForm.category === '__NEW__') {
      qaUseCustomCat.value = true
      qaForm.category = allCategories.value[0] || ''
    }
  }

  async function submitQuickAdd() {
    const catName = (qaUseCustomCat.value ? qaForm.customCategory : qaForm.category).trim()
    const itemName = qaForm.itemName.trim()
    if (!catName || !itemName) {
      showToast('ক্যাটাগরি ও আইটেমের নাম দিন', 'warning')
      return
    }
    const initialQty = numVal(qaForm.initialQty)
    const unitCost = numVal(qaForm.unitCost)
    const minQty = Math.max(0, Math.round(Number(qaForm.minQty) || 0))
    const beforeIds = new Set((db.catalog || []).map((c) => c.itemId))

    if (isRemoteMode.value) {
      saving.value = true
      try {
        const data = await callBackend('quickAddItem', {
          category: catName,
          itemName,
          unit: qaForm.unit,
          unitCost,
          minQty,
          active: true,
          note: qaForm.note
        })
        applyServerData(data)
        const created =
          (db.catalog || []).find((c) => !beforeIds.has(c.itemId)) ||
          (db.catalog || []).find((c) => c.itemName === itemName && c.category === catName)
        if (created && initialQty > 0) onQuickAddQty?.(created.itemId, String(initialQty))
        closeQuickAddModal()
        showToast('নতুন আইটেম ক্যাটালগে যোগ হয়েছে', 'success')
      } catch (err) {
        showToast(err.message || 'আইটেম যোগ করা যায়নি', 'error')
      } finally {
        saving.value = false
      }
      return
    }

    const itemId = appendLocalCatalogItem({
      category: catName,
      itemName,
      unit: qaForm.unit,
      unitCost,
      minQty,
      note: qaForm.note
    })
    persistLocalDb()
    syncCatalogBaseline()
    reloadCountForm?.()
    if (initialQty > 0) onQuickAddQty?.(itemId, String(initialQty))
    closeQuickAddModal()
    showToast('নতুন আইটেম যোগ হয়েছে', 'success')
  }

  function onNewItemCatChange() {
    if (newItem.category === '__NEW__') {
      newItemUseCustomCat.value = true
      newItem.category = allCategories.value[0] || ''
    }
  }

  function addCategoryOnly() {
    const name = newCategoryName.value.trim()
    if (!name) return
    if (allCategories.value.some((c) => c.toLowerCase() === name.toLowerCase())) {
      showToast('এই ক্যাটাগরি আগেই আছে', 'warning')
      return
    }
    db.categories.push(name)
    newCategoryName.value = ''
    categoriesDirty.value = true
    persistLocalDb()
    showToast('ক্যাটাগরি যোগ হয়েছে (Sheet-এ সেভ করতে Save Catalog চাপুন)', 'info')
  }

  function removeEmptyCategory(catName) {
    if (countItemsInCat(catName) > 0) return
    db.categories = (db.categories || []).filter((c) => c !== catName)
    categoriesDirty.value = true
    persistLocalDb()
  }

  async function addCatalogItem() {
    const catName = (newItemUseCustomCat.value ? newItem.customCategory : newItem.category).trim()
    const itemName = newItem.itemName.trim()
    if (!catName || !itemName) {
      showToast('ক্যাটাগরি ও আইটেমের নাম দিন', 'warning')
      return
    }
    appendLocalCatalogItem({
      category: catName,
      itemName,
      unit: newItem.unit,
      unitCost: newItem.unitCost,
      minQty: newItem.minQty,
      note: newItem.note
    })

    newItem.itemName = ''
    newItem.customCategory = ''
    newItem.unitCost = 0
    newItem.minQty = 0
    newItem.note = ''
    newItemUseCustomCat.value = false
    newItem.category = catName

    await saveCatalog()
  }

  async function markCatalogItemDeleted(it) {
    const ok = await showDialog({
      title: 'আইটেম মুছুন',
      message: `"${it.itemName}" ক্যাটালগ থেকে মুছে ফেলতে চান? (Save Catalog চাপলে Google Sheet থেকেও মুছে যাবে।)`,
      confirmText: 'মুছুন',
      cancelText: 'বাতিল',
      danger: true
    })
    if (!ok) return
    deletedCatalogIds.value.push(it.itemId)
    db.catalog = (db.catalog || []).filter((x) => x.itemId !== it.itemId)
    persistLocalDb()
    reloadCountForm?.()
  }

  async function saveCatalog() {
    const hasEmptyName = (db.catalog || []).some((it) => !String(it.itemName || '').trim())
    if (hasEmptyName) {
      showToast('সব আইটেমের নাম পূরণ করুন', 'warning')
      return
    }
    const payload = {
      items: clone(db.catalog),
      categories: clone(allCategories.value),
      deletedIds: clone(deletedCatalogIds.value)
    }
    if (isRemoteMode.value) {
      saving.value = true
      try {
        const data = await callBackend('saveCatalog', payload)
        applyServerData(data)
        categoriesDirty.value = false
        showToast('ক্যাটালগ সেভ হয়েছে', 'success')
      } catch (err) {
        showToast(err.message || 'সেভ করা যায়নি', 'error')
      } finally {
        saving.value = false
      }
      return
    }
    deletedCatalogIds.value = []
    categoriesDirty.value = false
    persistLocalDb()
    syncCatalogBaseline()
    reloadCountForm?.()
    showToast('ক্যাটালগ সেভ হয়েছে (Local Demo)', 'success')
  }

  return {
    catalogSearch,
    catalogCatFilter,
    catalogActiveOnly,
    catalogDirty,
    newCategoryName,
    newItemUseCustomCat,
    newItem,
    qaUseCustomCat,
    qaForm,
    activeCatalog,
    allCategories,
    activeCategories,
    filteredCatalog,
    countItemsInCat,
    syncCatalogBaseline,
    isCatalogFieldDirty,
    markCatalogDirty,
    clearDeletedIds,
    openQuickAddModal,
    closeQuickAddModal,
    onQaCatChange,
    submitQuickAdd,
    onNewItemCatChange,
    addCategoryOnly,
    removeEmptyCategory,
    addCatalogItem,
    markCatalogItemDeleted,
    saveCatalog
  }
}
