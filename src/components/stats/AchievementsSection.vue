<script setup>
import { Trophy, Check, Lock } from '@lucide/vue'
import { ACHIEVEMENT_CATEGORIES } from '@/constants/anime'
import { formatDateRu } from '@/utils/formatters'
import SegmentedControl from '@/components/common/SegmentedControl.vue'

defineProps({
  achievements: {
    type: Array,
    default: () => [],
  },
  filteredAchievements: {
    type: Array,
    default: () => [],
  },
  unlockedCount: {
    type: Number,
    default: 0,
  },
  categoryOptions: {
    type: Array,
    required: true,
  },
  achievementPercent: {
    type: Function,
    required: true,
  },
})

const activeCategory = defineModel('activeCategory', { type: String, default: 'all' })
const achievementStateFilter = defineModel('stateFilter', { type: String, default: 'all' })
</script>

<template>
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
            <p class="mt-1 text-xs leading-relaxed" style="color: var(--color-muted-foreground)">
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
