<script setup>
import { Plus, Pencil } from '@lucide/vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import NumberStepper from '@/components/common/NumberStepper.vue'
import FavoriteHeartButton from '@/components/common/FavoriteHeartButton.vue'
import { formatEpisodesProgress } from '@/utils/formatters'

defineProps({
  anime: {
    type: Object,
    required: true,
  },
  entry: {
    type: Object,
    default: null,
  },
  progressPercent: {
    type: Number,
    default: 0,
  },
  busy: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['openEditor', 'stepEpisode', 'toggleFavorite'])
</script>

<template>
  <div class="mx-auto w-48 sm:w-56 md:w-full">
    <AnimePoster
      :src="anime.posterLargeUrl || anime.posterUrl"
      :title="anime.title"
      :media-type="anime.mediaType"
    />

    <div class="glass-panel mt-4 rounded-[var(--radius-lg)] p-4">
      <template v-if="!entry">
        <p class="text-xs leading-relaxed" style="color: var(--color-muted-foreground)">
          Тайтл ещё не добавлен в вашу персональную библиотеку.
        </p>
        <button
          type="button"
          class="btn-tactile mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
          style="background-color: var(--color-accent)"
          @click="emit('openEditor')"
        >
          <Plus class="h-4 w-4" />
          <span>Добавить в список</span>
        </button>
      </template>

      <template v-else>
        <div class="flex items-center justify-between gap-2">
          <StatusBadge :status="entry.status" />
          <FavoriteHeartButton
            :active="entry.isFavorite"
            :disabled="busy"
            size="sm"
            @toggle="emit('toggleFavorite')"
          />
        </div>

        <div class="mt-3 flex items-center justify-between text-xs font-medium">
          <span class="font-mono-num">
            {{ formatEpisodesProgress(entry.watchedEpisodes, anime.totalEpisodes) }} эп.
          </span>
          <span
            v-if="entry.score"
            class="font-mono-num font-bold"
            style="color: var(--color-status-hold)"
          >
            ★ {{ entry.score }}/10
          </span>
        </div>

        <div
          class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
          style="background-color: var(--color-surface-3)"
        >
          <div
            class="h-full rounded-full transition-all duration-300 ease-[var(--ease-out)]"
            :style="{ width: `${progressPercent}%`, backgroundColor: 'var(--color-accent)' }"
          ></div>
        </div>

        <div class="mt-3.5 flex items-center justify-between gap-2">
          <NumberStepper
            :model-value="entry.watchedEpisodes"
            :min="0"
            :max="anime.totalEpisodes"
            :disabled="busy"
            :editable="false"
            compact
            @step="emit('stepEpisode', $event)"
          />
          <button
            type="button"
            class="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
            style="border-color: var(--color-border)"
            @click="emit('openEditor')"
          >
            <Pencil class="h-3.5 w-3.5" />
            <span>Изм.</span>
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
