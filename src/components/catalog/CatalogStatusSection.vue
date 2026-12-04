<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { AlertTriangle, Database, KeyRound } from '@lucide/vue'
import { SEASON_OPTIONS } from '@/constants/anime'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'

const props = defineProps({
  warning: {
    type: String,
    default: '',
  },
  errorState: {
    type: Object,
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  isEmpty: {
    type: Boolean,
    default: false,
  },
  mode: {
    type: String,
    required: true,
  },
  seasonName: {
    type: String,
    default: '',
  },
  seasonYear: {
    type: Number,
    default: 0,
  },
  searchQuery: {
    type: String,
    default: '',
  },
  hasSearched: {
    type: Boolean,
    default: false,
  },
  activeFilterCount: {
    type: Number,
    default: 0,
  },
  seeding: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'switchLocal',
  'seedDemo',
  'resetFilters',
  'selectCurrentSeason',
  'openUpcomingRanking',
])

const emptyMessage = computed(() => {
  if (props.activeFilterCount > 0) {
    return 'По заданным фильтрам ничего не найдено. Попробуйте ослабить условия.'
  }
  if (props.mode === 'season') {
    const label =
      SEASON_OPTIONS.find((s) => s.value === props.seasonName)?.label || props.seasonName
    return `Сезон «${label} ${props.seasonYear}» ещё не опубликован на MyAnimeList`
  }
  if (props.mode === 'search') {
    return props.hasSearched
      ? `По запросу «${props.searchQuery.trim()}» ничего не найдено. Попробуйте уточнить название.`
      : 'Введите название аниме на русском или английском (минимум 2 символа) и нажмите «Найти».'
  }
  if (props.mode === 'local') {
    return 'В локальном кэше пока нет подходящих тайтлов.'
  }
  return 'Список пуст.'
})
</script>

<template>
  <!-- Предупреждение о фолбэке -->
  <div
    v-if="warning"
    class="flex items-start gap-3 rounded-2xl border p-4 text-sm"
    style="
      border-color: color-mix(in srgb, var(--color-status-hold) 40%, transparent);
      background-color: color-mix(in srgb, var(--color-status-hold) 10%, transparent);
    "
  >
    <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0" style="color: var(--color-status-hold)" />
    <div>
      <div class="font-semibold">Показаны сохранённые данные из локального кэша</div>
      <div class="mt-0.5 text-xs opacity-85">{{ warning }}</div>
    </div>
  </div>

  <!-- Ошибка / нет ключа -->
  <section v-if="errorState" class="glass-panel rounded-[var(--radius-xl)] p-6 sm:p-8">
    <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
        style="
          background-color: color-mix(in srgb, var(--color-status-hold) 18%, transparent);
          color: var(--color-status-hold);
        "
      >
        <KeyRound v-if="errorState.code === 'MAL_NOT_CONFIGURED'" class="h-6 w-6" />
        <AlertTriangle v-else class="h-6 w-6" />
      </div>
      <div class="flex-1">
        <h2 class="font-heading text-base font-bold">
          {{
            errorState.code === 'MAL_NOT_CONFIGURED'
              ? 'Требуется настройка MAL_CLIENT_ID'
              : 'Не удалось получить данные из MyAnimeList'
          }}
        </h2>
        <p class="mt-1 text-sm" style="color: var(--color-muted-foreground)">
          {{ errorState.message }}
        </p>
      </div>
    </div>

    <div class="mt-5 flex flex-wrap gap-3">
      <RouterLink
        to="/settings"
        class="btn-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
        style="background-color: var(--color-accent)"
      >
        <KeyRound class="h-4 w-4" />
        <span>Инструкция и настройки API</span>
      </RouterLink>
      <button
        type="button"
        class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
        style="border-color: var(--color-border)"
        @click="emit('switchLocal')"
      >
        <Database class="h-4 w-4" />
        <span>Открыть локальный кэш</span>
      </button>
      <button
        v-if="errorState.code === 'MAL_NOT_CONFIGURED'"
        type="button"
        :disabled="seeding"
        class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
        style="
          border-color: color-mix(in srgb, var(--color-accent) 40%, transparent);
          background-color: var(--color-accent-soft);
          color: var(--color-accent);
        "
        @click="emit('seedDemo')"
      >
        <span>{{ seeding ? 'Загрузка...' : 'Загрузить 8 демо-тайтлов' }}</span>
      </button>
    </div>
  </section>

  <LoadingSkeleton v-else-if="loading" :count="10" variant="grid" />

  <!-- Пустой результат -->
  <section
    v-else-if="isEmpty"
    class="rounded-[var(--radius-xl)] border border-dashed p-10 text-center"
    style="border-color: var(--color-border-strong)"
  >
    <p class="text-sm font-medium" style="color: var(--color-foreground)">
      {{ emptyMessage }}
    </p>
    <p
      v-if="mode === 'season' && activeFilterCount === 0"
      class="mx-auto mt-2 max-w-lg text-xs leading-relaxed"
      style="color: var(--color-muted-foreground)"
    >
      MyAnimeList открывает сезонные каталоги только на ближайшие 1–2 сезона вперёд. Выберите другой
      сезон или посмотрите раздел «Ожидаемые».
    </p>
    <div class="mt-4 flex flex-wrap justify-center gap-2.5">
      <button
        v-if="activeFilterCount > 0"
        type="button"
        class="btn-tactile rounded-xl px-4 py-2 text-xs font-semibold text-white"
        style="background-color: var(--color-accent)"
        @click="emit('resetFilters')"
      >
        Сбросить фильтры
      </button>
      <button
        v-if="mode === 'season' && activeFilterCount === 0"
        type="button"
        class="btn-tactile rounded-xl px-4 py-2 text-xs font-semibold text-white"
        style="background-color: var(--color-accent)"
        @click="emit('selectCurrentSeason')"
      >
        Текущий сезон
      </button>
      <button
        v-if="mode === 'season' && activeFilterCount === 0"
        type="button"
        class="btn-tactile rounded-xl border px-4 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
        style="border-color: var(--color-border)"
        @click="emit('openUpcomingRanking')"
      >
        Смотреть ожидаемые анонсы
      </button>
      <button
        v-if="mode === 'local' && !searchQuery"
        type="button"
        :disabled="seeding"
        class="btn-tactile rounded-xl border px-4 py-2 text-xs font-semibold"
        style="border-color: var(--color-border)"
        @click="emit('seedDemo')"
      >
        {{ seeding ? 'Загрузка...' : 'Загрузить демо-тайтлы' }}
      </button>
    </div>
  </section>
</template>
