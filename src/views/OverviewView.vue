<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Play,
  Heart,
  Clock,
  Compass,
  Library,
  ArrowRight,
  Database,
  Star,
  Pencil,
} from '@lucide/vue'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'
import { api } from '@/services/api'
import WatchEntryCard from '@/components/anime/WatchEntryCard.vue'
import EntryEditorModal from '@/components/anime/EntryEditorModal.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import LoadingSkeleton from '@/components/common/LoadingSkeleton.vue'
import AnimePoster from '@/components/common/AnimePoster.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import NumberStepper from '@/components/common/NumberStepper.vue'
import FavoriteHeartButton from '@/components/common/FavoriteHeartButton.vue'
import {
  calcProgressPercent,
  formatEpisodesProgress,
  formatMediaType,
  formatRelativeDateRu,
} from '@/utils/formatters'

const libraryStore = useLibraryStore()
const toast = useToastStore()

const editorOpen = ref(false)
const editingEntry = ref(null)
const saving = ref(false)
const seeding = ref(false)

const deleteTarget = ref(null)
const deleting = ref(false)

const hasAnyData = computed(() => {
  const o = libraryStore.overview
  return o.watching.length > 0 || o.favorites.length > 0 || o.recent.length > 0
})

const leadWatching = computed(() => libraryStore.overview.watching[0] || null)
const restWatching = computed(() => libraryStore.overview.watching.slice(1))

function openEditor(entry) {
  editingEntry.value = entry
  editorOpen.value = true
}

async function handleSave(payload) {
  saving.value = true
  try {
    await libraryStore.upsertEntry(payload)
    await libraryStore.fetchOverview()
    editorOpen.value = false
    toast.success('Запись обновлена')
  } catch (err) {
    toast.error('Ошибка сохранения', err.message)
  } finally {
    saving.value = false
  }
}

async function handleIncrement(entry, delta = 1) {
  await libraryStore.incrementEpisode(entry.id, delta)
  await libraryStore.fetchOverview()
}

async function handleToggleFavorite(entry) {
  try {
    await libraryStore.toggleFavorite(entry)
    await libraryStore.fetchOverview()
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
    await libraryStore.fetchOverview()
    deleteTarget.value = null
  } catch (err) {
    toast.error('Ошибка удаления', err.message)
  } finally {
    deleting.value = false
  }
}

async function handleSeedDemo() {
  seeding.value = true
  try {
    const res = await api.seedDemo()
    toast.success(
      'Демо-коллекция загружена',
      `Добавлено записей: ${res.createdEntries}, в кэше тайтлов: ${res.cachedTitles}`,
    )
    toast.showAchievements(res.newlyUnlocked)
    await libraryStore.fetchOverview()
  } catch (err) {
    toast.error('Не удалось загрузить демо-данные', err.message)
  } finally {
    seeding.value = false
  }
}

onMounted(() => {
  libraryStore.fetchOverview().catch((err) => {
    toast.error('Ошибка загрузки обзора', err.message)
  })
})
</script>

<template>
  <div class="space-y-10">
    <!-- Асимметричный editorial header (без центрирования и коробок) -->
    <section
      class="flex flex-col justify-between gap-6 border-b pb-7 md:flex-row md:items-end"
      style="border-color: var(--color-border)"
    >
      <div class="max-w-2xl">
        <h1 class="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
          Личная коллекция аниме
        </h1>
        <p
          class="mt-2.5 text-sm leading-relaxed sm:text-base"
          style="color: var(--color-muted-foreground)"
        >
          Отслеживание серий, личные оценки и синхронизация метаданных из MyAnimeList с локальным
          хранением в SQLite.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <RouterLink
          to="/catalog"
          class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-semibold text-white"
          style="background-color: var(--color-accent)"
        >
          <Compass class="h-4 w-4" />
          <span>Каталог MAL</span>
        </RouterLink>
        <RouterLink
          to="/library"
          class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] border px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
          style="
            background-color: var(--color-surface-1);
            border-color: var(--color-border);
            color: var(--color-foreground);
          "
        >
          <Library class="h-4 w-4" />
          <span>Вся библиотека</span>
        </RouterLink>
      </div>
    </section>

    <LoadingSkeleton v-if="libraryStore.loadingOverview && !hasAnyData" :count="4" variant="list" />

    <!-- Пустое состояние -->
    <section v-else-if="!hasAnyData" class="glass-panel rounded-[var(--radius-xl)] p-8 sm:p-12">
      <div class="max-w-lg">
        <div
          class="flex h-12 w-12 items-center justify-center rounded-2xl"
          style="background-color: var(--color-accent-soft); color: var(--color-accent)"
        >
          <Library class="h-6 w-6" />
        </div>
        <h2 class="font-heading mt-4 text-xl font-bold">Ваша библиотека пока пуста</h2>
        <p class="mt-2 text-sm leading-relaxed" style="color: var(--color-muted-foreground)">
          Откройте каталог MyAnimeList, чтобы найти первые тайтлы, или загрузите демонстрационный
          набор, чтобы сразу опробовать фильтры, счётчик серий и достижения.
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <RouterLink
            to="/catalog"
            class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] px-4 py-2.5 text-sm font-semibold text-white"
            style="background-color: var(--color-accent)"
          >
            <Compass class="h-4 w-4" />
            <span>Перейти в каталог</span>
          </RouterLink>
          <button
            type="button"
            :disabled="seeding"
            class="btn-tactile inline-flex items-center gap-2 rounded-[var(--radius-md)] border px-4 py-2.5 text-sm font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50"
            style="border-color: var(--color-border)"
            @click="handleSeedDemo"
          >
            <Database class="h-4 w-4" />
            <span>{{ seeding ? 'Загрузка...' : 'Загрузить демо-коллекцию' }}</span>
          </button>
        </div>
      </div>
    </section>

    <template v-else>
      <!-- Основной асимметричный сплит (от 1 колонки на мобилке до 2fr/1fr на 2K) -->
      <section
        class="grid grid-cols-1 gap-8 lg:grid-cols-[1.55fr_1fr] 2xl:grid-cols-[1.85fr_1fr] 2xl:gap-10"
      >
        <!-- Левая колонка: Фокус "Смотрю сейчас" -->
        <div class="space-y-5">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <Play class="h-4 w-4" style="color: var(--color-accent)" />
              <h2 class="font-heading text-lg font-bold">Смотрю сейчас</h2>
              <span
                class="font-mono-num rounded-md px-2 py-0.5 text-xs font-semibold"
                style="background-color: var(--color-accent-soft); color: var(--color-accent)"
              >
                {{ libraryStore.overview.watching.length }}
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
                      :disabled="libraryStore.busyEntryIds.has(leadWatching.id)"
                      @toggle="handleToggleFavorite(leadWatching)"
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
                        :disabled="libraryStore.busyEntryIds.has(leadWatching.id)"
                        :editable="false"
                        @step="(delta) => handleIncrement(leadWatching, delta)"
                      />

                      <button
                        type="button"
                        class="btn-tactile inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)]"
                        style="border-color: var(--color-border)"
                        @click="openEditor(leadWatching)"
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
                :busy="libraryStore.busyEntryIds.has(entry.id)"
                compact
                flat
                @increment="handleIncrement"
                @toggle-favorite="handleToggleFavorite"
                @edit="openEditor"
              />
            </div>
          </template>
        </div>

        <!-- Правая колонка: Лента недавней активности (чистый воздух и разделители) -->
        <aside class="space-y-4">
          <div class="flex items-center gap-2">
            <Clock class="h-4 w-4" style="color: var(--color-muted-foreground)" />
            <h2 class="font-heading text-lg font-bold">Недавние обновления</h2>
          </div>

          <div class="divide-y border-t border-b" style="border-color: var(--color-border)">
            <div
              v-for="entry in libraryStore.overview.recent"
              :key="entry.id"
              class="flex items-center justify-between gap-3 py-3"
              style="border-color: var(--color-border)"
            >
              <div class="flex min-w-0 flex-1 items-center gap-3">
                <RouterLink :to="`/anime/${entry.anime.malId}`" class="w-10 shrink-0">
                  <AnimePoster
                    :src="entry.anime.posterUrl"
                    :title="entry.anime.title"
                    :media-type="entry.anime.mediaType"
                  />
                </RouterLink>
                <div class="min-w-0">
                  <RouterLink
                    :to="`/anime/${entry.anime.malId}`"
                    class="font-heading block truncate text-sm font-semibold hover:text-[var(--color-accent)]"
                  >
                    {{ entry.anime.title }}
                  </RouterLink>
                  <div
                    class="mt-1 flex flex-wrap items-center gap-2 text-[11px]"
                    style="color: var(--color-muted-foreground)"
                  >
                    <StatusBadge :status="entry.status" compact />
                    <span class="font-mono-num">
                      {{ formatEpisodesProgress(entry.watchedEpisodes, entry.anime.totalEpisodes) }}
                    </span>
                    <span class="font-mono-num">• {{ formatRelativeDateRu(entry.updatedAt) }}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                class="btn-tactile rounded-lg border px-2.5 py-1 text-xs font-medium hover:bg-[var(--color-surface-2)]"
                style="border-color: var(--color-border)"
                @click="openEditor(entry)"
              >
                Изм.
              </button>
            </div>
          </div>
        </aside>
      </section>

      <!-- Избранное (лента без 3-колоночной шаблонной сетки) -->
      <section class="border-t pt-8" style="border-color: var(--color-border)">
        <div class="mb-5 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Heart class="h-4 w-4 fill-current" style="color: var(--color-accent)" />
            <h2 class="font-heading text-lg font-bold">Избранные тайтлы</h2>
            <span
              class="font-mono-num text-xs font-semibold"
              style="color: var(--color-muted-foreground)"
            >
              {{ libraryStore.overview.favorites.length }}
            </span>
          </div>
          <RouterLink
            to="/library?favorite=true"
            class="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
            style="color: var(--color-accent)"
          >
            <span>Все избранные</span>
            <ArrowRight class="h-3.5 w-3.5" />
          </RouterLink>
        </div>

        <p
          v-if="libraryStore.overview.favorites.length === 0"
          class="text-sm"
          style="color: var(--color-muted-foreground)"
        >
          Отмечайте понравившиеся тайтлы сердечком, чтобы собрать личную полку избранного.
        </p>

        <div
          v-else
          class="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6 2xl:grid-cols-8"
        >
          <RouterLink
            v-for="entry in libraryStore.overview.favorites.slice(0, 8)"
            :key="entry.id"
            :to="`/anime/${entry.anime.malId}`"
            class="hover-lift group rounded-[var(--radius-lg)] border p-2.5"
            style="background-color: var(--color-surface-1); border-color: var(--color-border)"
          >
            <AnimePoster
              :src="entry.anime.posterUrl"
              :title="entry.anime.title"
              :media-type="entry.anime.mediaType"
            />
            <div class="font-heading mt-2.5 line-clamp-2 text-xs font-semibold">
              {{ entry.anime.title }}
            </div>
            <div
              class="font-mono-num mt-1 flex items-center justify-between text-[11px]"
              style="color: var(--color-muted-foreground)"
            >
              <span>{{ entry.score ? `★ ${entry.score}/10` : 'Без оценки' }}</span>
              <span>
                {{ formatEpisodesProgress(entry.watchedEpisodes, entry.anime.totalEpisodes) }}
              </span>
            </div>
          </RouterLink>
        </div>
      </section>
    </template>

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
      :message="`Запись «${deleteTarget?.anime?.title || ''}» будет удалена из вашего списка. Справочные метаданные сохранятся в локальном кэше.`"
      confirm-text="Удалить"
      :loading="deleting"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
