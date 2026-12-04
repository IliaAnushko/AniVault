<script setup>
import { BookOpen } from '@lucide/vue'
import { WATCH_STATUSES } from '@/constants/anime'
</script>

<template>
  <div
    class="border-t pt-6 lg:col-span-2 2xl:col-span-1 2xl:border-t-0 2xl:border-l 2xl:pt-0 2xl:pl-8"
    style="border-color: var(--color-border)"
  >
    <div class="flex items-center gap-2.5">
      <BookOpen class="h-5 w-5 shrink-0" style="color: var(--color-status-planned)" />
      <h2 class="font-heading text-base font-bold">Справка по работе с AniVault</h2>
    </div>

    <div class="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 2xl:grid-cols-1">
      <div>
        <h3 class="text-xs font-semibold" style="color: var(--color-muted-foreground)">
          Статусы просмотра
        </h3>
        <ul class="mt-2.5 space-y-2 text-xs">
          <li v-for="s in WATCH_STATUSES" :key="s.value" class="flex items-center gap-2">
            <span
              :style="{ backgroundColor: s.color }"
              class="h-2 w-2 shrink-0 rounded-full"
            ></span>
            <strong>{{ s.label }}</strong>
            <span class="font-mono-num" style="color: var(--color-muted-foreground)">
              ({{ s.value }})
            </span>
          </li>
        </ul>
      </div>

      <div
        class="space-y-2 text-xs leading-relaxed break-words"
        style="color: var(--color-muted-foreground)"
      >
        <h3 class="font-semibold" style="color: var(--color-foreground)">
          Автоматизация, фильтры и кэширование
        </h3>
        <p>
          • При увеличении счётчика серий до известного максимума запись автоматически переходит в
          статус <strong>«Просмотрено»</strong> с фиксацией даты завершения.
        </p>
        <p>
          • Метаданные MyAnimeList кэшируются локально в SQLite — библиотека и фильтрация по кэшу
          работают даже без интернета.
        </p>
        <p>
          • Резервная копия JSON включает массив <code>entries</code> с полями <code>malId</code>,
          <code>status</code>, <code>watchedEpisodes</code>, <code>score</code>,
          <code>isFavorite</code>, <code>notes</code> и вложенными метаданными <code>anime</code>.
        </p>
      </div>
    </div>
  </div>
</template>
