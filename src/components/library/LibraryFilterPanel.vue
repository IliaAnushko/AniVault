<script setup>
import {
  Search,
  Heart,
  ArrowUpDown,
  SlidersHorizontal,
  StickyNote,
  LayoutGrid,
  List,
} from '@lucide/vue'
import { useLibraryStore } from '@/stores/library'
import {
  AIRING_STATUS_OPTIONS,
  EPISODE_BUCKET_OPTIONS,
  SCORE_RANGE_OPTIONS,
  SORT_OPTIONS,
} from '@/constants/anime'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import FacetMultiSelect from '@/components/common/FacetMultiSelect.vue'
import ActiveFilterChips from '@/components/common/ActiveFilterChips.vue'

defineProps({
  statusTabs: {
    type: Array,
    required: true,
  },
  mediaTypeFacetOptions: {
    type: Array,
    default: () => [],
  },
  activeFilterCount: {
    type: Number,
    default: 0,
  },
  activeChips: {
    type: Array,
    default: () => [],
  },
  totalShown: {
    type: Number,
    default: 0,
  },
  totalAll: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['resetFilters', 'toggleOrder'])

const filtersOpen = defineModel('filtersOpen', { type: Boolean, default: true })
const viewLayout = defineModel('viewLayout', { type: String, default: 'list' })

const libraryStore = useLibraryStore()
</script>

<template>
  <section class="border-b pb-6" style="border-color: var(--color-border)">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 class="font-heading text-3xl font-bold tracking-tight">Моя библиотека</h1>
        <p class="mt-1.5 text-sm" style="color: var(--color-muted-foreground)">
          Фильтрация по статусам, жанрам, студиям, оценкам и заметкам.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <span
          class="font-mono-num text-xs font-semibold"
          style="color: var(--color-muted-foreground)"
        >
          Показано: {{ totalShown }} / {{ totalAll }}
        </span>

        <div
          class="inline-flex rounded-xl border p-0.5"
          style="background-color: var(--color-surface-2); border-color: var(--color-border)"
        >
          <button
            type="button"
            :style="
              viewLayout === 'list'
                ? { backgroundColor: 'var(--color-surface-1)', color: 'var(--color-accent)' }
                : { color: 'var(--color-muted-foreground)' }
            "
            class="btn-tactile rounded-lg p-1.5"
            title="Компактный список на линиях"
            aria-label="Вид списком"
            @click="viewLayout = 'list'"
          >
            <List class="h-4 w-4" />
          </button>
          <button
            type="button"
            :style="
              viewLayout === 'grid'
                ? { backgroundColor: 'var(--color-surface-1)', color: 'var(--color-accent)' }
                : { color: 'var(--color-muted-foreground)' }
            "
            class="btn-tactile rounded-lg p-1.5"
            title="Двухколонная сетка"
            aria-label="Вид сеткой"
            @click="viewLayout = 'grid'"
          >
            <LayoutGrid class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Вкладки статусов со счётчиками + Избранное + Расширенные фильтры -->
    <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
      <SegmentedControl
        v-model="libraryStore.filters.status"
        :options="statusTabs"
        aria-label="Фильтр по статусу просмотра"
        size="sm"
      />

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="btn-tactile inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold"
          :style="
            libraryStore.filters.favorite
              ? {
                  backgroundColor: 'var(--color-accent-soft)',
                  borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
                  color: 'var(--color-accent)',
                }
              : {
                  backgroundColor: 'var(--color-surface-2)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-foreground)',
                }
          "
          @click="libraryStore.filters.favorite = !libraryStore.filters.favorite"
        >
          <Heart :class="{ 'fill-current': libraryStore.filters.favorite }" class="h-3.5 w-3.5" />
          <span>Избранное</span>
          <span class="font-mono-num opacity-75">
            {{ libraryStore.facets?.statusCounts?.favorite ?? 0 }}
          </span>
        </button>

        <button
          type="button"
          class="btn-tactile inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold"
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
    </div>

    <!-- Фасетная панель фильтров -->
    <Transition name="popover">
      <div
        v-if="filtersOpen"
        class="glass-panel mt-4 space-y-3 rounded-[var(--radius-lg)] p-3.5 sm:p-4"
      >
        <div class="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <!-- Живой поиск -->
          <div class="relative md:col-span-5">
            <Search
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 opacity-55"
            />
            <input
              v-model="libraryStore.filters.q"
              type="search"
              placeholder="Поиск по названию, студии, жанру или заметкам..."
              class="h-11 w-full rounded-xl border pr-3 pl-10 text-sm focus:outline-none sm:h-10"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            />
          </div>

          <!-- Сортировка -->
          <div class="flex gap-2 md:col-span-4">
            <select
              v-model="libraryStore.filters.sort"
              aria-label="Сортировка"
              class="h-11 flex-1 rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 sm:text-sm"
              style="
                background-color: var(--color-surface-2);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            >
              <option v-for="opt in SORT_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>

            <button
              type="button"
              class="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border hover:bg-[var(--color-surface-3)] sm:h-10 sm:w-10"
              style="background-color: var(--color-surface-2); border-color: var(--color-border)"
              :title="libraryStore.filters.order === 'desc' ? 'По убыванию' : 'По возрастанию'"
              @click="emit('toggleOrder')"
            >
              <ArrowUpDown class="h-4 w-4" />
            </button>
          </div>

          <!-- Только с заметками -->
          <div class="flex items-center md:col-span-3 md:justify-end">
            <button
              type="button"
              class="btn-tactile inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold sm:h-10 md:w-auto"
              :style="
                libraryStore.filters.hasNotes
                  ? {
                      backgroundColor: 'var(--color-accent-soft)',
                      borderColor: 'color-mix(in srgb, var(--color-accent) 42%, transparent)',
                      color: 'var(--color-accent)',
                    }
                  : {
                      backgroundColor: 'var(--color-surface-2)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-muted-foreground)',
                    }
              "
              @click="libraryStore.filters.hasNotes = !libraryStore.filters.hasNotes"
            >
              <StickyNote class="h-3.5 w-3.5" />
              <span>Только с заметками</span>
            </button>
          </div>
        </div>

        <!-- Фасеты: Жанры, Студии, Формат, Выход, Моя оценка, Длина -->
        <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <FacetMultiSelect
            v-model="libraryStore.filters.genreIds"
            :options="libraryStore.facets?.genres || []"
            label="Жанры"
            placeholder="Поиск жанра..."
          />

          <FacetMultiSelect
            v-model="libraryStore.filters.studioIds"
            :options="libraryStore.facets?.studios || []"
            label="Студии"
            placeholder="Поиск студии..."
          />

          <FacetMultiSelect
            v-model="libraryStore.filters.mediaTypes"
            :options="mediaTypeFacetOptions"
            label="Формат"
            :searchable="false"
          />

          <select
            v-model="libraryStore.filters.airingStatus"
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
            v-model="libraryStore.filters.scoreRange"
            aria-label="Диапазон моей оценки"
            class="h-11 w-full rounded-xl border px-3 text-xs font-medium focus:outline-none sm:h-10 lg:w-auto"
            style="
              background-color: var(--color-surface-2);
              border-color: var(--color-border);
              color: var(--color-foreground);
            "
          >
            <option v-for="opt in SCORE_RANGE_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>

          <select
            v-model="libraryStore.filters.episodesRange"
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
        </div>

        <ActiveFilterChips :chips="activeChips" @clear-all="emit('resetFilters')" />
      </div>
    </Transition>
  </section>
</template>
