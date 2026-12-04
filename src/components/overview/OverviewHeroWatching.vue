<script setup>
import { RouterLink } from 'vue-router'
import { Play, ArrowRight, Star, Pencil } from '@lucide/vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import NumberStepper from '@/components/common/NumberStepper.vue'
import FavoriteHeartButton from '@/components/common/FavoriteHeartButton.vue'
import WatchEntryCard from '@/components/anime/WatchEntryCard.vue'
import { calcProgressPercent, formatEpisodesProgress, formatMediaType } from '@/utils/formatters'

defineProps({
  totalWatching: {
    type: Number,
    default: 0,
  },
  leadWatching: {
    type: Object,
    default: null,
  },
  restWatching: {
    type: Array,
    default: () => [],
  },
  busyIds: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['increment', 'toggleFavorite', 'edit'])
</script>

<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Play class="h-4 w-4" style="color: var(--color-accent)" />
        <h2 class="font-heading text-lg font-bold">Смотрю сейчас</h2>
        <span
          class="font-mono-num rounded-md px-2 py-0.5 text-xs font-semibold"
          style="background-color: var(--color-accent-soft); color: var(--color-accent)"
        >
          {{ totalWatching }}
        </span>
      </div>
      <RouterLink
        to="/library?status=watching"
        class="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
        style="color: var(--color-accent)"
      >
        <span>Все активные</span>
        <ArrowRight class="h-3.5 w-3.5" />
      </RouterLink>
    </div>

    <div
      v-if="!leadWatching"
      class="border-t py-6 text-sm"
      style="border-color: var(--color-border); color: var(--color-muted-foreground)"
    >
      Нет активных тайтлов в статусе «Смотрю». Выберите что-нибудь из раздела «В планах» или
      каталога.
    </div>

    <template v-else>
      <!-- Фокусная Liquid Glass карточка первого активного тайтла -->
      <div class="glass-panel rounded-[var(--radius-xl)] p-4 sm:p-5">
        <div class="flex flex-col gap-4 sm:flex-row sm:gap-5">
          <RouterLink
            :to="`/anime/${leadWatching.anime.malId}`"
            class="mx-auto w-36 shrink-0 sm:mx-0 sm:w-36 lg:w-40"
          >
            <AnimePoster
              :src="leadWatching.anime.posterLargeUrl || leadWatching.anime.posterUrl"
              :title="leadWatching.anime.title"
              :media-type="leadWatching.anime.mediaType"
            />
          </RouterLink>

          <div class="flex min-w-0 flex-1 flex-col">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <StatusBadge :status="leadWatching.status" />
                  <span class="text-xs" style="color: var(--color-muted-foreground)">
                    {{ formatMediaType(leadWatching.anime.mediaType) }}
                  </span>
                </div>
                <RouterLink
                  :to="`/anime/${leadWatching.anime.malId}`"
                  class="font-heading mt-2 block text-xl font-bold leading-snug transition-colors hover:text-[var(--color-accent)]"
                >
                  {{ leadWatching.anime.title }}
                </RouterLink>
              </div>

              <FavoriteHeartButton
                :active="leadWatching.isFavorite"
                :disabled="busyIds.has(leadWatching.id)"
                @toggle="emit('toggleFavorite', leadWatching)"
              />
            </div>

            <p
              v-if="leadWatching.notes"
              class="mt-2.5 line-clamp-2 text-xs leading-relaxed"
              style="color: var(--color-muted-foreground)"
            >
              {{ leadWatching.notes }}
            </p>

            <div class="mt-auto pt-4">
              <div class="mb-2 flex items-center justify-between text-xs">
                <span class="font-mono-num font-semibold">
                  Эпизоды:
                  {{
                    formatEpisodesProgress(
                      leadWatching.watchedEpisodes,
                      leadWatching.anime.totalEpisodes,
                    )
                  }}
                </span>
                <span
                  v-if="leadWatching.score"
                  class="font-mono-num inline-flex items-center gap-1 font-semibold"
                  style="color: var(--color-status-hold)"
                >
                  <Star class="h-3.5 w-3.5 fill-current" />
                  {{ leadWatching.score }}/10
                </span>
              </div>

              <div
                class="h-2 w-full overflow-hidden rounded-full"
                style="background-color: var(--color-surface-3)"
              >
                <div
                  class="h-full rounded-full transition-all duration-300 ease-[var(--ease-out)]"
                  :style="{
                    width: `${calcProgressPercent(leadWatching.watchedEpisodes, leadWatching.anime.totalEpisodes)}%`,
                    backgroundColor: 'var(--color-status-watching)',
                  }"
                ></div>
              </div>

              <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
                <NumberStepper
                  :model-value="leadWatching.watchedEpisodes"
                  :min="0"
                  :max="leadWatching.anime.totalEpisodes"
                  :disabled="busyIds.has(leadWatching.id)"
                  :editable="false"
                  @step="(delta) => emit('increment', leadWatching, delta)"
                />

                <button
                  type="button"
                  class="btn-tactile inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
                  style="border-color: var(--color-border)"
                  @click="emit('edit', leadWatching)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                  <span>Редактировать</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Остальные активные тайтлы: на 2K в 2 аккуратные колонки -->
      <div
        v-if="restWatching.length > 0"
        class="grid grid-cols-1 divide-y border-t border-b 2xl:grid-cols-2 2xl:gap-x-8"
        style="border-color: var(--color-border)"
      >
        <WatchEntryCard
          v-for="entry in restWatching"
          :key="entry.id"
          :entry="entry"
          :busy="busyIds.has(entry.id)"
          compact
          flat
          @increment="(item) => emit('increment', item, 1)"
          @toggle-favorite="emit('toggleFavorite', $event)"
          @edit="emit('edit', $event)"
        />
      </div>
    </template>
  </div>
</template>
