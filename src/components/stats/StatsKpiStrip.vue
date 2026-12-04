<script setup>
import { Tv, Clock, Star, Heart, Layers } from '@lucide/vue'

defineProps({
  stats: {
    type: Object,
    required: true,
  },
  unlockedCount: {
    type: Number,
    default: 0,
  },
  achievementsCount: {
    type: Number,
    default: 0,
  },
})
</script>

<template>
  <section
    class="grid grid-cols-2 divide-y border-t border-b sm:grid-cols-5 sm:divide-x sm:divide-y-0"
    style="border-color: var(--color-border)"
  >
    <div class="py-4 sm:pr-5" style="border-color: var(--color-border)">
      <div class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
        <Layers class="h-3.5 w-3.5" style="color: var(--color-accent)" />
        <span>Всего в списке</span>
      </div>
      <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.totalEntries }}</div>
      <div class="font-mono-num mt-0.5 text-[11px]" style="color: var(--color-muted-foreground)">
        кэш БД: {{ stats.cacheCount }}
      </div>
    </div>

    <div class="py-4 sm:px-5" style="border-color: var(--color-border)">
      <div class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
        <Tv class="h-3.5 w-3.5" style="color: var(--color-status-planned)" />
        <span>Серий просмотрено</span>
      </div>
      <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.totalEpisodesWatched }}</div>
      <div class="mt-0.5 text-[11px]" style="color: var(--color-muted-foreground)">суммарно</div>
    </div>

    <div class="py-4 sm:px-5" style="border-color: var(--color-border)">
      <div class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
        <Clock class="h-3.5 w-3.5" style="color: var(--color-status-completed)" />
        <span>Время просмотра</span>
      </div>
      <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.estimatedHoursWatched }} ч</div>
      <div class="font-mono-num mt-0.5 text-[11px]" style="color: var(--color-muted-foreground)">
        ≈ {{ (stats.estimatedHoursWatched / 24).toFixed(1) }} дн.
      </div>
    </div>

    <div class="py-4 sm:px-5" style="border-color: var(--color-border)">
      <div class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
        <Star class="h-3.5 w-3.5" style="color: var(--color-status-hold)" />
        <span>Средняя оценка</span>
      </div>
      <div class="font-mono-num mt-2 text-2xl font-bold">
        {{ stats.averageUserScore !== null ? stats.averageUserScore : '—' }}
      </div>
      <div class="font-mono-num mt-0.5 text-[11px]" style="color: var(--color-muted-foreground)">
        оценено: {{ stats.ratedCount }}
      </div>
    </div>

    <div class="col-span-2 py-4 sm:col-span-1 sm:pl-5" style="border-color: var(--color-border)">
      <div class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
        <Heart class="h-3.5 w-3.5" style="color: var(--color-accent)" />
        <span>Избранное</span>
      </div>
      <div class="font-mono-num mt-2 text-2xl font-bold">{{ stats.favoritesCount }}</div>
      <div class="font-mono-num mt-0.5 text-[11px]" style="color: var(--color-muted-foreground)">
        ачивок: {{ unlockedCount }}/{{ achievementsCount }}
      </div>
    </div>
  </section>
</template>
