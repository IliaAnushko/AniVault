<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Star, Plus, Check, Heart } from '@lucide/vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { formatMediaType } from '@/utils/formatters'

const props = defineProps({
  anime: {
    type: Object,
    required: true,
  },
  busy: {
    type: Boolean,
    default: false,
  },
  index: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['quickAdd', 'edit'])

const entry = computed(() => props.anime.watchEntry || null)
</script>

<template>
  <article
    :style="{ '--stagger-index': index }"
    class="stagger-item hover-lift group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border p-2.5"
    style="background-color: var(--color-surface-1); border-color: var(--color-border)"
  >
    <RouterLink :to="`/anime/${anime.malId}`" class="relative block">
      <AnimePoster
        :src="anime.posterUrl || anime.posterLargeUrl"
        :title="anime.title"
        :media-type="anime.mediaType"
      />

      <!-- Рейтинг MAL -->
      <div
        v-if="anime.meanScore"
        class="font-mono-num absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-xs"
      >
        <Star class="h-3 w-3 fill-amber-400 text-amber-400" />
        <span>{{ anime.meanScore.toFixed(2) }}</span>
      </div>

      <!-- Избранное -->
      <div
        v-if="entry?.isFavorite"
        class="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-md text-white shadow"
        style="background-color: var(--color-accent)"
        title="В избранном"
      >
        <Heart class="h-3 w-3 fill-current" />
      </div>

      <!-- Статус -->
      <div v-if="entry" class="absolute bottom-2 left-2">
        <StatusBadge :status="entry.status" compact />
      </div>
    </RouterLink>

    <div class="flex flex-1 flex-col px-1 pt-3 pb-1">
      <RouterLink
        :to="`/anime/${anime.malId}`"
        class="font-heading line-clamp-2 text-sm font-semibold leading-snug transition-colors group-hover:text-[var(--color-accent)]"
        :title="
          anime.titleOriginal && anime.titleOriginal !== anime.title
            ? `${anime.title} (${anime.titleOriginal})`
            : anime.title
        "
      >
        {{ anime.title }}
      </RouterLink>

      <div
        class="font-mono-num mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]"
        style="color: var(--color-muted-foreground)"
      >
        <span>{{ formatMediaType(anime.mediaType) }}</span>
        <span>•</span>
        <span>{{ anime.totalEpisodes ? `${anime.totalEpisodes} эп.` : '? эп.' }}</span>
      </div>

      <div v-if="anime.genres?.length" class="mt-2 flex flex-wrap gap-1">
        <span
          v-for="genre in anime.genres.slice(0, 2)"
          :key="genre.id"
          class="rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px]"
          style="background-color: var(--color-surface-2); color: var(--color-muted-foreground)"
        >
          {{ genre.name }}
        </span>
      </div>

      <div class="mt-auto pt-3">
        <button
          v-if="!entry"
          type="button"
          :disabled="busy"
          class="btn-tactile flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          style="background-color: var(--color-accent)"
          @click="emit('quickAdd', anime)"
        >
          <Plus class="h-3.5 w-3.5" />
          <span>{{ busy ? 'Добавление...' : 'В список' }}</span>
        </button>
        <button
          v-else
          type="button"
          class="btn-tactile flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-2 text-xs font-semibold hover:bg-[var(--color-surface-3)]"
          style="
            background-color: var(--color-surface-2);
            border-color: var(--color-border);
            color: var(--color-foreground);
          "
          @click="emit('edit', anime)"
        >
          <Check class="h-3.5 w-3.5" style="color: var(--color-status-completed)" />
          <span class="font-mono-num">
            {{ entry.watchedEpisodes }}/{{ anime.totalEpisodes || '?' }}
          </span>
        </button>
      </div>
    </div>
  </article>
</template>
