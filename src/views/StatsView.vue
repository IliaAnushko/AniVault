<script setup>
import { useStatsDashboard } from '@/composables/useStatsDashboard'
import StatsKpiStrip from '@/components/stats/StatsKpiStrip.vue'
import StatsBreakdownSection from '@/components/stats/StatsBreakdownSection.vue'
import AchievementsSection from '@/components/stats/AchievementsSection.vue'

const {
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
} = useStatsDashboard()
</script>

<template>
  <div class="space-y-8">
    <!-- Заголовок -->
    <section class="border-b pb-6" style="border-color: var(--color-border)">
      <h1 class="font-heading text-3xl font-bold tracking-tight">Статистика и достижения</h1>
      <p class="mt-1.5 text-sm" style="color: var(--color-muted-foreground)">
        Сводные показатели просмотра, распределение оценок, профиль жанров и прогресс наград.
      </p>
    </section>

    <div v-if="loading" class="grid animate-pulse grid-cols-2 gap-4 lg:grid-cols-5">
      <div
        v-for="i in 5"
        :key="i"
        class="h-24 rounded-xl"
        style="background-color: var(--color-surface-2)"
      ></div>
    </div>

    <template v-else-if="stats">
      <StatsKpiStrip
        :stats="stats"
        :unlocked-count="unlockedCount"
        :achievements-count="achievements.length"
      />

      <StatsBreakdownSection
        :stats="stats"
        :max-score-count="maxScoreCount"
        :status-percent="statusPercent"
      />

      <AchievementsSection
        v-model:active-category="activeCategory"
        v-model:state-filter="achievementStateFilter"
        :achievements="achievements"
        :filtered-achievements="filteredAchievements"
        :unlocked-count="unlockedCount"
        :category-options="categoryOptions"
        :achievement-percent="achievementPercent"
      />
    </template>
  </div>
</template>
