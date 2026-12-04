<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Star, Plus, Pencil, Trash2 } from '@lucide/vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import FavoriteHeartButton from '@/components/common/FavoriteHeartButton.vue'
import { WATCH_STATUS_MAP } from '@/constants/anime'
import {
  calcProgressPercent,
  formatEpisodesProgress,
  formatMediaType,
  formatRelativeDateRu,
} from '@/utils/formatters'

const props = defineProps({
  entry: {
    type: Object,
    required: true,
  },
  busy: {
    type: Boolean,
    default: false,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  flat: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['increment', 'toggleFavorite', 'edit', 'delete'])

const anime = computed(() => props.entry.anime || {})
const progressPercent = computed(() =>
  calcProgressPercent(props.entry.watchedEpisodes, anime.value.totalEpisodes),
)
const canIncrement = computed(() => {
  const total = anime.value.totalEpisodes
  return total === null || total === undefined || props.entry.watchedEpisodes < total
})
const barColor = computed(
  () => WATCH_STATUS_MAP[props.entry.status]?.color || 'var(--color-accent)',
)
</script>

<template>
  <article
    :class="
      flat
        ? 'group flex gap-3 py-4 transition-colors sm:gap-4'
        : 'hover-lift group flex gap-3 rounded-[var(--radius-lg)] border p-3 sm:gap-3.5 sm:p-3.5'
    "
    :style="
      flat
        ? undefined
        : {
            backgroundColor: 'var(--color-surface-1)',
            borderColor: 'var(--color-border)',
          }
    "
  >
    <RouterLink :to="`/anime/${anime.malId}`" class="w-16 shrink-0 sm:w-22">
      <AnimePoster :src="anime.posterUrl" :title="anime.title" :media-type="anime.mediaType" />
    </RouterLink>

    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <RouterLink
            :to="`/anime/${anime.malId}`"
            class="font-heading line-clamp-2 text-sm font-semibold leading-snug transition-colors hover:text-[var(--color-accent)] sm:text-base"
            :title="
              anime.titleOriginal && anime.titleOriginal !== anime.title
                ? `${anime.title} (${anime.titleOriginal})`
                : anime.title
            "
          >
            {{ anime.title }}
          </RouterLink>

          <div
            class="mt-1.5 flex flex-wrap items-center gap-2 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <StatusBadge :status="entry.status" />
            <span>{{ formatMediaType(anime.mediaType) }}</span>
            <span v-if="anime.meanScore" class="font-mono-num hidden sm:inline">
              MAL {{ anime.meanScore.toFixed(1) }}
            </span>
            <span
              v-if="entry.score"
              class="font-mono-num inline-flex items-center gap-1 font-semibold"
              style="color: var(--color-status-hold)"
            >
              <Star class="h-3.5 w-3.5 fill-current" />
              {{ entry.score }}/10
            </span>
          </div>
        </div>

        <FavoriteHeartButton
          :active="entry.isFavorite"
          :disabled="busy"
          size="sm"
          @toggle="emit('toggleFavorite', entry)"
        />
      </div>

      <p
        v-if="!compact && entry.notes"
        class="mt-2 line-clamp-2 text-xs leading-relaxed"
        style="color: var(--color-muted-foreground)"
      >
        {{ entry.notes }}
      </p>

      <div v-if="!compact && anime.genres?.length" class="mt-2 flex flex-wrap gap-1">
        <span
          v-for="g in anime.genres.slice(0, 4)"
          :key="g.id"
          class="rounded px-1.5 py-0.5 text-[11px]"
          style="background-color: var(--color-surface-2); color: var(--color-muted-foreground)"
        >
          {{ g.name }}
        </span>
      </div>

      <!-- Прогресс и управление -->
      <div class="mt-auto pt-3">
        <div class="mb-1.5 flex items-center justify-between text-xs">
          <span class="font-mono-num font-medium">
            {{ formatEpisodesProgress(entry.watchedEpisodes, anime.totalEpisodes) }} эп.
          </span>
          <span class="font-mono-num text-[11px]" style="color: var(--color-muted-foreground)">
            {{ formatRelativeDateRu(entry.updatedAt) }}
          </span>
        </div>

        <div
          class="h-1.5 w-full overflow-hidden rounded-full"
          style="background-color: var(--color-surface-3)"
        >
          <div
            class="h-full rounded-full transition-all duration-300 ease-[var(--ease-out)]"
            :style="{ width: `${progressPercent}%`, backgroundColor: barColor }"
          ></div>
        </div>

        <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            :disabled="busy || !canIncrement"
            class="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            style="background-color: var(--color-accent)"
            @click="emit('increment', entry)"
          >
            <Plus class="h-3.5 w-3.5" />
            <span>1 серия</span>
          </button>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="busy"
              class="btn-tactile inline-flex min-h-[34px] items-center gap-1 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--color-surface-2)]"
              style="border-color: var(--color-border); color: var(--color-foreground)"
              @click="emit('edit', entry)"
            >
              <Pencil class="h-3.5 w-3.5" />
              <span class="hidden sm:inline">Изменить</span>
            </button>
            <button
              v-if="!compact"
              type="button"
              :disabled="busy"
              class="btn-tactile flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-destructive)]"
              style="color: var(--color-muted-foreground)"
              title="Удалить из библиотеки"
              @click="emit('delete', entry)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>
