<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Search,
  RefreshCw,
  AlertTriangle,
  Database,
  KeyRound,
  Trophy,
  Calendar,
  SlidersHorizontal,
  ArrowUpDown,
} from '@lucide/vue'
import { api } from '@/services/api'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'
import { useAppStatusStore } from '@/stores/appStatus'
import {
  AIRING_STATUS_OPTIONS,
  CATALOG_IN_LIBRARY_OPTIONS,
  CATALOG_MIN_SCORE_OPTIONS,
  CATALOG_SORT_OPTIONS,
  EPISODE_BUCKET_OPTIONS,
  MEDIA_TYPE_LABELS,
  MEDIA_TYPE_OPTIONS,
  RANKING_TYPES,
  SEASON_OPTIONS,
  getCurrentSeasonDefaults,
} from '@/constants/anime'
import AnimeCatalogCard from '@/components/anime/AnimeCatalogCard.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import FacetMultiSelect from '@/components/common/FacetMultiSelect.vue'
import ActiveFilterChips from '@/components/common/ActiveFilterChips.vue'

const route = useRoute()
const router = useRouter()
const libraryStore = useLibraryStore()
const toast = useToastStore()
const statusStore = useAppStatusStore()

const seasonDefaults = getCurrentSeasonDefaults()

const mode = ref('ranking') // 'ranking' | 'season' | 'search' | 'local'
const rankingType = ref('all')
const seasonYear = ref(seasonDefaults.year)
const seasonName = ref(seasonDefaults.season)
const searchQuery = ref('')

// Расширенные фильтры каталога (на мобильных по умолчанию свёрнуты для быстрого доступа к карточкам)
const filtersOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 640 : true)
const selectedGenreIds = ref([])
const selectedMediaTypes = ref([])
const airingStatus = ref('all')
const minScore = ref(0)
const episodesRange = ref('all')
const inLibrary = ref('all')
const sort = ref('default')
const order = ref('desc')

const items = ref([])
const totalMatched = ref(0)
const facets = ref({ genres: [], studios: [], mediaTypes: [] })
const loading = ref(false)
const loadingMore = ref(false)
const hasNext = ref(false)
const source = ref('')
const warning = ref('')
const errorState = ref(null)
const seeding = ref(false)
const hasSearched = ref(false)

const editorOpen = ref(false)
const selectedAnime = ref(null)
const saving = ref(false)
const deleteTarget = ref(null)
const deleting = ref(false)

let localSearchTimer = null

const yearOptions = computed(() => {
  const currentYear = new Date().getFullYear() + 1
  const arr = []
  for (let y = currentYear; y >= 1980; y--) {
    arr.push(y)
  }
  return arr
})

const tabs = [
  { value: 'ranking', label: 'Топ и рейтинги', icon: Trophy },
  { value: 'season', label: 'Сезоны MAL', icon: Calendar },
  { value: 'search', label: 'Поиск', icon: Search },
  { value: 'local', label: 'Локальный кэш', icon: Database },
]

const mediaTypeFacetOptions = computed(() => {
  const countMap = new Map((facets.value.mediaTypes || []).map((m) => [m.value, m.count]))
  return MEDIA_TYPE_OPTIONS.map((opt) => ({
    id: opt.value,
    name: opt.label,
    count: countMap.get(opt.value) ?? 0,
  }))
})

const activeFilterCount = computed(() => {
  let count = 0
  if (selectedGenreIds.value.length) count += selectedGenreIds.value.length
  if (selectedMediaTypes.value.length) count += selectedMediaTypes.value.length
  if (airingStatus.value !== 'all') count++
  if (Number(minScore.value) > 0) count++
  if (episodesRange.value !== 'all') count++
  if (inLibrary.value !== 'all') count++
  if (sort.value !== 'default') count++
  return count
})

const activeChips = computed(() => {
  const chips = []
  const genreNameById = new Map((facets.value.genres || []).map((g) => [String(g.id), g.name]))

  for (const gid of selectedGenreIds.value) {
    chips.push({
      key: `genre-${gid}`,
      label: 'Жанр',
      valueLabel: genreNameById.get(String(gid)) || `#${gid}`,
      onRemove: () => {
        selectedGenreIds.value = selectedGenreIds.value.filter((x) => String(x) !== String(gid))
      },
    })
  }

  for (const mt of selectedMediaTypes.value) {
    chips.push({
      key: `media-${mt}`,
      label: 'Формат',
      valueLabel: MEDIA_TYPE_LABELS[mt] || mt,
      onRemove: () => {
        selectedMediaTypes.value = selectedMediaTypes.value.filter((x) => x !== mt)
      },
    })
  }

  if (airingStatus.value !== 'all') {
    const found = AIRING_STATUS_OPTIONS.find((o) => o.value === airingStatus.value)
    chips.push({
      key: 'airing',
      label: 'Выход',
      valueLabel: found?.label || airingStatus.value,
      onRemove: () => {
        airingStatus.value = 'all'
      },
    })
  }

  if (Number(minScore.value) > 0) {
    chips.push({
      key: 'minScore',
      label: 'Рейтинг',
      valueLabel: `${minScore.value}+`,
      onRemove: () => {
        minScore.value = 0
      },
    })
  }

  if (episodesRange.value !== 'all') {
    const found = EPISODE_BUCKET_OPTIONS.find((o) => o.value === episodesRange.value)
    chips.push({
      key: 'episodes',
      label: 'Длина',
      valueLabel: found?.label || episodesRange.value,
      onRemove: () => {
        episodesRange.value = 'all'
      },
    })
  }

  if (inLibrary.value !== 'all') {
    const found = CATALOG_IN_LIBRARY_OPTIONS.find((o) => o.value === inLibrary.value)
    chips.push({
      key: 'inLibrary',
      label: 'Список',
      valueLabel: found?.label || inLibrary.value,
      onRemove: () => {
        inLibrary.value = 'all'
      },
    })
  }

  return chips
})

function syncUrlQuery() {
  const qObj = {}
  if (mode.value !== 'ranking') qObj.mode = mode.value
  if (mode.value === 'ranking' && rankingType.value !== 'all') qObj.ranking = rankingType.value
  if (mode.value === 'season') {
    qObj.year = String(seasonYear.value)
    qObj.season = seasonName.value
  }
  if ((mode.value === 'search' || mode.value === 'local') && searchQuery.value.trim()) {
    qObj.q = searchQuery.value.trim()
  }
  if (selectedGenreIds.value.length) qObj.genres = selectedGenreIds.value.join(',')
  if (selectedMediaTypes.value.length) qObj.types = selectedMediaTypes.value.join(',')
  if (airingStatus.value !== 'all') qObj.airing = airingStatus.value
  if (Number(minScore.value) > 0) qObj.minScore = String(minScore.value)
  if (episodesRange.value !== 'all') qObj.episodes = episodesRange.value
  if (inLibrary.value !== 'all') qObj.inLibrary = inLibrary.value
  if (sort.value !== 'default') qObj.sort = sort.value
  router.replace({ query: qObj })
}

function hydrateFromUrlQuery() {
  const q = route.query
  if (q.mode && ['ranking', 'season', 'search', 'local'].includes(String(q.mode))) {
    mode.value = String(q.mode)
  }
  if (q.ranking) rankingType.value = String(q.ranking)
  if (q.year && Number(q.year) >= 1980) seasonYear.value = Number(q.year)
  if (q.season && SEASON_OPTIONS.some((s) => s.value === String(q.season))) {
    seasonName.value = String(q.season)
  }
  if (q.q) searchQuery.value = String(q.q)
  if (q.genres) {
    selectedGenreIds.value = String(q.genres)
      .split(',')
      .map((x) => Number(x))
      .filter((n) => Number.isInteger(n) && n > 0)
  }
  if (q.types) {
    selectedMediaTypes.value = String(q.types).split(',').filter(Boolean)
  }
  if (q.airing) airingStatus.value = String(q.airing)
  if (q.minScore) minScore.value = Number(q.minScore) || 0
  if (q.episodes) episodesRange.value = String(q.episodes)
  if (q.inLibrary) inLibrary.value = String(q.inLibrary)
  if (q.sort) sort.value = String(q.sort)
}

function resetAllFilters() {
  selectedGenreIds.value = []
  selectedMediaTypes.value = []
  airingStatus.value = 'all'
  minScore.value = 0
  episodesRange.value = 'all'
  inLibrary.value = 'all'
  sort.value = 'default'
  order.value = 'desc'
  if (mode.value === 'local') searchQuery.value = ''
}

async function fetchCatalog({ append = false, refresh = false } = {}) {
  if (mode.value === 'search' && searchQuery.value.trim().length < 2) {
    if (!append) {
      items.value = []
      totalMatched.value = 0
      errorState.value = null
      warning.value = ''
      hasSearched.value = false
    }
    return
  }

  if (mode.value === 'search') {
    hasSearched.value = true
  }

  if (append) loadingMore.value = true
  else loading.value = true

  errorState.value = null
  if (!append) warning.value = ''
  syncUrlQuery()

  try {
    const offset = append ? items.value.length : 0
    const res = await api.getCatalog({
      mode: mode.value,
      q: mode.value === 'search' || mode.value === 'local' ? searchQuery.value.trim() : undefined,
      rankingType: mode.value === 'ranking' ? rankingType.value : undefined,
      year: mode.value === 'season' ? seasonYear.value : undefined,
      season: mode.value === 'season' ? seasonName.value : undefined,
      genreIds: selectedGenreIds.value.length ? selectedGenreIds.value.join(',') : undefined,
      mediaType: selectedMediaTypes.value.length ? selectedMediaTypes.value.join(',') : undefined,
      airingStatus: airingStatus.value !== 'all' ? airingStatus.value : undefined,
      minScore: Number(minScore.value) > 0 ? minScore.value : undefined,
      episodesRange: episodesRange.value !== 'all' ? episodesRange.value : undefined,
      inLibrary: inLibrary.value !== 'all' ? inLibrary.value : undefined,
      sort: sort.value,
      order: order.value,
      limit: 20,
      offset,
      refresh: refresh ? 'true' : undefined,
    })
    items.value = append ? [...items.value, ...res.items] : res.items
    totalMatched.value = res.totalMatched ?? items.value.length
    if (res.facets) {
      facets.value = res.facets
    }
    hasNext.value = Boolean(res.hasNext)
    source.value = res.source || ''
    warning.value = res.warning || ''
  } catch (err) {
    if (!append) items.value = []
    errorState.value = {
      message: err.message,
      code: err.code,
    }
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function handleModeChange(nextMode) {
  mode.value = nextMode
  if (nextMode === 'search') {
    if (searchQuery.value.trim().length >= 2) {
      fetchCatalog()
    } else {
      items.value = []
      totalMatched.value = 0
      errorState.value = null
      warning.value = ''
      syncUrlQuery()
    }
  } else {
    fetchCatalog()
  }
}

function handleSearchSubmit() {
  clearTimeout(localSearchTimer)
  if (mode.value === 'search' && searchQuery.value.trim().length < 2) {
    toast.warning('Слишком короткий запрос', 'Введите минимум 2 символа для поиска в MAL.')
    return
  }
  fetchCatalog()
}

function selectCurrentSeason() {
  seasonYear.value = seasonDefaults.year
  seasonName.value = seasonDefaults.season
}

function openUpcomingRanking() {
  rankingType.value = 'upcoming'
  handleModeChange('ranking')
}

function openEditor(anime) {
  selectedAnime.value = anime
  editorOpen.value = true
}

async function handleSaveEntry(payload) {
  saving.value = true
  try {
    const saved = await libraryStore.upsertEntry(payload)
    items.value = items.value.map((item) =>
      item.malId === saved.anime.malId ? { ...item, watchEntry: saved } : item,
    )
    editorOpen.value = false
    toast.success('Сохранено в библиотеку', saved.anime.title)
  } catch (err) {
    toast.error('Не удалось сохранить запись', err.message)
  } finally {
    saving.value = false
  }
}

function askDelete(entry) {
  editorOpen.value = false
  deleteTarget.value = entry
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    const targetId = deleteTarget.value.id
    await libraryStore.deleteEntry(targetId)
    items.value = items.value.map((item) =>
      item.watchEntry?.id === targetId ? { ...item, watchEntry: null } : item,
    )
    deleteTarget.value = null
  } catch (err) {
    toast.error('Ошибка удаления', err.message)
  } finally {
    deleting.value = false
  }
}

async function handleSeedDemo() {
  seeding.value = true
  try {
    const res = await api.seedDemo()
    toast.success('Демо-каталог загружен', `Тайтлов в кэше: ${res.cachedTitles}`)
    toast.showAchievements(res.newlyUnlocked)
    mode.value = 'local'
    await fetchCatalog()
  } catch (err) {
    toast.error('Ошибка загрузки демо', err.message)
  } finally {
    seeding.value = false
  }
}

watch(searchQuery, () => {
  clearTimeout(localSearchTimer)
  if (mode.value === 'local') {
    localSearchTimer = setTimeout(() => fetchCatalog(), 220)
  } else if (mode.value === 'search') {
    hasSearched.value = false
    if (searchQuery.value.trim().length >= 3) {
      localSearchTimer = setTimeout(() => fetchCatalog(), 450)
    } else if (searchQuery.value.trim().length === 0) {
      items.value = []
      totalMatched.value = 0
    }
  }
})

watch([rankingType], () => {
  if (mode.value === 'ranking') fetchCatalog()
})

watch([seasonYear, seasonName], () => {
  if (mode.value === 'season') fetchCatalog()
})

watch(
  [
    selectedGenreIds,
    selectedMediaTypes,
    airingStatus,
    minScore,
    episodesRange,
    inLibrary,
    sort,
    order,
  ],
  () => {
    fetchCatalog()
  },
  { deep: true },
)

onMounted(async () => {
  hydrateFromUrlQuery()
  const health = statusStore.health || (await statusStore.checkHealth(false))
  if (!route.query.mode && health && !health.mal?.configured && health.stats?.cachedTitles > 0) {
    mode.value = 'local'
  }
  fetchCatalog()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Открытый заголовок и переключатель режимов -->
    <section class="relative z-20 border-b pb-6" style="border-color: var(--color-border)">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 class="font-heading text-3xl font-bold tracking-tight">Каталог MyAnimeList</h1>
          <p class="mt-1.5 text-sm" style="color: var(--color-muted-foreground)">
            Рейтинги, сезонные подборки, поиск и точная фильтрация по жанрам, форматам и длине.
          </p>
        </div>

        <button
          v-if="mode !== 'local'"
          type="button"
          :disabled="loading"
          class="btn-tactile inline-flex items-center gap-2 self-start rounded-[var(--radius-md)] border px-3.5 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50"
          style="background-color: var(--color-surface-1); border-color: var(--color-border)"
          @click="fetchCatalog({ refresh: true })"
        >
          <RefreshCw :class="{ 'animate-spin': loading }" class="h-3.5 w-3.5" />
          <span>Обновить с MAL</span>
        </button>
      </div>

      <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          :model-value="mode"
          :options="tabs"
          aria-label="Режим каталога"
          @update:model-value="handleModeChange"
        />

        <button
          type="button"
          class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold"
          :style="
            filtersOpen || activeFilterCount > 0
              ? {
                  backgroundColor: 'var(--color-accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--color-accent) 40%, transparent)',
                  color: 'var(--color-foreground)',
                }
              : {
                  backgroundColor: 'var(--color-surface-2)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }
          "
          @click="filtersOpen = !filtersOpen"
        >
          <SlidersHorizontal class="h-3.5 w-3.5" />
          <span>Фильтры</span>
          <span
            v-if="activeFilterCount > 0"
            class="font-mono-num rounded px-1.5 py-0.5 text-[11px] font-bold text-white"
            style="background-color: var(--color-accent)"
          >
            {{ activeFilterCount }}
          </span>
        </button>
      </div>

      <!-- Параметры текущего режима -->
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <form
          v-if="mode === 'search' || mode === 'local'"
          class="flex w-full max-w-xl gap-2"
          @submit.prevent="handleSearchSubmit"
        >
          <div class="relative flex-1">
            <Search
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 opacity-55"
            />
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="
                mode === 'local'
                  ? 'Живой фильтр по названию, студии, жанру в кэше...'
                  : 'Название на русском или английском (например, Реинкарнация, Frieren)...'
              "
              class="h-10 w-full rounded-xl border pr-3 pl-10 text-sm focus:outline-none"
              style="
                background-color: var(--color-surface-1);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            />
          </div>
          <button
            v-if="mode === 'search'"
            type="submit"
            class="btn-tactile rounded-xl px-4 py-2 text-sm font-semibold text-white"
            style="background-color: var(--color-accent)"
          >
            Найти
          </button>
        </form>

        <div v-else-if="mode === 'ranking'" class="flex flex-wrap gap-1.5">
          <button
            v-for="r in RANKING_TYPES"
            :key="r.value"
            type="button"
            :style="
              rankingType === r.value
                ? {
                    backgroundColor: 'var(--color-accent-soft)',
                    borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
                    color: 'var(--color-accent)',
                  }
                : {
                    backgroundColor: 'var(--color-surface-1)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-muted-foreground)',
                  }
            "
            class="btn-tactile rounded-lg border px-3 py-1.5 text-xs font-semibold"
            @click="rankingType = r.value"
          >
            {{ r.label }}
          </button>
        </div>

        <div v-else-if="mode === 'season'" class="flex flex-wrap items-center gap-2.5">
          <select
            v-model.number="seasonYear"
            class="font-mono-num h-10 rounded-xl border px-3 text-xs font-semibold focus:outline-none"
            style="
              background-color: var(--color-surface-1);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          >
            <option v-for="y in yearOptions" :key="y" :value="y">{{ y }} год</option>
          </select>

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="s in SEASON_OPTIONS"
              :key="s.value"
              type="button"
              :style="
                seasonName === s.value
                  ? {
                      backgroundColor: 'var(--color-accent-soft)',
                      borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
                      color: 'var(--color-accent)',
                    }
                  : {
                      backgroundColor: 'var(--color-surface-1)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-muted-foreground)',
                    }
              "
              class="btn-tactile rounded-xl border px-3 py-2 text-xs font-semibold"
              @click="seasonName = s.value"
            >
              {{ s.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- Панель фасетных фильтров -->
      <Transition name="popover">
        <div
          v-if="filtersOpen"
          class="glass-panel mt-4 space-y-3 rounded-[var(--radius-lg)] p-3.5 sm:p-4"
        >
          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
            <FacetMultiSelect
              v-model="selectedGenreIds"
              :options="facets.genres || []"
              label="Жанры"
              placeholder="Поиск жанра..."
            />

            <FacetMultiSelect
              v-model="selectedMediaTypes"
              :options="mediaTypeFacetOptions"
              label="Формат"
              :searchable="false"
            />

            <select
              v-model="airingStatus"
              aria-label="Статус выхода"
              class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option v-for="opt in AIRING_STATUS_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>

            <select
              v-model.number="minScore"
              aria-label="Минимальный рейтинг MAL"
              class="font-mono-num h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option v-for="opt in CATALOG_MIN_SCORE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>

            <select
              v-model="episodesRange"
              aria-label="Количество серий"
              class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option v-for="opt in EPISODE_BUCKET_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>

            <select
              v-model="inLibrary"
              aria-label="Наличие в библиотеке"
              class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option v-for="opt in CATALOG_IN_LIBRARY_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>

            <div class="flex items-center gap-1.5 sm:col-span-2 lg:ml-auto lg:w-auto">
              <select
                v-model="sort"
                aria-label="Сортировка"
                class="h-11 flex-1 rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:flex-initial"
                style="
                  background-color: var(--color-surface-2);
                  border-color: var(--color-border);
                  color: var(--color-foreground);
                "
              >
                <option v-for="opt in CATALOG_SORT_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>

              <button
                v-if="sort !== 'default'"
                type="button"
                class="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border hover:bg-[var(--color-surface-3)] sm:h-10 sm:w-10"
                style="background-color: var(--color-surface-2); border-color: var(--color-border)"
                :title="order === 'desc' ? 'По убыванию' : 'По возрастанию'"
                @click="order = order === 'desc' ? 'asc' : 'desc'"
              >
                <ArrowUpDown class="h-4 w-4" />
              </button>
            </div>
          </div>

          <ActiveFilterChips :chips="activeChips" @clear-all="resetAllFilters" />
        </div>
      </Transition>
    </section>

    <!-- Предупреждение о фолбэке -->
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
        <div class="font-semibold">Показаны сохранённые данные из локального кэша</div>
        <div class="mt-0.5 text-xs opacity-85">{{ warning }}</div>
      </div>
    </div>

    <!-- Ошибка / нет ключа -->
    <section v-if="errorState" class="glass-panel rounded-[var(--radius-xl)] p-6 sm:p-8">
      <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div
          class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
          style="
            background-color: color-mix(in srgb, var(--color-status-hold) 18%, transparent);
            color: var(--color-status-hold);
          "
        >
          <KeyRound v-if="errorState.code === 'MAL_NOT_CONFIGURED'" class="h-6 w-6" />
          <AlertTriangle v-else class="h-6 w-6" />
        </div>
        <div class="flex-1">
          <h2 class="font-heading text-base font-bold">
            {{
              errorState.code === 'MAL_NOT_CONFIGURED'
                ? 'Требуется настройка MAL_CLIENT_ID'
                : 'Не удалось получить данные из MyAnimeList'
            }}
          </h2>
          <p class="mt-1 text-sm" style="color: var(--color-muted-foreground)">
            {{ errorState.message }}
          </p>
        </div>
      </div>

      <div class="mt-5 flex flex-wrap gap-3">
        <RouterLink
          to="/settings"
          class="btn-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          <KeyRound class="h-4 w-4" />
          <span>Инструкция и настройки API</span>
        </RouterLink>
        <button
          type="button"
          class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
          style="border-color: var(--color-border)"
          @click="handleModeChange('local')"
        >
          <Database class="h-4 w-4" />
          <span>Открыть локальный кэш</span>
        </button>
        <button
          v-if="errorState.code === 'MAL_NOT_CONFIGURED'"
          type="button"
          :disabled="seeding"
          class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
          style="
            border-color: color-mix(in srgb, var(--color-accent) 40%, transparent);
            background-color: var(--color-accent-soft);
            color: var(--color-accent);
          "
          @click="handleSeedDemo"
        >
          <span>{{ seeding ? 'Загрузка...' : 'Загрузить 8 демо-тайтлов' }}</span>
        </button>
      </div>
    </section>

    <LoadingSkeleton v-else-if="loading" :count="10" variant="grid" />

    <!-- Пустой результат -->
    <section
      v-else-if="items.length === 0"
      class="rounded-[var(--radius-xl)] border border-dashed p-10 text-center"
      style="border-color: var(--color-border-strong)"
    >
      <p class="text-sm font-medium" style="color: var(--color-foreground)">
        {{
          activeFilterCount > 0
            ? 'По заданным фильтрам ничего не найдено. Попробуйте ослабить условия.'
            : mode === 'season'
              ? `Сезон «${SEASON_OPTIONS.find((s) => s.value === seasonName)?.label || seasonName} ${seasonYear}» ещё не опубликован на MyAnimeList`
              : mode === 'search'
                ? hasSearched
                  ? `По запросу «${searchQuery.trim()}» ничего не найдено. Попробуйте уточнить название.`
                  : 'Введите название аниме на русском или английском (минимум 2 символа) и нажмите «Найти».'
                : mode === 'local'
                  ? 'В локальном кэше пока нет подходящих тайтлов.'
                  : 'Список пуст.'
        }}
      </p>
      <p
        v-if="mode === 'season' && activeFilterCount === 0"
        class="mx-auto mt-2 max-w-lg text-xs leading-relaxed"
        style="color: var(--color-muted-foreground)"
      >
        MyAnimeList открывает сезонные каталоги только на ближайшие 1–2 сезона вперёд. Выберите
        другой сезон или посмотрите раздел «Ожидаемые».
      </p>
      <div class="mt-4 flex flex-wrap justify-center gap-2.5">
        <button
          v-if="activeFilterCount > 0"
          type="button"
          class="btn-tactile rounded-xl px-4 py-2 text-xs font-semibold text-white"
          style="background-color: var(--color-accent)"
          @click="resetAllFilters"
        >
          Сбросить фильтры
        </button>
        <button
          v-if="mode === 'season' && activeFilterCount === 0"
          type="button"
          class="btn-tactile rounded-xl px-4 py-2 text-xs font-semibold text-white"
          style="background-color: var(--color-accent)"
          @click="selectCurrentSeason"
        >
          Текущий сезон
        </button>
        <button
          v-if="mode === 'season' && activeFilterCount === 0"
          type="button"
          class="btn-tactile rounded-xl border px-4 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
          style="border-color: var(--color-border)"
          @click="openUpcomingRanking"
        >
          Смотреть ожидаемые анонсы
        </button>
        <button
          v-if="mode === 'local' && !searchQuery"
          type="button"
          :disabled="seeding"
          class="btn-tactile rounded-xl border px-4 py-2 text-xs font-semibold"
          style="border-color: var(--color-border)"
          @click="handleSeedDemo"
        >
          {{ seeding ? 'Загрузка...' : 'Загрузить демо-тайтлы' }}
        </button>
      </div>
    </section>

    <!-- Выдача каталога -->
    <template v-else>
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
      @close="editorOpen = false"
      @save="handleSaveEntry"
      @delete="askDelete"
    />

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Удалить тайтл из библиотеки?"
      message="Удалить запись из списка? Справочные метаданные сохранятся в локальном кэше."
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
