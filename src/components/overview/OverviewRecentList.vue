<script setup>
import { RouterLink } from 'vue-router'
import { Clock } from '@lucide/vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { formatEpisodesProgress, formatRelativeDateRu } from '@/utils/formatters'

defineProps({
  entries: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['edit'])
</script>

<template>
  <aside class="space-y-4">
    <div class="flex items-center gap-2">
      <Clock class="h-4 w-4" style="color: var(--color-muted-foreground)" />
      <h2 class="font-heading text-lg font-bold">Недавние обновления</h2>
    </div>

    <div class="divide-y border-t border-b" style="border-color: var(--color-border)">
      <div
        v-for="entry in entries"
        :key="entry.id"
        class="flex items-center justify-between gap-3 py-3"
        style="border-color: var(--color-border)"
      >
        <div class="flex min-w-0 flex-1 items-center gap-3">
          <RouterLink :to="`/anime/${entry.anime.malId}`" class="w-10 shrink-0">
            <AnimePoster
              :src="entry.anime.posterUrl"
              :title="entry.anime.title"
              :media-type="entry.anime.mediaType"
            />
          </RouterLink>
          <div class="min-w-0">
            <RouterLink
              :to="`/anime/${entry.anime.malId}`"
              class="font-heading block truncate text-sm font-semibold hover:text-[var(--color-accent)]"
            >
              {{ entry.anime.title }}
            </RouterLink>
            <div
              class="mt-1 flex flex-wrap items-center gap-2 text-[11px]"
              style="color: var(--color-muted-foreground)"
            >
              <StatusBadge :status="entry.status" compact />
              <span class="font-mono-num">
                {{ formatEpisodesProgress(entry.watchedEpisodes, entry.anime.totalEpisodes) }}
              </span>
              <span class="font-mono-num">• {{ formatRelativeDateRu(entry.updatedAt) }}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="btn-tactile rounded-lg border px-2.5 py-1 text-xs font-medium hover:bg-[var(--color-surface-2)]"
          style="border-color: var(--color-border)"
          @click="emit('edit', entry)"
        >
          Изм.
        </button>
      </div>
    </div>
  </aside>
</template>
