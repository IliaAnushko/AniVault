import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'
import { useToastStore } from './toast'
import { WATCH_STATUS_MAP } from '@/constants/anime'

export function createDefaultLibraryFilters() {
  return {
    status: 'all',
    favorite: false,
    genreIds: [],
    studioIds: [],
    mediaTypes: [],
    airingStatus: 'all',
    scoreRange: 'all',
    episodesRange: 'all',
    hasNotes: false,
    q: '',
    sort: 'updatedAt',
    order: 'desc',
  }
}

export const useLibraryStore = defineStore('library', () => {
  const overview = ref({
    watching: [],
    favorites: [],
    recent: [],
  })
  const entries = ref([])
  const genres = ref([])
  const facets = ref({
    statusCounts: {
      all: 0,
      favorite: 0,
      watching: 0,
      completed: 0,
      plan_to_watch: 0,
      on_hold: 0,
      dropped: 0,
    },
    genres: [],
    studios: [],
    mediaTypes: [],
  })
  const totalAll = ref(0)
  const loadingOverview = ref(false)
  const loadingLibrary = ref(false)
  const busyEntryIds = ref(new Set())

  const filters = ref(createDefaultLibraryFilters())

  function setBusy(id, busy) {
    const next = new Set(busyEntryIds.value)
    if (busy) next.add(id)
    else next.delete(id)
    busyEntryIds.value = next
  }

  async function fetchOverview() {
    loadingOverview.value = true
    try {
      overview.value = await api.getOverview()
    } finally {
      loadingOverview.value = false
    }
  }

  async function fetchLibrary(overrideFilters = null) {
    if (overrideFilters) {
      filters.value = { ...filters.value, ...overrideFilters }
    }
    loadingLibrary.value = true
    try {
      const f = filters.value
      const params = {
        status: f.status !== 'all' ? f.status : undefined,
        favorite: f.favorite ? 'true' : undefined,
        genreIds: f.genreIds.length ? f.genreIds.join(',') : undefined,
        studioIds: f.studioIds.length ? f.studioIds.join(',') : undefined,
        mediaType: f.mediaTypes.length ? f.mediaTypes.join(',') : undefined,
        airingStatus: f.airingStatus !== 'all' ? f.airingStatus : undefined,
        scoreRange: f.scoreRange !== 'all' ? f.scoreRange : undefined,
        episodesRange: f.episodesRange !== 'all' ? f.episodesRange : undefined,
        hasNotes: f.hasNotes ? 'true' : undefined,
        q: f.q.trim() || undefined,
        sort: f.sort,
        order: f.order,
      }
      const data = await api.getLibrary(params)
      entries.value = data.entries || []
      genres.value = data.genres || []
      if (data.facets) {
        facets.value = data.facets
      }
      totalAll.value = data.totalAll ?? entries.value.length
    } finally {
      loadingLibrary.value = false
    }
  }

  function resetFilters() {
    filters.value = createDefaultLibraryFilters()
  }

  function syncLocalEntry(updatedEntry) {
    if (!updatedEntry) return
    const idx = entries.value.findIndex((e) => e.id === updatedEntry.id)
    if (idx >= 0) {
      entries.value[idx] = updatedEntry
    }
    for (const key of ['watching', 'favorites', 'recent']) {
      const list = overview.value[key] || []
      const oIdx = list.findIndex((e) => e.id === updatedEntry.id)
      if (oIdx >= 0) {
        list[oIdx] = updatedEntry
      }
    }
  }

  async function upsertEntry(payload) {
    const toast = useToastStore()
    const res = await api.upsertLibraryEntry(payload)
    syncLocalEntry(res.entry)
    toast.showAchievements(res.newlyUnlocked)
    return res.entry
  }

  async function updateEntry(entryId, payload) {
    const toast = useToastStore()
    setBusy(entryId, true)
    try {
      const res = await api.updateLibraryEntry(entryId, payload)
      syncLocalEntry(res.entry)
      toast.showAchievements(res.newlyUnlocked)
      return res.entry
    } finally {
      setBusy(entryId, false)
    }
  }

  async function incrementEpisode(entryId, delta = 1) {
    const toast = useToastStore()
    setBusy(entryId, true)
    try {
      const res = await api.incrementEpisode(entryId, delta)
      syncLocalEntry(res.entry)
      if (
        res.entry?.status === 'completed' &&
        res.entry?.anime?.totalEpisodes === res.entry?.watchedEpisodes
      ) {
        toast.success(
          'Тайтл завершён!',
          `${res.entry.anime.title} перенесён в «${WATCH_STATUS_MAP.completed.label}»`,
        )
      }
      toast.showAchievements(res.newlyUnlocked)
      return res.entry
    } catch (err) {
      toast.error('Не удалось обновить серию', err.message)
      throw err
    } finally {
      setBusy(entryId, false)
    }
  }

  async function toggleFavorite(entry) {
    const toast = useToastStore()
    const nextFav = !entry.isFavorite
    const updated = await updateEntry(entry.id, { isFavorite: nextFav })
    toast.success(
      nextFav ? 'Добавлено в избранное' : 'Убрано из избранного',
      entry.anime?.title || '',
    )
    return updated
  }

  async function deleteEntry(entryId) {
    const toast = useToastStore()
    setBusy(entryId, true)
    try {
      await api.deleteLibraryEntry(entryId)
      entries.value = entries.value.filter((e) => e.id !== entryId)
      for (const key of ['watching', 'favorites', 'recent']) {
        overview.value[key] = (overview.value[key] || []).filter((e) => e.id !== entryId)
      }
      toast.success('Запись удалена из библиотеки')
    } finally {
      setBusy(entryId, false)
    }
  }

  return {
    overview,
    entries,
    genres,
    facets,
    totalAll,
    loadingOverview,
    loadingLibrary,
    busyEntryIds,
    filters,
    fetchOverview,
    fetchLibrary,
    resetFilters,
    upsertEntry,
    updateEntry,
    incrementEpisode,
    toggleFavorite,
    deleteEntry,
  }
})
