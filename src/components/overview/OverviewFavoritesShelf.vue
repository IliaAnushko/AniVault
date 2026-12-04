<script setup>
import { RouterLink } from 'vue-router'
import { Heart, ArrowRight } from '@lucide/vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import { formatEpisodesProgress } from '@/utils/formatters'

defineProps({
  entries: {
    type: Array,
    default: () => [],
  },
})
</script>

<template>
  <section class="border-t pt-8" style="border-color: var(--color-border)">
    <div class="mb-5 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Heart class="h-4 w-4 fill-current" style="color: var(--color-accent)" />
        <h2 class="font-heading text-lg font-bold">Избранные тайтлы</h2>
        <span
          class="font-mono-num text-xs font-semibold"
          style="color: var(--color-muted-foreground)"
        >
          {{ entries.length }}
        </span>
      </div>
      <RouterLink
        to="/library?favorite=true"
        class="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
        style="color: var(--color-accent)"
      >
        <span>Все избранные</span>
        <ArrowRight class="h-3.5 w-3.5" />
      </RouterLink>
    </div>

    <p v-if="entries.length === 0" class="text-sm" style="color: var(--color-muted-foreground)">
      Отмечайте понравившиеся тайтлы сердечком, чтобы собрать личную полку избранного.
    </p>

    <div
      v-else
      class="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6 2xl:grid-cols-8"
    >
      <RouterLink
        v-for="entry in entries.slice(0, 8)"
        :key="entry.id"
        :to="`/anime/${entry.anime.malId}`"
        class="hover-lift group rounded-[var(--radius-lg)] border p-2.5"
        style="background-color: var(--color-surface-1); border-color: var(--color-border)"
      >
        <AnimePoster
          :src="entry.anime.posterUrl"
          :title="entry.anime.title"
          :media-type="entry.anime.mediaType"
        />
        <div class="font-heading mt-2.5 line-clamp-2 text-xs font-semibold">
          {{ entry.anime.title }}
        </div>
        <div
          class="font-mono-num mt-1 flex items-center justify-between text-[11px]"
          style="color: var(--color-muted-foreground)"
        >
          <span>{{ entry.score ? `★ ${entry.score}/10` : 'Без оценки' }}</span>
          <span>
            {{ formatEpisodesProgress(entry.watchedEpisodes, entry.anime.totalEpisodes) }}
          </span>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
