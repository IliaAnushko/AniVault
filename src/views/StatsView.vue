<script setup>
import { computed, onMounted, ref } from 'vue'
import { Tv, Clock, Star, Heart, Trophy, Check, Lock, Layers } from '@lucide/vue'
import { api } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import { ACHIEVEMENT_CATEGORIES, WATCH_STATUSES } from '@/constants/anime'
import { formatDateRu, formatMediaType } from '@/utils/formatters'
import SegmentedControl from '@/components/common/SegmentedControl.vue'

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

const unlockedCount = computed(() => achievements.value.filter((a) => Boolean(a.unlockedAt)).length)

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
      <!-- Полоса KPI без коробочной перегрузки (разделители border-t / border-b / divide-x) -->
      <section
        class="grid grid-cols-2 divide-y border-t border-b sm:grid-cols-5 sm:divide-x sm:divide-y-0"
        style="border-color: var(--color-border)"
      >
        <div class="py-4 sm:pr-5" style="border-color: var(--color-border)">
          <div
            class="flex items-center gap-1.5 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <Layers class="h-3.5 w-3.5" style="color: var(--color-accent)" />
            <span>Всего в списке</span>
          </div>
          <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.totalEntries }}</div>
          <div
            class="font-mono-num mt-0.5 text-[11px]"
            style="color: var(--color-muted-foreground)"
          >
            кэш БД: {{ stats.cacheCount }}
          </div>
        </div>

        <div class="py-4 sm:px-5" style="border-color: var(--color-border)">
          <div
            class="flex items-center gap-1.5 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <Tv class="h-3.5 w-3.5" style="color: var(--color-status-planned)" />
            <span>Серий просмотрено</span>
          </div>
          <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.totalEpisodesWatched }}</div>
          <div class="mt-0.5 text-[11px]" style="color: var(--color-muted-foreground)">
            суммарно
          </div>
        </div>

        <div class="py-4 sm:px-5" style="border-color: var(--color-border)">
          <div
            class="flex items-center gap-1.5 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <Clock class="h-3.5 w-3.5" style="color: var(--color-status-completed)" />
            <span>Время просмотра</span>
          </div>
          <div class="font-mono-num mt-2 text-2xl font-bold">
            {{ stats.estimatedHoursWatched }} ч
          </div>
          <div
            class="font-mono-num mt-0.5 text-[11px]"
            style="color: var(--color-muted-foreground)"
          >
            ≈ {{ (stats.estimatedHoursWatched / 24).toFixed(1) }} дн.
          </div>
        </div>

        <div class="py-4 sm:px-5" style="border-color: var(--color-border)">
          <div
            class="flex items-center gap-1.5 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <Star class="h-3.5 w-3.5" style="color: var(--color-status-hold)" />
            <span>Средняя оценка</span>
          </div>
          <div class="font-mono-num mt-2 text-2xl font-bold">
            {{ stats.averageUserScore !== null ? stats.averageUserScore : '—' }}
          </div>
          <div
            class="font-mono-num mt-0.5 text-[11px]"
            style="color: var(--color-muted-foreground)"
          >
            оценено: {{ stats.ratedCount }}
          </div>
        </div>

        <div
          class="col-span-2 py-4 sm:col-span-1 sm:pl-5"
          style="border-color: var(--color-border)"
        >
          <div
            class="flex items-center gap-1.5 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <Heart class="h-3.5 w-3.5" style="color: var(--color-accent)" />
            <span>Избранное</span>
          </div>
          <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.favoritesCount }}</div>
          <div
            class="font-mono-num mt-0.5 text-[11px]"
            style="color: var(--color-muted-foreground)"
          >
            ачивок: {{ unlockedCount }}/{{ achievements.length }}
          </div>
        </div>
      </section>

      <!-- Асимметричный сплит (до 2K) -->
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
                  style="
                    background-color: var(--color-surface-2);
                    border-color: var(--color-border);
                  "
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
                  style="
                    background-color: var(--color-surface-2);
                    border-color: var(--color-border);
                  "
                >
                  <span class="font-medium">{{ formatMediaType(type) }}</span>
                  <span
                    class="font-mono-num font-bold"
                    style="color: var(--color-status-completed)"
                  >
                    {{ count }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Гистограмма оценок в фокусной панели -->
        <div
          class="glass-panel flex flex-col justify-between rounded-[var(--radius-xl)] p-5 sm:p-6"
        >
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

      <!-- Достижения (без 3-колоночной шаблонной сетки — 2 колонки с разделителями) -->
      <section class="border-t pt-8" style="border-color: var(--color-border)">
        <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div class="flex items-center gap-2.5">
            <Trophy class="h-5 w-5" style="color: var(--color-status-hold)" />
            <div>
              <h2 class="font-heading text-lg font-bold">Достижения</h2>
              <p class="font-mono-num text-xs" style="color: var(--color-muted-foreground)">
                Открыто {{ unlockedCount }} из {{ achievements.length }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <SegmentedControl
              v-model="activeCategory"
              :options="categoryOptions"
              aria-label="Категории достижений"
              size="sm"
            />

            <select
              v-model="achievementStateFilter"
              aria-label="Статус достижений"
              class="h-10 w-full rounded-xl border px-3 text-xs font-semibold focus:outline-none sm:w-auto"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option value="all">Все статусы</option>
              <option value="unlocked">Открытые</option>
              <option value="locked">В процессе</option>
            </select>
          </div>
        </div>

        <div class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
          <div
            v-for="ach in filteredAchievements"
            :key="ach.code"
            :style="
              ach.unlockedAt
                ? {
                    backgroundColor:
                      'color-mix(in srgb, var(--color-status-hold) 8%, var(--color-surface-1))',
                    borderColor: 'color-mix(in srgb, var(--color-status-hold) 40%, transparent)',
                  }
                : {
                    backgroundColor: 'var(--color-surface-1)',
                    borderColor: 'var(--color-border)',
                  }
            "
            class="flex flex-col justify-between rounded-[var(--radius-lg)] border p-4 transition-colors"
          >
            <div class="flex items-start gap-3">
              <div
                :style="
                  ach.unlockedAt
                    ? { backgroundColor: 'var(--color-status-hold)', color: '#ffffff' }
                    : {
                        backgroundColor: 'var(--color-surface-2)',
                        color: 'var(--color-muted-foreground)',
                      }
                "
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              >
                <Check v-if="ach.unlockedAt" class="h-4 w-4" />
                <Lock v-else class="h-4 w-4" />
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="font-heading text-sm font-bold">{{ ach.title }}</div>
                  <span class="text-[11px]" style="color: var(--color-muted-foreground)">
                    {{ ACHIEVEMENT_CATEGORIES[ach.category] || ach.category }}
                  </span>
                </div>
                <p
                  class="mt-1 text-xs leading-relaxed"
                  style="color: var(--color-muted-foreground)"
                >
                  {{ ach.description }}
                </p>
              </div>
            </div>

            <div class="mt-4">
              <div class="mb-1.5 flex items-center justify-between text-[11px] font-semibold">
                <span class="font-mono-num">
                  {{ Math.min(ach.currentValue, ach.targetValue) }} / {{ ach.targetValue }}
                </span>
                <span
                  v-if="ach.unlockedAt"
                  class="font-mono-num"
                  style="color: var(--color-status-hold)"
                >
                  Открыто {{ formatDateRu(ach.unlockedAt) }}
                </span>
                <span v-else class="font-mono-num" style="color: var(--color-muted-foreground)">
                  {{ achievementPercent(ach) }}%
                </span>
              </div>
              <div
                class="h-1.5 w-full overflow-hidden rounded-full"
                style="background-color: var(--color-surface-3)"
              >
                <div
                  class="h-full rounded-full transition-all duration-300 ease-[var(--ease-out)]"
                  :style="{
                    width: `${achievementPercent(ach)}%`,
                    backgroundColor: ach.unlockedAt
                      ? 'var(--color-status-hold)'
                      : 'var(--color-accent)',
                  }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
