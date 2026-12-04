<script setup>
import { Star, Calendar, Tv, Building2, Clock } from '@lucide/vue'
import { formatAiringStatus, formatDateRu, formatMediaType } from '@/utils/formatters'

defineProps({
  anime: {
    type: Object,
    required: true,
  },
  entry: {
    type: Object,
    default: null,
  },
})
</script>

<template>
  <div class="min-w-0 space-y-6">
    <div>
      <div class="flex flex-wrap items-center gap-2">
        <span
          v-if="anime.meanScore"
          class="font-mono-num inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold"
          style="
            background-color: color-mix(in srgb, var(--color-status-hold) 15%, transparent);
            color: var(--color-status-hold);
          "
        >
          <Star class="h-3.5 w-3.5 fill-current" />
          MAL {{ anime.meanScore.toFixed(2) }}
        </span>
        <span
          v-if="anime.rank"
          class="font-mono-num rounded-md px-2.5 py-1 text-xs font-semibold"
          style="background-color: var(--color-surface-2)"
        >
          Ранг #{{ anime.rank }}
        </span>
        <span
          class="rounded-md px-2.5 py-1 text-xs font-semibold"
          style="background-color: var(--color-surface-2)"
        >
          {{ formatAiringStatus(anime.airingStatus) }}
        </span>
      </div>

      <h1 class="font-heading mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
        {{ anime.title }}
      </h1>
      <p
        v-if="anime.titleOriginal && anime.titleOriginal !== anime.title"
        class="mt-1.5 text-sm font-medium"
        style="color: var(--color-muted-foreground)"
      >
        {{ anime.titleOriginal }}
      </p>
      <p
        v-if="
          anime.titleEn && anime.titleEn !== anime.title && anime.titleEn !== anime.titleOriginal
        "
        class="mt-0.5 text-sm"
        style="color: var(--color-muted-foreground)"
      >
        {{ anime.titleEn }}
      </p>
      <p v-if="anime.titleJa" class="mt-0.5 text-xs" style="color: var(--color-muted-foreground)">
        {{ anime.titleJa }}
      </p>
    </div>

    <!-- Характеристики на разделителях border-t / border-b -->
    <dl
      class="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-b py-4 sm:grid-cols-4"
      style="border-color: var(--color-border)"
    >
      <div>
        <dt class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
          <Tv class="h-3.5 w-3.5" />
          <span>Формат</span>
        </dt>
        <dd class="mt-1 text-sm font-semibold">{{ formatMediaType(anime.mediaType) }}</dd>
      </div>

      <div>
        <dt class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
          <Clock class="h-3.5 w-3.5" />
          <span>Эпизоды</span>
        </dt>
        <dd class="font-mono-num mt-1 text-sm font-semibold">
          {{ anime.totalEpisodes ?? 'Онгоинг' }}
          <span
            v-if="anime.averageEpisodeDuration"
            class="text-xs font-normal"
            style="color: var(--color-muted-foreground)"
          >
            (~{{ Math.round(anime.averageEpisodeDuration / 60) }} мин)
          </span>
        </dd>
      </div>

      <div>
        <dt class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
          <Calendar class="h-3.5 w-3.5" />
          <span>Даты выхода</span>
        </dt>
        <dd class="font-mono-num mt-1 text-sm font-semibold">
          {{ anime.startDate || '—' }}
        </dd>
      </div>

      <div>
        <dt class="flex items-center gap-1.5 text-xs" style="color: var(--color-muted-foreground)">
          <Building2 class="h-3.5 w-3.5" />
          <span>Студии</span>
        </dt>
        <dd class="mt-1 truncate text-sm font-semibold">
          {{ anime.studios?.map((s) => s.name).join(', ') || '—' }}
        </dd>
      </div>
    </dl>

    <!-- Жанры -->
    <div v-if="anime.genres?.length">
      <h2 class="text-xs font-semibold" style="color: var(--color-muted-foreground)">Жанры</h2>
      <div class="mt-2 flex flex-wrap gap-1.5">
        <span
          v-for="genre in anime.genres"
          :key="genre.id"
          class="rounded-md border px-2.5 py-1 text-xs font-medium"
          style="background-color: var(--color-surface-2); border-color: var(--color-border)"
        >
          {{ genre.name }}
        </span>
      </div>
    </div>

    <!-- Синопсис и заметки (на 2K — асимметричный сплит) -->
    <div class="grid grid-cols-1 gap-6 2xl:grid-cols-[1.35fr_1fr] 2xl:gap-10">
      <div>
        <h2 class="text-xs font-semibold" style="color: var(--color-muted-foreground)">Описание</h2>
        <p class="mt-2 max-w-[68ch] whitespace-pre-line text-sm leading-relaxed">
          {{ anime.synopsis || 'Описание отсутствует.' }}
        </p>
      </div>

      <div class="space-y-4">
        <div v-if="entry?.notes" class="border-l-2 pl-4" style="border-color: var(--color-accent)">
          <div class="text-xs font-semibold" style="color: var(--color-accent)">Личная заметка</div>
          <p class="mt-1 max-w-[65ch] whitespace-pre-line text-sm leading-relaxed">
            {{ entry.notes }}
          </p>
          <div
            class="font-mono-num mt-2 flex flex-wrap gap-4 text-xs"
            style="color: var(--color-muted-foreground)"
          >
            <span>Начато: {{ formatDateRu(entry.startedAt) }}</span>
            <span>Завершено: {{ formatDateRu(entry.finishedAt) }}</span>
          </div>
        </div>

        <div class="font-mono-num text-[11px]" style="color: var(--color-muted-foreground)">
          Кэш обновлён: {{ formatDateRu(anime.cachedAt) }}
        </div>
      </div>
    </div>
  </div>
</template>
