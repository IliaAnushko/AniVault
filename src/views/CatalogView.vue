<script setup>
import { useCatalogExplorer } from '@/composables/useCatalogExplorer'
import { useDemoSeeder, useEntryEditorModal } from '@/composables/useEntryActions'
import AnimeCatalogCard from '@/components/anime/AnimeCatalogCard.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import CatalogToolbar from '@/components/catalog/CatalogToolbar.vue'
import CatalogStatusSection from '@/components/catalog/CatalogStatusSection.vue'

const {
  mode,
  rankingType,
  seasonYear,
  seasonName,
  searchQuery,
  filtersOpen,
  selectedGenreIds,
  selectedMediaTypes,
  airingStatus,
  minScore,
  episodesRange,
  inLibrary,
  sort,
  order,
  items,
  totalMatched,
  facets,
  loading,
  loadingMore,
  hasNext,
  source,
  warning,
  errorState,
  hasSearched,
  yearOptions,
  tabs,
  mediaTypeFacetOptions,
  activeFilterCount,
  activeChips,
  fetchCatalog,
  resetAllFilters,
  handleModeChange,
  handleSearchSubmit,
  selectCurrentSeason,
  openUpcomingRanking,
  toggleSortOrder,
  patchAnimeEntry,
  clearAnimeEntry,
} = useCatalogExplorer()

const {
  editorOpen,
  editingTarget: selectedAnime,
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
  successTitle: 'Сохранено в библиотеку',
  successMessage: (saved) => saved.anime.title,
  onSaved: (saved) => patchAnimeEntry(saved),
  onDeleted: (targetId) => clearAnimeEntry(targetId),
})

const { seeding, seedDemo } = useDemoSeeder({
  successTitle: 'Демо-каталог загружен',
  formatDescription: (res) => `Тайтлов в кэше: ${res.cachedTitles}`,
  errorTitle: 'Ошибка загрузки демо',
  onSeeded: async () => {
    mode.value = 'local'
    await fetchCatalog()
  },
})

function switchToLocalCache() {
  handleModeChange('local')
}
</script>

<template>
  <div class="space-y-6">
    <CatalogToolbar
      v-model:filters-open="filtersOpen"
      v-model:ranking-type="rankingType"
      v-model:season-year="seasonYear"
      v-model:season-name="seasonName"
      v-model:search-query="searchQuery"
      v-model:selected-genre-ids="selectedGenreIds"
      v-model:selected-media-types="selectedMediaTypes"
      v-model:airing-status="airingStatus"
      v-model:min-score="minScore"
      v-model:episodes-range="episodesRange"
      v-model:in-library="inLibrary"
      v-model:sort="sort"
      v-model:order="order"
      :mode="mode"
      :tabs="tabs"
      :loading="loading"
      :active-filter-count="activeFilterCount"
      :year-options="yearOptions"
      :facets="facets"
      :media-type-facet-options="mediaTypeFacetOptions"
      :active-chips="activeChips"
      @change-mode="handleModeChange"
      @refresh="fetchCatalog({ refresh: true })"
      @submit-search="handleSearchSubmit"
      @reset-filters="resetAllFilters"
      @toggle-order="toggleSortOrder"
    />

    <CatalogStatusSection
      :warning="warning"
      :error-state="errorState"
      :loading="loading"
      :is-empty="items.length === 0"
      :mode="mode"
      :season-name="seasonName"
      :season-year="seasonYear"
      :search-query="searchQuery"
      :has-searched="hasSearched"
      :active-filter-count="activeFilterCount"
      :seeding="seeding"
      @switch-local="switchToLocalCache"
      @seed-demo="seedDemo"
      @reset-filters="resetAllFilters"
      @select-current-season="selectCurrentSeason"
      @open-upcoming-ranking="openUpcomingRanking"
    />

    <!-- Выдача каталога -->
    <template v-if="!errorState && !loading && items.length > 0">
      <div
        class="flex flex-wrap items-center justify-between gap-2 text-xs"
        style="color: var(--color-muted-foreground)"
      >
        <span class="font-mono-num"> Показано: {{ items.length }} из {{ totalMatched }} </span>
        <span v-if="source">
          Источник:
          {{
            source === 'mal'
              ? 'MyAnimeList API v2'
              : source === 'cache'
                ? 'Локальный кэш SQLite'
                : source === 'local_cache'
                  ? 'Локальный кэш'
                  : 'Резервный кэш'
          }}
        </span>
      </div>

      <div
        class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 min-[2100px]:grid-cols-8"
      >
        <AnimeCatalogCard
          v-for="(anime, idx) in items"
          :key="anime.malId"
          :anime="anime"
          :index="idx"
          @quick-add="openEditor"
          @edit="openEditor"
        />
      </div>

      <div v-if="hasNext" class="flex justify-center pt-2">
        <button
          type="button"
          :disabled="loadingMore"
          class="btn-tactile rounded-xl border px-6 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50"
          style="background-color: var(--color-surface-1); border-color: var(--color-border)"
          @click="fetchCatalog({ append: true })"
        >
          {{ loadingMore ? 'Загрузка...' : 'Показать ещё' }}
        </button>
      </div>
    </template>

    <EntryEditorModal
      :open="editorOpen"
      :anime="selectedAnime"
      :entry="selectedAnime?.watchEntry || null"
      :saving="saving"
      @close="closeEditor"
      @save="saveEntry"
      @delete="askDelete"
    />

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Удалить тайтл из библиотеки?"
      message="Удалить запись из списка? Справочные метаданные сохранятся в локальном кэше."
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
