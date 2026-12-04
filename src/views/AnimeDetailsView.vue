<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  Star,
  Plus,
  Pencil,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Calendar,
  Tv,
  Building2,
  Clock,
} from '@lucide/vue'
import { api } from '@/services/api'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import NumberStepper from '@/components/common/NumberStepper.vue'
import FavoriteHeartButton from '@/components/common/FavoriteHeartButton.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import {
  calcProgressPercent,
  formatAiringStatus,
  formatDateRu,
  formatEpisodesProgress,
  formatMediaType,
} from '@/utils/formatters'

const route = useRoute()
const router = useRouter()
const libraryStore = useLibraryStore()
const toast = useToastStore()

const anime = ref(null)
const loading = ref(true)
const refreshing = ref(false)
const warning = ref('')
const errorMessage = ref('')

const editorOpen = ref(false)
const saving = ref(false)
const deleteOpen = ref(false)
const deleting = ref(false)

const entry = computed(() => anime.value?.watchEntry || null)
const progressPercent = computed(() =>
  entry.value ? calcProgressPercent(entry.value.watchedEpisodes, anime.value?.totalEpisodes) : 0,
)

async function loadAnime(refresh = false) {
  const malId = route.params.id
  if (refresh) refreshing.value = true
  else loading.value = true

  errorMessage.value = ''
  warning.value = ''

  try {
    const res = await api.getAnimeDetails(malId, refresh)
    anime.value = res.anime
    warning.value = res.warning || ''
  } catch (err) {
    if (!anime.value) {
      errorMessage.value = err.message
    } else {
      toast.warning('Не удалось обновить с MAL', err.message)
    }
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function handleStepEpisode(delta) {
  if (!entry.value) return
  const updated = await libraryStore.incrementEpisode(entry.value.id, delta)
  if (anime.value) {
    anime.value = { ...anime.value, watchEntry: updated }
  }
}

async function handleToggleFavorite() {
  if (!entry.value) return
  try {
    const updated = await libraryStore.toggleFavorite(entry.value)
    if (anime.value) {
      anime.value = { ...anime.value, watchEntry: updated }
    }
  } catch (err) {
    toast.error('Ошибка обновления', err.message)
  }
}

async function handleSaveEntry(payload) {
  saving.value = true
  try {
    const saved = await libraryStore.upsertEntry(payload)
    if (anime.value) {
      anime.value = { ...anime.value, watchEntry: saved }
    }
    editorOpen.value = false
    toast.success('Изменения сохранены')
  } catch (err) {
    toast.error('Ошибка сохранения', err.message)
  } finally {
    saving.value = false
  }
}

function askDelete() {
  editorOpen.value = false
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!entry.value) return
  deleting.value = true
  try {
    await libraryStore.deleteEntry(entry.value.id)
    if (anime.value) {
      anime.value = { ...anime.value, watchEntry: null }
    }
    deleteOpen.value = false
  } catch (err) {
    toast.error('Ошибка удаления', err.message)
  } finally {
    deleting.value = false
  }
}

watch(
  () => route.params.id,
  () => loadAnime(false),
)

watch(
  () => anime.value?.title,
  (title) => {
    if (title) {
      document.title = `${title} — AniVault`
    }
  },
)

onMounted(() => {
  loadAnime(false)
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
      <!-- Левый столбец: постер + Liquid Glass панель учёта -->
      <div class="mx-auto w-48 sm:w-56 md:w-full">
        <AnimePoster
          :src="anime.posterLargeUrl || anime.posterUrl"
          :title="anime.title"
          :media-type="anime.mediaType"
        />

        <div class="glass-panel mt-4 rounded-[var(--radius-lg)] p-4">
          <template v-if="!entry">
            <p class="text-xs leading-relaxed" style="color: var(--color-muted-foreground)">
              Тайтл ещё не добавлен в вашу персональную библиотеку.
            </p>
            <button
              type="button"
              class="btn-tactile mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
              style="background-color: var(--color-accent)"
              @click="editorOpen = true"
            >
              <Plus class="h-4 w-4" />
              <span>Добавить в список</span>
            </button>
          </template>

          <template v-else>
            <div class="flex items-center justify-between gap-2">
              <StatusBadge :status="entry.status" />
              <FavoriteHeartButton
                :active="entry.isFavorite"
                :disabled="libraryStore.busyEntryIds.has(entry.id)"
                size="sm"
                @toggle="handleToggleFavorite"
              />
            </div>

            <div class="mt-3 flex items-center justify-between text-xs font-medium">
              <span class="font-mono-num">
                {{ formatEpisodesProgress(entry.watchedEpisodes, anime.totalEpisodes) }} эп.
              </span>
              <span
                v-if="entry.score"
                class="font-mono-num font-bold"
                style="color: var(--color-status-hold)"
              >
                ★ {{ entry.score }}/10
              </span>
            </div>

            <div
              class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
              style="background-color: var(--color-surface-3)"
            >
              <div
                class="h-full rounded-full transition-all duration-300 ease-[var(--ease-out)]"
                :style="{ width: `${progressPercent}%`, backgroundColor: 'var(--color-accent)' }"
              ></div>
            </div>

            <div class="mt-3.5 flex items-center justify-between gap-2">
              <NumberStepper
                :model-value="entry.watchedEpisodes"
                :min="0"
                :max="anime.totalEpisodes"
                :disabled="libraryStore.busyEntryIds.has(entry.id)"
                :editable="false"
                compact
                @step="handleStepEpisode"
              />
              <button
                type="button"
                class="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
                style="border-color: var(--color-border)"
                @click="editorOpen = true"
              >
                <Pencil class="h-3.5 w-3.5" />
                <span>Изм.</span>
              </button>
            </div>
          </template>
        </div>
      </div>

      <!-- Правый столбец: открытая типографика без пластиковых коробок -->
      <div class="min-w-0 space-y-6">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span
              v-if="anime.meanScore"
              class="font-mono-num inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold"
              style="
                background-color: color-mix(in srgb, var(--color-status-hold) 15%, transparent);
                color: var(--color-status-hold);
              "
            >
              <Star class="h-3.5 w-3.5 fill-current" />
              MAL {{ anime.meanScore.toFixed(2) }}
            </span>
            <span
              v-if="anime.rank"
              class="font-mono-num rounded-md px-2.5 py-1 text-xs font-semibold"
              style="background-color: var(--color-surface-2)"
            >
              Ранг #{{ anime.rank }}
            </span>
            <span
              class="rounded-md px-2.5 py-1 text-xs font-semibold"
              style="background-color: var(--color-surface-2)"
            >
              {{ formatAiringStatus(anime.airingStatus) }}
            </span>
          </div>

          <h1 class="font-heading mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            {{ anime.title }}
          </h1>
          <p
            v-if="anime.titleOriginal && anime.titleOriginal !== anime.title"
            class="mt-1.5 text-sm font-medium"
            style="color: var(--color-muted-foreground)"
          >
            {{ anime.titleOriginal }}
          </p>
          <p
            v-if="
              anime.titleEn &&
              anime.titleEn !== anime.title &&
              anime.titleEn !== anime.titleOriginal
            "
            class="mt-0.5 text-sm"
            style="color: var(--color-muted-foreground)"
          >
            {{ anime.titleEn }}
          </p>
          <p
            v-if="anime.titleJa"
            class="mt-0.5 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            {{ anime.titleJa }}
          </p>
        </div>

        <!-- Характеристики на разделителях border-t / border-b -->
        <dl
          class="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-b py-4 sm:grid-cols-4"
          style="border-color: var(--color-border)"
        >
          <div>
            <dt
              class="flex items-center gap-1.5 text-xs"
              style="color: var(--color-muted-foreground)"
            >
              <Tv class="h-3.5 w-3.5" />
              <span>Формат</span>
            </dt>
            <dd class="mt-1 text-sm font-semibold">{{ formatMediaType(anime.mediaType) }}</dd>
          </div>

          <div>
            <dt
              class="flex items-center gap-1.5 text-xs"
              style="color: var(--color-muted-foreground)"
            >
              <Clock class="h-3.5 w-3.5" />
              <span>Эпизоды</span>
            </dt>
            <dd class="font-mono-num mt-1 text-sm font-semibold">
              {{ anime.totalEpisodes ?? 'Онгоинг' }}
              <span
                v-if="anime.averageEpisodeDuration"
                class="text-xs font-normal"
                style="color: var(--color-muted-foreground)"
              >
                (~{{ Math.round(anime.averageEpisodeDuration / 60) }} мин)
              </span>
            </dd>
          </div>

          <div>
            <dt
              class="flex items-center gap-1.5 text-xs"
              style="color: var(--color-muted-foreground)"
            >
              <Calendar class="h-3.5 w-3.5" />
              <span>Даты выхода</span>
            </dt>
            <dd class="font-mono-num mt-1 text-sm font-semibold">
              {{ anime.startDate || '—' }}
            </dd>
          </div>

          <div>
            <dt
              class="flex items-center gap-1.5 text-xs"
              style="color: var(--color-muted-foreground)"
            >
              <Building2 class="h-3.5 w-3.5" />
              <span>Студии</span>
            </dt>
            <dd class="mt-1 truncate text-sm font-semibold">
              {{ anime.studios?.map((s) => s.name).join(', ') || '—' }}
            </dd>
          </div>
        </dl>

        <!-- Жанры -->
        <div v-if="anime.genres?.length">
          <h2 class="text-xs font-semibold" style="color: var(--color-muted-foreground)">Жанры</h2>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <span
              v-for="genre in anime.genres"
              :key="genre.id"
              class="rounded-md border px-2.5 py-1 text-xs font-medium"
              style="background-color: var(--color-surface-2); border-color: var(--color-border)"
            >
              {{ genre.name }}
            </span>
          </div>
        </div>

        <!-- Синопсис и заметки (на 2K — асимметричный сплит) -->
        <div class="grid grid-cols-1 gap-6 2xl:grid-cols-[1.35fr_1fr] 2xl:gap-10">
          <div>
            <h2 class="text-xs font-semibold" style="color: var(--color-muted-foreground)">
              Описание
            </h2>
            <p class="mt-2 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed">
              {{ anime.synopsis || 'Описание отсутствует.' }}
            </p>
          </div>

          <div class="space-y-4">
            <div
              v-if="entry?.notes"
              class="border-l-2 pl-4"
              style="border-color: var(--color-accent)"
            >
              <div class="text-xs font-semibold" style="color: var(--color-accent)">
                Личная заметка
              </div>
              <p class="mt-1 max-w-[65ch] whitespace-pre-line text-sm leading-relaxed">
                {{ entry.notes }}
              </p>
              <div
                class="font-mono-num mt-2 flex flex-wrap gap-4 text-xs"
                style="color: var(--color-muted-foreground)"
              >
                <span>Начато: {{ formatDateRu(entry.startedAt) }}</span>
                <span>Завершено: {{ formatDateRu(entry.finishedAt) }}</span>
              </div>
            </div>

            <div class="font-mono-num text-[11px]" style="color: var(--color-muted-foreground)">
              Кэш обновлён: {{ formatDateRu(anime.cachedAt) }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <EntryEditorModal
      :open="editorOpen"
      :anime="anime"
      :entry="entry"
      :saving="saving"
      @close="editorOpen = false"
      @save="handleSaveEntry"
      @delete="askDelete"
    />

    <ConfirmModal
      :open="deleteOpen"
      title="Удалить тайтл из библиотеки?"
      :message="`Запись «${anime?.title || ''}» будет удалена из вашего списка просмотра.`"
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="deleteOpen = false"
      @confirm="confirmDelete"
    />
  </div>
</template>
