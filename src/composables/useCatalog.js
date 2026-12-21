import { computed, reactive, ref, watch } from 'vue'
import { clone, numVal } from '../utils/format.js'
import { nextItemId } from '../utils/inventory.js'

export function createCatalogStore({
  db,
  isGasHosted,
  effectiveApiUrl,
  saving,
  dialogRefs,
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

  function clearDeletedIds() {
    deletedCatalogIds.value = []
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
    const dlg = dialogRefs.quickAdd
    if (dlg && dlg.open) {
      dlg.close()
      dlg.returnValue = ''
    }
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

    if (isGasHosted || effectiveApiUrl.value) {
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

    const { itemId, sortOrder } = nextItemId(db.catalog)
    db.catalog.push({
      itemId,
      category: catName,
      itemName,
      unit: qaForm.unit,
      unitCost,
      minQty,
      active: true,
      sortOrder,
      note: qaForm.note
    })
    if (!db.categories.includes(catName)) db.categories.push(catName)
    persistLocalDb()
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
    persistLocalDb()
    showToast('ক্যাটাগরি যোগ হয়েছে (Sheet-এ সেভ করতে Save Catalog চাপুন)', 'info')
  }

  function removeEmptyCategory(catName) {
    if (countItemsInCat(catName) > 0) return
    db.categories = (db.categories || []).filter((c) => c !== catName)
    persistLocalDb()
  }

  async function addCatalogItem() {
    const catName = (newItemUseCustomCat.value ? newItem.customCategory : newItem.category).trim()
    const itemName = newItem.itemName.trim()
    if (!catName || !itemName) {
      showToast('ক্যাটাগরি ও আইটেমের নাম দিন', 'warning')
      return
    }
    const { itemId, sortOrder } = nextItemId(db.catalog)
    db.catalog.push({
      itemId,
      category: catName,
      itemName,
      unit: newItem.unit,
      unitCost: numVal(newItem.unitCost),
      minQty: Math.max(0, Math.round(Number(newItem.minQty) || 0)),
      active: true,
      sortOrder,
      note: newItem.note
    })
    if (!db.categories.includes(catName)) db.categories.push(catName)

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
    const payload = {
      items: clone(db.catalog),
      categories: clone(allCategories.value),
      deletedIds: clone(deletedCatalogIds.value)
    }
    if (isGasHosted || effectiveApiUrl.value) {
      saving.value = true
      try {
        const data = await callBackend('saveCatalog', payload)
        applyServerData(data)
        showToast('ক্যাটালগ সেভ হয়েছে', 'success')
      } catch (err) {
        showToast(err.message || 'সেভ করা যায়নি', 'error')
      } finally {
        saving.value = false
      }
      return
    }
    deletedCatalogIds.value = []
    persistLocalDb()
    reloadCountForm?.()
    showToast('ক্যাটালগ সেভ হয়েছে (Local Demo)', 'success')
  }

  return {
    catalogSearch,
    catalogCatFilter,
    catalogActiveOnly,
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
