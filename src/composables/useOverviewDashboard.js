import { computed, onMounted } from 'vue'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'

/**
 * Управляет данными главной страницы обзора и быстрыми действиями по активным записям.
 */
export function useOverviewDashboard() {
  const libraryStore = useLibraryStore()
  const toast = useToastStore()

  const hasAnyData = computed(() => {
    const o = libraryStore.overview
    return o.watching.length > 0 || o.favorites.length > 0 || o.recent.length > 0
  })

  const leadWatching = computed(() => libraryStore.overview.watching[0] || null)
  const restWatching = computed(() => libraryStore.overview.watching.slice(1))

  async function refreshOverview() {
    await libraryStore.fetchOverview()
  }

  async function handleIncrement(entry, delta = 1) {
    await libraryStore.incrementEpisode(entry.id, delta)
    await refreshOverview()
  }

  async function handleToggleFavorite(entry) {
    try {
      await libraryStore.toggleFavorite(entry)
      await refreshOverview()
    } catch (err) {
      toast.error('Ошибка обновления', err.message)
    }
  }

  onMounted(() => {
    refreshOverview().catch((err) => {
      toast.error('Ошибка загрузки обзора', err.message)
    })
  })

  return {
    libraryStore,
    hasAnyData,
    leadWatching,
    restWatching,
    refreshOverview,
    handleIncrement,
    handleToggleFavorite,
  }
}
