<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, RefreshCw, AlertTriangle, ExternalLink } from '@lucide/vue'
import { useLibraryStore } from '@/stores/library'
import { useAnimeDetails } from '@/composables/useAnimeDetails'
import { useEntryEditorModal } from '@/composables/useEntryActions'
import AnimeTrackingCard from '@/components/anime/AnimeTrackingCard.vue'
import AnimeInfoSection from '@/components/anime/AnimeInfoSection.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const router = useRouter()
const libraryStore = useLibraryStore()

const {
  anime,
  loading,
  refreshing,
  warning,
  errorMessage,
  entry,
  progressPercent,
  loadAnime,
  setWatchEntry,
  handleStepEpisode,
  handleToggleFavorite,
} = useAnimeDetails()

const {
  editorOpen,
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
  successTitle: 'Изменения сохранены',
  onSaved: (saved) => setWatchEntry(saved),
  onDeleted: () => setWatchEntry(null),
})
</script>

<template>
  <div class="space-y-6">
    <!-- Навигационная полоса -->
    <div class="flex items-center justify-between gap-3">
      <button
        type="button"
        class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium hover:bg-[var(--color-surface-2)]"
        style="background-color: var(--color-surface-1); border-color: var(--color-border)"
        @click="router.back()"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>Назад</span>
      </button>

      <div v-if="anime" class="flex items-center gap-2">
        <a
          :href="`https://myanimelist.net/anime/${anime.malId}`"
          target="_blank"
          rel="noopener noreferrer"
          class="font-mono-num btn-tactile inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
          style="background-color: var(--color-surface-1); border-color: var(--color-border)"
        >
          <span>MAL #{{ anime.malId }}</span>
          <ExternalLink class="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          :disabled="refreshing"
          class="btn-tactile inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50"
          style="background-color: var(--color-surface-1); border-color: var(--color-border)"
          @click="loadAnime(true)"
        >
          <RefreshCw :class="{ 'animate-spin': refreshing }" class="h-3.5 w-3.5" />
          <span>Обновить</span>
        </button>
      </div>
    </div>

    <div
      v-if="warning"
      class="flex items-start gap-3 rounded-2xl border p-4 text-sm"
      style="
        border-color: color-mix(in srgb, var(--color-status-hold) 40%, transparent);
        background-color: color-mix(in srgb, var(--color-status-hold) 10%, transparent);
      "
    >
      <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0" style="color: var(--color-status-hold)" />
      <div>
        <div class="font-semibold">Данные загружены из локального кэша</div>
        <div class="text-xs opacity-85">{{ warning }}</div>
      </div>
    </div>

    <div v-if="loading" class="grid animate-pulse grid-cols-1 gap-8 md:grid-cols-[270px_1fr]">
      <div
        class="aspect-[3/4] rounded-[var(--radius-lg)]"
        style="background-color: var(--color-surface-2)"
      ></div>
      <div class="space-y-4">
        <div class="h-8 w-2/3 rounded" style="background-color: var(--color-surface-2)"></div>
        <div class="h-4 w-1/2 rounded" style="background-color: var(--color-surface-2)"></div>
        <div class="h-36 w-full rounded" style="background-color: var(--color-surface-2)"></div>
      </div>
    </div>

    <div v-else-if="errorMessage" class="glass-panel rounded-[var(--radius-xl)] p-8 text-center">
      <AlertTriangle class="mx-auto h-10 w-10" style="color: var(--color-destructive)" />
      <h2 class="font-heading mt-3 text-lg font-bold">Не удалось открыть карточку аниме</h2>
      <p class="mt-1 text-sm" style="color: var(--color-muted-foreground)">
        {{ errorMessage }}
      </p>
    </div>

    <!-- Асимметричная страница тайтла -->
    <section
      v-else-if="anime"
      class="grid grid-cols-1 gap-8 md:grid-cols-[270px_minmax(0,1fr)] 2xl:grid-cols-[320px_minmax(0,1fr)] 2xl:gap-12"
    >
      <AnimeTrackingCard
        :anime="anime"
        :entry="entry"
        :progress-percent="progressPercent"
        :busy="Boolean(entry && libraryStore.busyEntryIds.has(entry.id))"
        @open-editor="openEditor(entry || anime)"
        @step-episode="handleStepEpisode"
        @toggle-favorite="handleToggleFavorite"
      />

      <AnimeInfoSection :anime="anime" :entry="entry" />
    </section>

    <EntryEditorModal
      :open="editorOpen"
      :anime="anime"
      :entry="entry"
      :saving="saving"
      @close="closeEditor"
      @save="saveEntry"
      @delete="askDelete"
    />

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Удалить тайтл из библиотеки?"
      :message="`Запись «${anime?.title || ''}» будет удалена из вашего списка просмотра.`"
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="cancelDelete"
      @confirm="confirmDelete"
    />
  </div>
</template>
