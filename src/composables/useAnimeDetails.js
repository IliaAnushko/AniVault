import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/api'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'
import { calcProgressPercent } from '@/utils/formatters'

/**
 * Управляет загрузкой детальной карточки аниме, обновлением метаданных и быстрым учётом серий.
 */
export function useAnimeDetails() {
  const route = useRoute()
  const libraryStore = useLibraryStore()
  const toast = useToastStore()

  const anime = ref(null)
  const loading = ref(true)
  const refreshing = ref(false)
  const warning = ref('')
  const errorMessage = ref('')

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

  function setWatchEntry(nextEntry) {
    if (anime.value) {
      anime.value = { ...anime.value, watchEntry: nextEntry }
    }
  }

  async function handleStepEpisode(delta) {
    if (!entry.value) return
    const updated = await libraryStore.incrementEpisode(entry.value.id, delta)
    setWatchEntry(updated)
  }

  async function handleToggleFavorite() {
    if (!entry.value) return
    try {
      const updated = await libraryStore.toggleFavorite(entry.value)
      setWatchEntry(updated)
    } catch (err) {
      toast.error('Ошибка обновления', err.message)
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

  return {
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
  }
}
