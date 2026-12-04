import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, Database, Trophy, Calendar } from '@lucide/vue'
import { api } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { useAppStatusStore } from '@/stores/appStatus'
import {
  AIRING_STATUS_OPTIONS,
  CATALOG_IN_LIBRARY_OPTIONS,
  EPISODE_BUCKET_OPTIONS,
  MEDIA_TYPE_LABELS,
  SEASON_OPTIONS,
  getCurrentSeasonDefaults,
} from '@/constants/anime'
import {
  buildMediaTypeFacetOptions,
  buildNamedFacetMap,
  getInitialFiltersOpen,
  parseCsvIds,
  parseCsvStrings,
} from '@/utils/filterHelpers'

/**
 * Управляет состоянием, URL-синхронизацией, фильтрацией и загрузкой каталога MyAnimeList.
 */
export function useCatalogExplorer() {
  const route = useRoute()
  const router = useRouter()
  const toast = useToastStore()
  const statusStore = useAppStatusStore()

  const seasonDefaults = getCurrentSeasonDefaults()

  const mode = ref('ranking') // 'ranking' | 'season' | 'search' | 'local'
  const rankingType = ref('all')
  const seasonYear = ref(seasonDefaults.year)
  const seasonName = ref(seasonDefaults.season)
  const searchQuery = ref('')

  const filtersOpen = ref(getInitialFiltersOpen())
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
  const hasSearched = ref(false)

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

  const mediaTypeFacetOptions = computed(() => buildMediaTypeFacetOptions(facets.value))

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
    const genreNameById = buildNamedFacetMap(facets.value.genres)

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
    if (q.genres) selectedGenreIds.value = parseCsvIds(q.genres)
    if (q.types) selectedMediaTypes.value = parseCsvStrings(q.types)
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

  function toggleSortOrder() {
    order.value = order.value === 'desc' ? 'asc' : 'desc'
  }

  function patchAnimeEntry(savedEntry) {
    items.value = items.value.map((item) =>
      item.malId === savedEntry.anime.malId ? { ...item, watchEntry: savedEntry } : item,
    )
  }

  function clearAnimeEntry(entryId) {
    items.value = items.value.map((item) =>
      item.watchEntry?.id === entryId ? { ...item, watchEntry: null } : item,
    )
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

  watch(rankingType, () => {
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

  onBeforeUnmount(() => {
    clearTimeout(localSearchTimer)
  })

  return {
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
  }
}
