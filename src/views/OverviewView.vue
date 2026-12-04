<script setup>
import { RouterLink } from 'vue-router'
import { Compass, Library, Database } from '@lucide/vue'
import { useOverviewDashboard } from '@/composables/useOverviewDashboard'
import { useDemoSeeder, useEntryEditorModal } from '@/composables/useEntryActions'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import OverviewHeroWatching from '@/components/overview/OverviewHeroWatching.vue'
import OverviewRecentList from '@/components/overview/OverviewRecentList.vue'
import OverviewFavoritesShelf from '@/components/overview/OverviewFavoritesShelf.vue'

const {
  libraryStore,
  hasAnyData,
  leadWatching,
  restWatching,
  refreshOverview,
  handleIncrement,
  handleToggleFavorite,
} = useOverviewDashboard()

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
  onSaved: () => refreshOverview(),
  onDeleted: () => refreshOverview(),
})

const { seeding, seedDemo } = useDemoSeeder({
  onSeeded: () => refreshOverview(),
})
</script>

<template>
  <div class="space-y-10">
    <!-- Асимметричный editorial header (без центрирования и коробок) -->
    <section
      class="flex flex-col justify-between gap-6 border-b pb-7 md:flex-row md:items-end"
      style="border-color: var(--color-border)"
    >
      <div class="max-w-2xl">
        <h1 class="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Личная коллекция аниме
        </h1>
        <p
          class="mt-2.5 text-sm leading-relaxed sm:text-base"
          style="color: var(--color-muted-foreground)"
        >
          Отслеживание серий, личные оценки и синхронизация метаданных из MyAnimeList с локальным
          хранением в SQLite.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <RouterLink
          to="/catalog"
          class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          <Compass class="h-4 w-4" />
          <span>Каталог MAL</span>
        </RouterLink>
        <RouterLink
          to="/library"
          class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] border px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
          style="
            background-color: var(--color-surface-1);
            border-color: var(--color-border);
            color: var(--color-foreground);
          "
        >
          <Library class="h-4 w-4" />
          <span>Вся библиотека</span>
        </RouterLink>
      </div>
    </section>

    <LoadingSkeleton v-if="libraryStore.loadingOverview && !hasAnyData" :count="4" variant="list" />

    <!-- Пустое состояние -->
    <section v-else-if="!hasAnyData" class="glass-panel rounded-[var(--radius-xl)] p-8 sm:p-12">
      <div class="max-w-lg">
        <div
          class="flex h-12 w-12 items-center justify-center rounded-2xl"
          style="background-color: var(--color-accent-soft); color: var(--color-accent)"
        >
          <Library class="h-6 w-6" />
        </div>
        <h2 class="font-heading mt-4 text-xl font-bold">Ваша библиотека пока пуста</h2>
        <p class="mt-2 text-sm leading-relaxed" style="color: var(--color-muted-foreground)">
          Откройте каталог MyAnimeList, чтобы найти первые тайтлы, или загрузите демонстрационный
          набор, чтобы сразу опробовать фильтры, счётчик серий и достижения.
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <RouterLink
            to="/catalog"
            class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-semibold text-white"
            style="background-color: var(--color-accent)"
          >
            <Compass class="h-4 w-4" />
            <span>Перейти в каталог</span>
          </RouterLink>
          <button
            type="button"
            :disabled="seeding"
            class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] border px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50"
            style="border-color: var(--color-border)"
            @click="seedDemo"
          >
            <Database class="h-4 w-4" />
            <span>{{ seeding ? 'Загрузка...' : 'Загрузить демо-коллекцию' }}</span>
          </button>
        </div>
      </div>
    </section>

    <template v-else>
      <!-- Основной асимметричный сплит (от 1 колонки на мобилке до 2fr/1fr на 2K) -->
      <section
        class="grid grid-cols-1 gap-8 lg:grid-cols-[1.55fr_1fr] 2xl:grid-cols-[1.85fr_1fr] 2xl:gap-10"
      >
        <OverviewHeroWatching
          :total-watching="libraryStore.overview.watching.length"
          :lead-watching="leadWatching"
          :rest-watching="restWatching"
          :busy-ids="libraryStore.busyEntryIds"
          @increment="handleIncrement"
          @toggle-favorite="handleToggleFavorite"
          @edit="openEditor"
        />

        <OverviewRecentList :entries="libraryStore.overview.recent" @edit="openEditor" />
      </section>

      <OverviewFavoritesShelf :entries="libraryStore.overview.favorites" />
    </template>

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
      :message="`Запись «${deleteTarget?.anime?.title || ''}» будет удалена из вашего списка. Справочные метаданные сохранятся в локальном кэше.`"
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
