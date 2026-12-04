<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import {
  Search,
  Heart,
  ArrowUpDown,
  Compass,
  Library,
  SlidersHorizontal,
  StickyNote,
  LayoutGrid,
  List,
} from '@lucide/vue'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'
import {
  AIRING_STATUS_OPTIONS,
  EPISODE_BUCKET_OPTIONS,
  MEDIA_TYPE_LABELS,
  MEDIA_TYPE_OPTIONS,
  SCORE_RANGE_OPTIONS,
  SORT_OPTIONS,
  WATCH_STATUSES,
} from '@/constants/anime'
import WatchEntryCard from '@/components/anime/WatchEntryCard.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import FacetMultiSelect from '@/components/common/FacetMultiSelect.vue'
import ActiveFilterChips from '@/components/common/ActiveFilterChips.vue'

const route = useRoute()
const router = useRouter()
const libraryStore = useLibraryStore()
const toast = useToastStore()

const editorOpen = ref(false)
const editingEntry = ref(null)
const saving = ref(false)
const deleteTarget = ref(null)
const deleting = ref(false)
const filtersOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 640 : true)
const viewLayout = ref('list') // 'list' | 'grid'

let searchDebounce = null

const statusTabs = computed(() => {
  const counts = libraryStore.facets?.statusCounts || {}
  return [
    { value: 'all', label: 'Все', count: counts.all ?? libraryStore.totalAll },
    ...WATCH_STATUSES.map((s) => ({
      value: s.value,
      label: s.label,
      count: counts[s.value] ?? 0,
    })),
  ]
})

const mediaTypeFacetOptions = computed(() => {
  const countMap = new Map((libraryStore.facets?.mediaTypes || []).map((m) => [m.value, m.count]))
  return MEDIA_TYPE_OPTIONS.map((opt) => ({
    id: opt.value,
    name: opt.label,
    count: countMap.get(opt.value) ?? 0,
  }))
})

const activeFilterCount = computed(() => {
  const f = libraryStore.filters
  let count = 0
  if (f.favorite) count++
  if (f.genreIds.length) count += f.genreIds.length
  if (f.studioIds.length) count += f.studioIds.length
  if (f.mediaTypes.length) count += f.mediaTypes.length
  if (f.airingStatus !== 'all') count++
  if (f.scoreRange !== 'all') count++
  if (f.episodesRange !== 'all') count++
  if (f.hasNotes) count++
  if (f.q.trim()) count++
  return count
})

const activeChips = computed(() => {
  const f = libraryStore.filters
  const chips = []
  const genreMap = new Map((libraryStore.facets?.genres || []).map((g) => [String(g.id), g.name]))
  const studioMap = new Map((libraryStore.facets?.studios || []).map((s) => [String(s.id), s.name]))

  if (f.favorite) {
    chips.push({
      key: 'favorite',
      label: 'Выборка',
      valueLabel: 'Только избранное',
      onRemove: () => {
        f.favorite = false
      },
    })
  }

  if (f.hasNotes) {
    chips.push({
      key: 'hasNotes',
      label: 'Заметки',
      valueLabel: 'Есть заметка',
      onRemove: () => {
        f.hasNotes = false
      },
    })
  }

  for (const gid of f.genreIds) {
    chips.push({
      key: `genre-${gid}`,
      label: 'Жанр',
      valueLabel: genreMap.get(String(gid)) || `#${gid}`,
      onRemove: () => {
        f.genreIds = f.genreIds.filter((x) => String(x) !== String(gid))
      },
    })
  }

  for (const sid of f.studioIds) {
    chips.push({
      key: `studio-${sid}`,
      label: 'Студия',
      valueLabel: studioMap.get(String(sid)) || `#${sid}`,
      onRemove: () => {
        f.studioIds = f.studioIds.filter((x) => String(x) !== String(sid))
      },
    })
  }

  for (const mt of f.mediaTypes) {
    chips.push({
      key: `media-${mt}`,
      label: 'Формат',
      valueLabel: MEDIA_TYPE_LABELS[mt] || mt,
      onRemove: () => {
        f.mediaTypes = f.mediaTypes.filter((x) => x !== mt)
      },
    })
  }

  if (f.airingStatus !== 'all') {
    const found = AIRING_STATUS_OPTIONS.find((o) => o.value === f.airingStatus)
    chips.push({
      key: 'airing',
      label: 'Выход',
      valueLabel: found?.label || f.airingStatus,
      onRemove: () => {
        f.airingStatus = 'all'
      },
    })
  }

  if (f.scoreRange !== 'all') {
    const found = SCORE_RANGE_OPTIONS.find((o) => o.value === f.scoreRange)
    chips.push({
      key: 'scoreRange',
      label: 'Оценка',
      valueLabel: found?.label || f.scoreRange,
      onRemove: () => {
        f.scoreRange = 'all'
      },
    })
  }

  if (f.episodesRange !== 'all') {
    const found = EPISODE_BUCKET_OPTIONS.find((o) => o.value === f.episodesRange)
    chips.push({
      key: 'episodesRange',
      label: 'Длина',
      valueLabel: found?.label || f.episodesRange,
      onRemove: () => {
        f.episodesRange = 'all'
      },
    })
  }

  if (f.q.trim()) {
    chips.push({
      key: 'q',
      label: 'Поиск',
      valueLabel: f.q.trim(),
      onRemove: () => {
        f.q = ''
      },
    })
  }

  return chips
})

function syncFromRouteQuery() {
  const q = route.query
  const f = libraryStore.filters
  if (q.status) f.status = String(q.status)
  if (q.favorite === 'true') f.favorite = true
  if (q.genres) {
    f.genreIds = String(q.genres)
      .split(',')
      .map((x) => Number(x))
      .filter((n) => Number.isInteger(n) && n > 0)
  }
  if (q.studios) {
    f.studioIds = String(q.studios)
      .split(',')
      .map((x) => Number(x))
      .filter((n) => Number.isInteger(n) && n > 0)
  }
  if (q.types) f.mediaTypes = String(q.types).split(',').filter(Boolean)
  if (q.airing) f.airingStatus = String(q.airing)
  if (q.score) f.scoreRange = String(q.score)
  if (q.episodes) f.episodesRange = String(q.episodes)
  if (q.notes === 'true') f.hasNotes = true
  if (q.q) f.q = String(q.q)
  if (q.sort) f.sort = String(q.sort)
  if (q.order) f.order = String(q.order)
}

function syncUrlQuery() {
  const f = libraryStore.filters
  const qObj = {}
  if (f.status !== 'all') qObj.status = f.status
  if (f.favorite) qObj.favorite = 'true'
  if (f.genreIds.length) qObj.genres = f.genreIds.join(',')
  if (f.studioIds.length) qObj.studios = f.studioIds.join(',')
  if (f.mediaTypes.length) qObj.types = f.mediaTypes.join(',')
  if (f.airingStatus !== 'all') qObj.airing = f.airingStatus
  if (f.scoreRange !== 'all') qObj.score = f.scoreRange
  if (f.episodesRange !== 'all') qObj.episodes = f.episodesRange
  if (f.hasNotes) qObj.notes = 'true'
  if (f.q.trim()) qObj.q = f.q.trim()
  if (f.sort !== 'updatedAt') qObj.sort = f.sort
  if (f.order !== 'desc') qObj.order = f.order
  router.replace({ query: qObj })
}

async function loadLibrary() {
  syncUrlQuery()
  try {
    await libraryStore.fetchLibrary()
  } catch (err) {
    toast.error('Ошибка загрузки библиотеки', err.message)
  }
}

function resetFilters() {
  libraryStore.resetFilters()
  loadLibrary()
}

function toggleOrder() {
  libraryStore.filters.order = libraryStore.filters.order === 'desc' ? 'asc' : 'desc'
}

function openEditor(entry) {
  editingEntry.value = entry
  editorOpen.value = true
}

async function handleSave(payload) {
  saving.value = true
  try {
    await libraryStore.upsertEntry(payload)
    await loadLibrary()
    editorOpen.value = false
    toast.success('Запись обновлена')
  } catch (err) {
    toast.error('Ошибка сохранения', err.message)
  } finally {
    saving.value = false
  }
}

async function handleIncrement(entry) {
  await libraryStore.incrementEpisode(entry.id, 1)
  if (libraryStore.filters.status !== 'all') {
    await loadLibrary()
  }
}

async function handleToggleFavorite(entry) {
  try {
    await libraryStore.toggleFavorite(entry)
    if (libraryStore.filters.favorite) {
      await loadLibrary()
    }
  } catch (err) {
    toast.error('Ошибка обновления', err.message)
  }
}

function askDelete(entry) {
  editorOpen.value = false
  deleteTarget.value = entry
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await libraryStore.deleteEntry(deleteTarget.value.id)
    deleteTarget.value = null
    await loadLibrary()
  } catch (err) {
    toast.error('Ошибка удаления', err.message)
  } finally {
    deleting.value = false
  }
}

watch(
  () => libraryStore.filters.q,
  () => {
    clearTimeout(searchDebounce)
    searchDebounce = setTimeout(loadLibrary, 220)
  },
)

watch(
  () => [
    libraryStore.filters.status,
    libraryStore.filters.favorite,
    libraryStore.filters.genreIds,
    libraryStore.filters.studioIds,
    libraryStore.filters.mediaTypes,
    libraryStore.filters.airingStatus,
    libraryStore.filters.scoreRange,
    libraryStore.filters.episodesRange,
    libraryStore.filters.hasNotes,
    libraryStore.filters.sort,
    libraryStore.filters.order,
  ],
  () => {
    loadLibrary()
  },
  { deep: true },
)

onMounted(() => {
  syncFromRouteQuery()
  loadLibrary()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Заголовок и вкладки статусов -->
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
            Показано: {{ libraryStore.entries.length }} / {{ libraryStore.totalAll }}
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
                @click="toggleOrder"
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

          <ActiveFilterChips :chips="activeChips" @clear-all="resetFilters" />
        </div>
      </Transition>
    </section>

    <LoadingSkeleton v-if="libraryStore.loadingLibrary" :count="4" variant="list" />

    <section
      v-else-if="libraryStore.entries.length === 0"
      class="rounded-[var(--radius-xl)] border border-dashed p-10 text-center"
      style="border-color: var(--color-border-strong)"
    >
      <Library class="mx-auto h-10 w-10 opacity-45" />
      <h2 class="font-heading mt-3 text-base font-bold">Записей по выбранным фильтрам нет</h2>
      <p class="mt-1 text-sm" style="color: var(--color-muted-foreground)">
        Попробуйте снять часть фильтров или добавьте новые тайтлы через каталог MAL.
      </p>
      <div class="mt-4 flex justify-center gap-2.5">
        <button
          type="button"
          class="btn-tactile rounded-xl border px-4 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
          style="border-color: var(--color-border)"
          @click="resetFilters"
        >
          Сбросить фильтры
        </button>
        <RouterLink
          to="/catalog"
          class="btn-tactile inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          <Compass class="h-3.5 w-3.5" />
          <span>В каталог</span>
        </RouterLink>
      </div>
    </section>

    <!-- Список на разделителях divide-y или сетка (масштабируется до 2K) -->
    <div
      v-else-if="viewLayout === 'list'"
      class="grid grid-cols-1 divide-y border-t border-b 2xl:grid-cols-2 2xl:gap-x-10"
      style="border-color: var(--color-border)"
    >
      <WatchEntryCard
        v-for="entry in libraryStore.entries"
        :key="entry.id"
        :entry="entry"
        :busy="libraryStore.busyEntryIds.has(entry.id)"
        flat
        @increment="handleIncrement"
        @toggle-favorite="handleToggleFavorite"
        @edit="openEditor"
        @delete="askDelete"
      />
    </div>

    <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-2 min-[1900px]:grid-cols-4">
      <WatchEntryCard
        v-for="entry in libraryStore.entries"
        :key="entry.id"
        :entry="entry"
        :busy="libraryStore.busyEntryIds.has(entry.id)"
        @increment="handleIncrement"
        @toggle-favorite="handleToggleFavorite"
        @edit="openEditor"
        @delete="askDelete"
      />
    </div>

    <EntryEditorModal
      :open="editorOpen"
      :anime="editingEntry?.anime"
      :entry="editingEntry"
      :saving="saving"
      @close="editorOpen = false"
      @save="handleSave"
      @delete="askDelete"
    />

    <ConfirmModal
      :open="Boolean(deleteTarget)"
      title="Удалить тайтл из библиотеки?"
      :message="`Запись «${deleteTarget?.anime?.title || ''}» будет удалена из вашего списка. Кэш метаданных останется в БД.`"
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
