import { computed, onMounted, ref } from 'vue'
import { api } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { ACHIEVEMENT_CATEGORIES } from '@/constants/anime'

/**
 * Управляет загрузкой сводной статистики библиотеки и фильтрацией достижений.
 */
export function useStatsDashboard() {
  const toast = useToastStore()

  const loading = ref(true)
  const stats = ref(null)
  const achievements = ref([])
  const activeCategory = ref('all')
  const achievementStateFilter = ref('all') // 'all' | 'unlocked' | 'locked'

  const categoryOptions = [
    { value: 'all', label: 'Все' },
    ...Object.entries(ACHIEVEMENT_CATEGORIES).map(([value, label]) => ({ value, label })),
  ]

  const maxScoreCount = computed(() => {
    if (!stats.value?.scoreDistribution) return 1
    return Math.max(1, ...stats.value.scoreDistribution.map((s) => s.count))
  })

  const unlockedCount = computed(
    () => achievements.value.filter((a) => Boolean(a.unlockedAt)).length,
  )

  const filteredAchievements = computed(() => {
    return achievements.value.filter((a) => {
      if (activeCategory.value !== 'all' && a.category !== activeCategory.value) return false
      if (achievementStateFilter.value === 'unlocked' && !a.unlockedAt) return false
      if (achievementStateFilter.value === 'locked' && a.unlockedAt) return false
      return true
    })
  })

  async function loadStats() {
    loading.value = true
    try {
      const res = await api.getStats()
      stats.value = res.stats
      achievements.value = res.achievements
    } catch (err) {
      toast.error('Ошибка загрузки статистики', err.message)
    } finally {
      loading.value = false
    }
  }

  function statusPercent(count) {
    if (!stats.value?.totalEntries) return 0
    return Math.round((count / stats.value.totalEntries) * 100)
  }

  function achievementPercent(ach) {
    if (!ach.targetValue) return 0
    return Math.min(100, Math.round((ach.currentValue / ach.targetValue) * 100))
  }

  onMounted(() => {
    loadStats()
  })

  return {
    loading,
    stats,
    achievements,
    activeCategory,
    achievementStateFilter,
    categoryOptions,
    maxScoreCount,
    unlockedCount,
    filteredAchievements,
    statusPercent,
    achievementPercent,
  }
}
