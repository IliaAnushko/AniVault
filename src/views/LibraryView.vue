<script setup>
import { RouterLink } from 'vue-router'
import { Compass, Library } from '@lucide/vue'
import { useLibraryStore } from '@/stores/library'
import { useLibraryBrowser } from '@/composables/useLibraryBrowser'
import { useEntryEditorModal } from '@/composables/useEntryActions'
import WatchEntryCard from '@/components/anime/WatchEntryCard.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import LibraryFilterPanel from '@/components/library/LibraryFilterPanel.vue'

const libraryStore = useLibraryStore()

const {
  filtersOpen,
  viewLayout,
  statusTabs,
  mediaTypeFacetOptions,
  activeFilterCount,
  activeChips,
  loadLibrary,
  resetFilters,
  toggleOrder,
  handleIncrement,
  handleToggleFavorite,
} = useLibraryBrowser()

const {
  editorOpen,
  editingTarget: editingEntry,
  saving,
  deleteTarget,
  deleting,
  openEditor,
  closeEditor,
  saveEntry,
  askDelete,
  cancelDelete,
  confirmDelete,
} = useEntryEditorModal({
  successTitle: 'Запись обновлена',
  onSaved: () => loadLibrary(),
  onDeleted: () => loadLibrary(),
})
</script>

<template>
  <div class="space-y-6">
    <LibraryFilterPanel
      v-model:filters-open="filtersOpen"
      v-model:view-layout="viewLayout"
      :status-tabs="statusTabs"
      :media-type-facet-options="mediaTypeFacetOptions"
      :active-filter-count="activeFilterCount"
      :active-chips="activeChips"
      :total-shown="libraryStore.entries.length"
      :total-all="libraryStore.totalAll"
      @reset-filters="resetFilters"
      @toggle-order="toggleOrder"
    />

    <LoadingSkeleton v-if="libraryStore.loadingLibrary" :count="4" variant="list" />

    <section
      v-else-if="libraryStore.entries.length === 0"
      class="rounded-[var(--radius-xl)] border border-dashed p-10 text-center"
      style="border-color: var(--color-border-strong)"
    >
      <Library class="mx-auto h-10 w-10 opacity-45" />
      <h2 class="font-heading mt-3 text-base font-bold">Записей по выбранным фильтрам нет</h2>
      <p class="mt-1 text-sm" style="color: var(--color-muted-foreground)">
        Попробуйте снять часть фильтров или добавьте новые тайтлы через каталог MAL.
      </p>
      <div class="mt-4 flex justify-center gap-2.5">
        <button
          type="button"
          class="btn-tactile rounded-xl border px-4 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
          style="border-color: var(--color-border)"
          @click="resetFilters"
        >
          Сбросить фильтры
        </button>
        <RouterLink
          to="/catalog"
          class="btn-tactile inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          <Compass class="h-3.5 w-3.5" />
          <span>В каталог</span>
        </RouterLink>
      </div>
    </section>

    <!-- Список на разделителях divide-y или сетка (масштабируется до 2K) -->
    <div
      v-else-if="viewLayout === 'list'"
      class="grid grid-cols-1 divide-y border-t border-b 2xl:grid-cols-2 2xl:gap-x-10"
      style="border-color: var(--color-border)"
    >
      <WatchEntryCard
        v-for="entry in libraryStore.entries"
        :key="entry.id"
        :entry="entry"
        :busy="libraryStore.busyEntryIds.has(entry.id)"
        flat
        @increment="handleIncrement"
        @toggle-favorite="handleToggleFavorite"
        @edit="openEditor"
        @delete="askDelete"
      />
    </div>

    <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-2 min-[1900px]:grid-cols-4">
      <WatchEntryCard
        v-for="entry in libraryStore.entries"
        :key="entry.id"
        :entry="entry"
        :busy="libraryStore.busyEntryIds.has(entry.id)"
        @increment="handleIncrement"
        @toggle-favorite="handleToggleFavorite"
        @edit="openEditor"
        @delete="askDelete"
      />
    </div>

    <EntryEditorModal
      :open="editorOpen"
      :anime="editingEntry?.anime"
      :entry="editingEntry"
      :saving="saving"
      @close="closeEditor"
      @save="saveEntry"
      @delete="askDelete"
    />

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Удалить тайтл из библиотеки?"
      :message="`Запись «${deleteTarget?.anime?.title || ''}» будет удалена из вашего списка. Кэш метаданных останется в БД.`"
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
