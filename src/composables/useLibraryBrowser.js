import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'
import {
  AIRING_STATUS_OPTIONS,
  EPISODE_BUCKET_OPTIONS,
  MEDIA_TYPE_LABELS,
  SCORE_RANGE_OPTIONS,
  WATCH_STATUSES,
} from '@/constants/anime'
import {
  buildMediaTypeFacetOptions,
  buildNamedFacetMap,
  getInitialFiltersOpen,
  parseCsvIds,
  parseCsvStrings,
} from '@/utils/filterHelpers'

/**
 * Управляет фильтрацией, URL-синхронизацией, видом отображения и действиями в личной библиотеке.
 */
export function useLibraryBrowser() {
  const route = useRoute()
  const router = useRouter()
  const libraryStore = useLibraryStore()
  const toast = useToastStore()

  const filtersOpen = ref(getInitialFiltersOpen())
  const viewLayout = ref('list') // 'list' | 'grid'

  let searchDebounce = null

  const statusTabs = computed(() => {
    const counts = libraryStore.facets?.statusCounts || {}
    return [
      { value: 'all', label: 'Все', count: counts.all ?? libraryStore.totalAll },
      ...WATCH_STATUSES.map((s) => ({
        value: s.value,
        label: s.label,
        count: counts[s.value] ?? 0,
      })),
    ]
  })

  const mediaTypeFacetOptions = computed(() => buildMediaTypeFacetOptions(libraryStore.facets))

  const activeFilterCount = computed(() => {
    const f = libraryStore.filters
    let count = 0
    if (f.favorite) count++
    if (f.genreIds.length) count += f.genreIds.length
    if (f.studioIds.length) count += f.studioIds.length
    if (f.mediaTypes.length) count += f.mediaTypes.length
    if (f.airingStatus !== 'all') count++
    if (f.scoreRange !== 'all') count++
    if (f.episodesRange !== 'all') count++
    if (f.hasNotes) count++
    if (f.q.trim()) count++
    return count
  })

  const activeChips = computed(() => {
    const f = libraryStore.filters
    const chips = []
    const genreMap = buildNamedFacetMap(libraryStore.facets?.genres)
    const studioMap = buildNamedFacetMap(libraryStore.facets?.studios)

    if (f.favorite) {
      chips.push({
        key: 'favorite',
        label: 'Выборка',
        valueLabel: 'Только избранное',
        onRemove: () => {
          f.favorite = false
        },
      })
    }

    if (f.hasNotes) {
      chips.push({
        key: 'hasNotes',
        label: 'Заметки',
        valueLabel: 'Есть заметка',
        onRemove: () => {
          f.hasNotes = false
        },
      })
    }

    for (const gid of f.genreIds) {
      chips.push({
        key: `genre-${gid}`,
        label: 'Жанр',
        valueLabel: genreMap.get(String(gid)) || `#${gid}`,
        onRemove: () => {
          f.genreIds = f.genreIds.filter((x) => String(x) !== String(gid))
        },
      })
    }

    for (const sid of f.studioIds) {
      chips.push({
        key: `studio-${sid}`,
        label: 'Студия',
        valueLabel: studioMap.get(String(sid)) || `#${sid}`,
        onRemove: () => {
          f.studioIds = f.studioIds.filter((x) => String(x) !== String(sid))
        },
      })
    }

    for (const mt of f.mediaTypes) {
      chips.push({
        key: `media-${mt}`,
        label: 'Формат',
        valueLabel: MEDIA_TYPE_LABELS[mt] || mt,
        onRemove: () => {
          f.mediaTypes = f.mediaTypes.filter((x) => x !== mt)
        },
      })
    }

    if (f.airingStatus !== 'all') {
      const found = AIRING_STATUS_OPTIONS.find((o) => o.value === f.airingStatus)
      chips.push({
        key: 'airing',
        label: 'Выход',
        valueLabel: found?.label || f.airingStatus,
        onRemove: () => {
          f.airingStatus = 'all'
        },
      })
    }

    if (f.scoreRange !== 'all') {
      const found = SCORE_RANGE_OPTIONS.find((o) => o.value === f.scoreRange)
      chips.push({
        key: 'scoreRange',
        label: 'Оценка',
        valueLabel: found?.label || f.scoreRange,
        onRemove: () => {
          f.scoreRange = 'all'
        },
      })
    }

    if (f.episodesRange !== 'all') {
      const found = EPISODE_BUCKET_OPTIONS.find((o) => o.value === f.episodesRange)
      chips.push({
        key: 'episodesRange',
        label: 'Длина',
        valueLabel: found?.label || f.episodesRange,
        onRemove: () => {
          f.episodesRange = 'all'
        },
      })
    }

    if (f.q.trim()) {
      chips.push({
        key: 'q',
        label: 'Поиск',
        valueLabel: f.q.trim(),
        onRemove: () => {
          f.q = ''
        },
      })
    }

    return chips
  })

  function syncFromRouteQuery() {
    const q = route.query
    const f = libraryStore.filters
    if (q.status) f.status = String(q.status)
    if (q.favorite === 'true') f.favorite = true
    if (q.genres) f.genreIds = parseCsvIds(q.genres)
    if (q.studios) f.studioIds = parseCsvIds(q.studios)
    if (q.types) f.mediaTypes = parseCsvStrings(q.types)
    if (q.airing) f.airingStatus = String(q.airing)
    if (q.score) f.scoreRange = String(q.score)
    if (q.episodes) f.episodesRange = String(q.episodes)
    if (q.notes === 'true') f.hasNotes = true
    if (q.q) f.q = String(q.q)
    if (q.sort) f.sort = String(q.sort)
    if (q.order) f.order = String(q.order)
  }

  function syncUrlQuery() {
    const f = libraryStore.filters
    const qObj = {}
    if (f.status !== 'all') qObj.status = f.status
    if (f.favorite) qObj.favorite = 'true'
    if (f.genreIds.length) qObj.genres = f.genreIds.join(',')
    if (f.studioIds.length) qObj.studios = f.studioIds.join(',')
    if (f.mediaTypes.length) qObj.types = f.mediaTypes.join(',')
    if (f.airingStatus !== 'all') qObj.airing = f.airingStatus
    if (f.scoreRange !== 'all') qObj.score = f.scoreRange
    if (f.episodesRange !== 'all') qObj.episodes = f.episodesRange
    if (f.hasNotes) qObj.notes = 'true'
    if (f.q.trim()) qObj.q = f.q.trim()
    if (f.sort !== 'updatedAt') qObj.sort = f.sort
    if (f.order !== 'desc') qObj.order = f.order
    router.replace({ query: qObj })
  }

  async function loadLibrary() {
    syncUrlQuery()
    try {
      await libraryStore.fetchLibrary()
    } catch (err) {
      toast.error('Ошибка загрузки библиотеки', err.message)
    }
  }

  function resetFilters() {
    libraryStore.resetFilters()
    loadLibrary()
  }

  function toggleOrder() {
    libraryStore.filters.order = libraryStore.filters.order === 'desc' ? 'asc' : 'desc'
  }

  async function handleIncrement(entry) {
    await libraryStore.incrementEpisode(entry.id, 1)
    if (libraryStore.filters.status !== 'all') {
      await loadLibrary()
    }
  }

  async function handleToggleFavorite(entry) {
    try {
      await libraryStore.toggleFavorite(entry)
      if (libraryStore.filters.favorite) {
        await loadLibrary()
      }
    } catch (err) {
      toast.error('Ошибка обновления', err.message)
    }
  }

  watch(
    () => libraryStore.filters.q,
    () => {
      clearTimeout(searchDebounce)
      searchDebounce = setTimeout(loadLibrary, 220)
    },
  )

  watch(
    () => [
      libraryStore.filters.status,
      libraryStore.filters.favorite,
      libraryStore.filters.genreIds,
      libraryStore.filters.studioIds,
      libraryStore.filters.mediaTypes,
      libraryStore.filters.airingStatus,
      libraryStore.filters.scoreRange,
      libraryStore.filters.episodesRange,
      libraryStore.filters.hasNotes,
      libraryStore.filters.sort,
      libraryStore.filters.order,
    ],
    () => {
      loadLibrary()
    },
    { deep: true },
  )

  onMounted(() => {
    syncFromRouteQuery()
    loadLibrary()
  })

  onBeforeUnmount(() => {
    clearTimeout(searchDebounce)
  })

  return {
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
  }
}
