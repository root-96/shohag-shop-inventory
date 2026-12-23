<script setup>
import { useAppStore } from '../composables/useAppStore.js'

const store = useAppStore()
</script>

<template>
  <nav aria-label="Inventory sections" class="mb-3">
    <ul class="nav nav-pills gap-1 gap-sm-2 flex-nowrap tab-scroller" role="tablist">
      <li class="nav-item" role="presentation" v-for="(t, idx) in store.tabs" :key="t.id">
        <button
          type="button"
          class="nav-link text-nowrap"
          :class="{ active: store.activeTab.value === t.id }"
          :id="'tab-' + t.id"
          role="tab"
          :aria-selected="store.activeTab.value === t.id"
          :tabindex="store.activeTab.value === t.id ? 0 : -1"
          @click="store.activeTab.value = t.id"
          @keydown="store.onTabKeydown($event, idx)"
        >
          <i class="bi me-1" :class="t.icon" aria-hidden="true"></i>{{ t.label }}
          <span v-if="t.id === 'count' && store.cachedEditCount.value > 0" class="badge text-bg-warning ms-1 num">
            {{ store.cachedEditCount.value }}
          </span>
          <span v-if="t.id === 'report' && store.latestLowStockItems.value.length > 0" class="badge text-bg-danger ms-1 num">
            {{ store.latestLowStockItems.value.length }}
          </span>
        </button>
      </li>
    </ul>
  </nav>
</template>
