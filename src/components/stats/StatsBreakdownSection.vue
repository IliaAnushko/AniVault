<script setup>
import { WATCH_STATUSES } from '@/constants/anime'
import { formatMediaType } from '@/utils/formatters'

defineProps({
  stats: {
    type: Object,
    required: true,
  },
  maxScoreCount: {
    type: Number,
    default: 1,
  },
  statusPercent: {
    type: Function,
    required: true,
  },
})
</script>

<template>
  <section
    class="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_1fr] 2xl:grid-cols-[1.35fr_1fr] 2xl:gap-10"
  >
    <!-- Статусы и жанры -->
    <div class="space-y-6">
      <div>
        <h2 class="font-heading text-base font-bold">Распределение по статусам</h2>
        <div class="mt-4 space-y-3.5">
          <div v-for="s in WATCH_STATUSES" :key="s.value">
            <div class="mb-1 flex items-center justify-between text-xs">
              <div class="flex items-center gap-2 font-medium">
                <span :style="{ backgroundColor: s.color }" class="h-2 w-2 rounded-full"></span>
                <span>{{ s.label }}</span>
              </div>
              <span
                class="font-mono-num font-semibold"
                style="color: var(--color-muted-foreground)"
              >
                {{ stats.byStatus[s.value] || 0 }}
                ({{ statusPercent(stats.byStatus[s.value] || 0) }}%)
              </span>
            </div>
            <div
              class="h-2 w-full overflow-hidden rounded-full"
              style="background-color: var(--color-surface-2)"
            >
              <div
                class="h-full rounded-full transition-all duration-300 ease-[var(--ease-out)]"
                :style="{
                  width: `${statusPercent(stats.byStatus[s.value] || 0)}%`,
                  backgroundColor: s.color,
                }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <div
        class="grid grid-cols-1 gap-6 border-t pt-6 sm:grid-cols-2"
        style="border-color: var(--color-border)"
      >
        <div>
          <h3 class="font-heading text-sm font-bold">Популярные жанры</h3>
          <p
            v-if="stats.topGenres.length === 0"
            class="mt-2 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            Добавьте аниме в список для анализа жанров.
          </p>
          <div v-else class="mt-3 flex flex-wrap gap-1.5">
            <div
              v-for="genre in stats.topGenres"
              :key="genre.id"
              class="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
              style="background-color: var(--color-surface-2); border-color: var(--color-border)"
            >
              <span class="font-medium">{{ genre.name }}</span>
              <span class="font-mono-num font-bold" style="color: var(--color-accent)">
                {{ genre.count }}
              </span>
            </div>
          </div>
        </div>

        <div>
          <h3 class="font-heading text-sm font-bold">Форматы</h3>
          <p
            v-if="Object.keys(stats.byMediaType).length === 0"
            class="mt-2 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            Нет данных по форматам.
          </p>
          <div v-else class="mt-3 flex flex-wrap gap-1.5">
            <div
              v-for="(count, type) in stats.byMediaType"
              :key="type"
              class="flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
              style="background-color: var(--color-surface-2); border-color: var(--color-border)"
            >
              <span class="font-medium">{{ formatMediaType(type) }}</span>
              <span class="font-mono-num font-bold" style="color: var(--color-status-completed)">
                {{ count }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Гистограмма оценок в фокусной панели -->
    <div class="glass-panel flex flex-col justify-between rounded-[var(--radius-xl)] p-5 sm:p-6">
      <div>
        <h2 class="font-heading text-base font-bold">Распределение оценок (1–10)</h2>
        <p class="mt-0.5 text-xs" style="color: var(--color-muted-foreground)">
          Частота выставления персональных баллов по вашей библиотеке
        </p>
      </div>

      <div class="mt-6 flex h-48 items-end gap-1 sm:gap-2">
        <div
          v-for="item in stats.scoreDistribution"
          :key="item.score"
          class="flex flex-1 flex-col items-center gap-1.5"
        >
          <span
            class="font-mono-num text-[11px] font-semibold"
            style="color: var(--color-muted-foreground)"
          >
            {{ item.count > 0 ? item.count : '' }}
          </span>
          <div class="flex h-36 w-full items-end justify-center">
            <div
              :style="{
                height: `${Math.max(item.count > 0 ? 12 : 4, Math.round((item.count / maxScoreCount) * 100))}%`,
                backgroundColor:
                  item.count > 0 ? 'var(--color-status-hold)' : 'var(--color-surface-3)',
              }"
              class="w-full max-w-[26px] rounded-t-md transition-all duration-300 ease-[var(--ease-out)]"
            ></div>
          </div>
          <span class="font-mono-num text-xs font-bold">{{ item.score }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
