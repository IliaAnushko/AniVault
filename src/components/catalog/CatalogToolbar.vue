<script setup>
import { Search, RefreshCw, SlidersHorizontal, ArrowUpDown } from '@lucide/vue'
import {
  AIRING_STATUS_OPTIONS,
  CATALOG_IN_LIBRARY_OPTIONS,
  CATALOG_MIN_SCORE_OPTIONS,
  CATALOG_SORT_OPTIONS,
  EPISODE_BUCKET_OPTIONS,
  RANKING_TYPES,
  SEASON_OPTIONS,
} from '@/constants/anime'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import FacetMultiSelect from '@/components/common/FacetMultiSelect.vue'
import ActiveFilterChips from '@/components/common/ActiveFilterChips.vue'

defineProps({
  mode: {
    type: String,
    required: true,
  },
  tabs: {
    type: Array,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  activeFilterCount: {
    type: Number,
    default: 0,
  },
  yearOptions: {
    type: Array,
    required: true,
  },
  facets: {
    type: Object,
    default: () => ({ genres: [], studios: [], mediaTypes: [] }),
  },
  mediaTypeFacetOptions: {
    type: Array,
    default: () => [],
  },
  activeChips: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['changeMode', 'refresh', 'submitSearch', 'resetFilters', 'toggleOrder'])

const filtersOpen = defineModel('filtersOpen', { type: Boolean, default: true })
const rankingType = defineModel('rankingType', { type: String, default: 'all' })
const seasonYear = defineModel('seasonYear', { type: Number, required: true })
const seasonName = defineModel('seasonName', { type: String, required: true })
const searchQuery = defineModel('searchQuery', { type: String, default: '' })
const selectedGenreIds = defineModel('selectedGenreIds', { type: Array, default: () => [] })
const selectedMediaTypes = defineModel('selectedMediaTypes', { type: Array, default: () => [] })
const airingStatus = defineModel('airingStatus', { type: String, default: 'all' })
const minScore = defineModel('minScore', { type: Number, default: 0 })
const episodesRange = defineModel('episodesRange', { type: String, default: 'all' })
const inLibrary = defineModel('inLibrary', { type: String, default: 'all' })
const sort = defineModel('sort', { type: String, default: 'default' })
const order = defineModel('order', { type: String, default: 'desc' })
</script>

<template>
  <section class="relative z-20 border-b pb-6" style="border-color: var(--color-border)">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 class="font-heading text-3xl font-bold tracking-tight">Каталог MyAnimeList</h1>
        <p class="mt-1.5 text-sm" style="color: var(--color-muted-foreground)">
          Рейтинги, сезонные подборки, поиск и точная фильтрация по жанрам, форматам и длине.
        </p>
      </div>

      <button
        v-if="mode !== 'local'"
        type="button"
        :disabled="loading"
        class="btn-tactile inline-flex items-center gap-2 self-start rounded-[var(--radius-md)] border px-3.5 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50"
        style="background-color: var(--color-surface-1); border-color: var(--color-border)"
        @click="emit('refresh')"
      >
        <RefreshCw :class="{ 'animate-spin': loading }" class="h-3.5 w-3.5" />
        <span>Обновить с MAL</span>
      </button>
    </div>

    <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
      <SegmentedControl
        :model-value="mode"
        :options="tabs"
        aria-label="Режим каталога"
        @update:model-value="emit('changeMode', $event)"
      />

      <button
        type="button"
        class="btn-tactile inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold"
        :style="
          filtersOpen || activeFilterCount > 0
            ? {
                backgroundColor: 'var(--color-accent-soft)',
                borderColor: 'color-mix(in srgb, var(--color-accent) 40%, transparent)',
                color: 'var(--color-foreground)',
              }
            : {
                backgroundColor: 'var(--color-surface-2)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-foreground)',
              }
        "
        @click="filtersOpen = !filtersOpen"
      >
        <SlidersHorizontal class="h-3.5 w-3.5" />
        <span>Фильтры</span>
        <span
          v-if="activeFilterCount > 0"
          class="font-mono-num rounded px-1.5 py-0.5 text-[11px] font-bold text-white"
          style="background-color: var(--color-accent)"
        >
          {{ activeFilterCount }}
        </span>
      </button>
    </div>

    <!-- Параметры текущего режима -->
    <div class="mt-4 flex flex-wrap items-center gap-3">
      <form
        v-if="mode === 'search' || mode === 'local'"
        class="flex w-full max-w-xl gap-2"
        @submit.prevent="emit('submitSearch')"
      >
        <div class="relative flex-1">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 opacity-55"
          />
          <input
            v-model="searchQuery"
            type="search"
            :placeholder="
              mode === 'local'
                ? 'Живой фильтр по названию, студии, жанру в кэше...'
                : 'Название на русском или английском (например, Реинкарнация, Frieren)...'
            "
            class="h-10 w-full rounded-xl border pr-3 pl-10 text-sm focus:outline-none"
            style="
              background-color: var(--color-surface-1);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          />
        </div>
        <button
          v-if="mode === 'search'"
          type="submit"
          class="btn-tactile rounded-xl px-4 py-2 text-sm font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          Найти
        </button>
      </form>

      <div v-else-if="mode === 'ranking'" class="flex flex-wrap gap-1.5">
        <button
          v-for="r in RANKING_TYPES"
          :key="r.value"
          type="button"
          :style="
            rankingType === r.value
              ? {
                  backgroundColor: 'var(--color-accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
                  color: 'var(--color-accent)',
                }
              : {
                  backgroundColor: 'var(--color-surface-1)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-muted-foreground)',
                }
          "
          class="btn-tactile rounded-lg border px-3 py-1.5 text-xs font-semibold"
          @click="rankingType = r.value"
        >
          {{ r.label }}
        </button>
      </div>

      <div v-else-if="mode === 'season'" class="flex flex-wrap items-center gap-2.5">
        <select
          v-model.number="seasonYear"
          class="font-mono-num h-10 rounded-xl border px-3 text-xs font-semibold focus:outline-none"
          style="
            background-color: var(--color-surface-1);
            border-color: var(--color-border);
            color: var(--color-foreground);
          "
        >
          <option v-for="y in yearOptions" :key="y" :value="y">{{ y }} год</option>
        </select>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="s in SEASON_OPTIONS"
            :key="s.value"
            type="button"
            :style="
              seasonName === s.value
                ? {
                    backgroundColor: 'var(--color-accent-soft)',
                    borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
                    color: 'var(--color-accent)',
                  }
                : {
                    backgroundColor: 'var(--color-surface-1)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-muted-foreground)',
                  }
            "
            class="btn-tactile rounded-xl border px-3 py-2 text-xs font-semibold"
            @click="seasonName = s.value"
          >
            {{ s.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- Панель фасетных фильтров -->
    <Transition name="popover">
      <div
        v-if="filtersOpen"
        class="glass-panel mt-4 space-y-3 rounded-[var(--radius-lg)] p-3.5 sm:p-4"
      >
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <FacetMultiSelect
            v-model="selectedGenreIds"
            :options="facets.genres || []"
            label="Жанры"
            placeholder="Поиск жанра..."
          />

          <FacetMultiSelect
            v-model="selectedMediaTypes"
            :options="mediaTypeFacetOptions"
            label="Формат"
            :searchable="false"
          />

          <select
            v-model="airingStatus"
            aria-label="Статус выхода"
            class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          >
            <option v-for="opt in AIRING_STATUS_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <select
            v-model.number="minScore"
            aria-label="Минимальный рейтинг MAL"
            class="font-mono-num h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          >
            <option v-for="opt in CATALOG_MIN_SCORE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <select
            v-model="episodesRange"
            aria-label="Количество серий"
            class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          >
            <option v-for="opt in EPISODE_BUCKET_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <select
            v-model="inLibrary"
            aria-label="Наличие в библиотеке"
            class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          >
            <option v-for="opt in CATALOG_IN_LIBRARY_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <div class="flex items-center gap-1.5 sm:col-span-2 lg:ml-auto lg:w-auto">
            <select
              v-model="sort"
              aria-label="Сортировка"
              class="h-11 flex-1 rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:flex-initial"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option v-for="opt in CATALOG_SORT_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>

            <button
              v-if="sort !== 'default'"
              type="button"
              class="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border hover:bg-[var(--color-surface-3)] sm:h-10 sm:w-10"
              style="background-color: var(--color-surface-2); border-color: var(--color-border)"
              :title="order === 'desc' ? 'По убыванию' : 'По возрастанию'"
              @click="emit('toggleOrder')"
            >
              <ArrowUpDown class="h-4 w-4" />
            </button>
          </div>
        </div>

        <ActiveFilterChips :chips="activeChips" @clear-all="emit('resetFilters')" />
      </div>
    </Transition>
  </section>
</template>
