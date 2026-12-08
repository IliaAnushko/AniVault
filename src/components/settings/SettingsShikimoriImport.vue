<script setup>
import { ref, watch } from 'vue'
import { Search, Upload, ExternalLink, Heart, X, User } from '@lucide/vue'
import { WATCH_STATUSES } from '@/constants/anime'

const props = defineProps({
  loadingPreview: {
    type: Boolean,
    default: false,
  },
  importing: {
    type: Boolean,
    default: false,
  },
  previewData: {
    type: Object,
    default: null,
  },
  xmlFileName: {
    type: String,
    default: '',
  },
  pendingXmlCount: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits(['fetchPreview', 'clearPreview', 'xmlSelect', 'triggerImport'])

const profileInput = defineModel('profileInput', { type: String, default: '' })
const importMode = defineModel('importMode', { type: String, default: 'merge' })

const xmlInputEl = ref(null)

watch(
  () => props.xmlFileName,
  (nextName) => {
    if (!nextName && xmlInputEl.value) {
      xmlInputEl.value.value = ''
    }
  },
)
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center gap-2.5">
      <User class="h-5 w-5 shrink-0" style="color: var(--color-accent)" />
      <div>
        <h2 class="font-heading text-base font-bold">Импорт библиотеки из Shikimori</h2>
        <p class="text-xs" style="color: var(--color-muted-foreground)">
          Загрузка списка по нику открытого профиля или из экспортированного XML-файла.
        </p>
      </div>
    </div>

    <div class="divide-y border-t border-b" style="border-color: var(--color-border)">
      <!-- Публичный профиль -->
      <div class="space-y-3 py-4">
        <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="emit('fetchPreview')">
          <div class="relative flex-1">
            <Search
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 opacity-55"
            />
            <input
              v-model="profileInput"
              type="text"
              placeholder="Ник или ссылка (например, https://shikimori.one/morr)"
              class="h-10 w-full rounded-xl border pr-3 pl-10 text-xs focus:outline-none sm:text-sm"
              style="
                background-color: var(--color-surface-1);
                border-color: var(--color-border);
                color: var(--color-foreground);
              "
            />
          </div>

          <button
            type="submit"
            :disabled="loadingPreview || importing"
            class="btn-tactile inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white disabled:opacity-50"
            style="background-color: var(--color-accent)"
          >
            <span>{{ loadingPreview ? 'Загрузка...' : 'Найти профиль' }}</span>
          </button>
        </form>

        <!-- Предпросмотр найденного профиля -->
        <div
          v-if="previewData"
          class="glass-panel space-y-3 rounded-[var(--radius-lg)] p-3.5 sm:p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 items-center gap-3">
              <img
                v-if="previewData.user?.avatar"
                :src="previewData.user.avatar"
                :alt="previewData.user.nickname"
                class="h-10 w-10 shrink-0 rounded-full border object-cover"
                style="border-color: var(--color-border)"
              />
              <div
                v-else
                class="font-heading flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                style="background-color: var(--color-accent)"
              >
                {{ previewData.user?.nickname?.slice(0, 2).toUpperCase() || 'SH' }}
              </div>

              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="font-heading truncate text-sm font-bold">
                    {{ previewData.user?.nickname }}
                  </span>
                  <a
                    v-if="previewData.user?.url"
                    :href="previewData.user.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="opacity-70 hover:opacity-100"
                    style="color: var(--color-accent)"
                    title="Открыть профиль на Shikimori"
                  >
                    <ExternalLink class="h-3.5 w-3.5" />
                  </a>
                </div>
                <div class="font-mono-num text-xs" style="color: var(--color-muted-foreground)">
                  Найдено тайтлов: {{ previewData.totalEntries }}
                </div>
              </div>
            </div>

            <button
              type="button"
              class="btn-tactile rounded-lg p-1.5 opacity-60 hover:bg-[var(--color-surface-2)] hover:opacity-100"
              aria-label="Скрыть предпросмотр"
              @click="emit('clearPreview')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="s in WATCH_STATUSES"
              :key="s.value"
              class="font-mono-num inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px]"
              style="background-color: var(--color-surface-2); border-color: var(--color-border)"
            >
              <span :style="{ backgroundColor: s.color }" class="h-1.5 w-1.5 rounded-full"></span>
              <span>{{ s.label }}:</span>
              <strong>{{ previewData.statusCounts?.[s.value] ?? 0 }}</strong>
            </span>

            <span
              v-if="previewData.favoritesCount > 0"
              class="font-mono-num inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px]"
              style="
                background-color: var(--color-accent-soft);
                border-color: color-mix(in srgb, var(--color-accent) 35%, transparent);
                color: var(--color-accent);
              "
            >
              <Heart class="h-3 w-3 fill-current" />
              <span>Избранное: {{ previewData.favoritesCount }}</span>
            </span>
          </div>

          <div v-if="previewData.totalEntries > 0" class="space-y-3 pt-1">
            <div class="flex flex-wrap gap-4 text-xs">
              <label class="inline-flex items-center gap-1.5">
                <input v-model="importMode" type="radio" value="merge" />
                <span>Объединить / обновить</span>
              </label>
              <label
                class="inline-flex items-center gap-1.5"
                style="color: var(--color-destructive)"
              >
                <input v-model="importMode" type="radio" value="replace" />
                <span>Полностью заменить список</span>
              </label>
            </div>

            <button
              type="button"
              :disabled="importing"
              class="btn-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              style="background-color: var(--color-accent)"
              @click="emit('triggerImport', 'profile')"
            >
              <Upload class="h-4 w-4" />
              <span>{{ importing ? 'Импорт...' : 'Импортировать в AniVault' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- XML-файл экспорта -->
      <div class="space-y-3 py-4" style="border-color: var(--color-border)">
        <div>
          <div class="text-sm font-semibold">Импорт из XML-файла экспорта</div>
          <div class="text-xs" style="color: var(--color-muted-foreground)">
            Для закрытых профилей или работы без прямого доступа к API: загрузите XML-экспорт списка
            Shikimori / MyAnimeList.
          </div>
        </div>

        <input
          ref="xmlInputEl"
          type="file"
          accept=".xml,text/xml,application/xml"
          class="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-surface-3)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--color-foreground)] hover:file:opacity-85"
          style="color: var(--color-muted-foreground)"
          @change="emit('xmlSelect', $event)"
        />

        <div v-if="pendingXmlCount > 0" class="space-y-3 pt-1">
          <div class="font-mono-num text-xs font-medium" style="color: var(--color-accent)">
            XML «{{ xmlFileName }}» готов ({{ pendingXmlCount }} зап.).
          </div>

          <div class="flex flex-wrap gap-4 text-xs">
            <label class="inline-flex items-center gap-1.5">
              <input v-model="importMode" type="radio" value="merge" />
              <span>Объединить / обновить</span>
            </label>
            <label class="inline-flex items-center gap-1.5" style="color: var(--color-destructive)">
              <input v-model="importMode" type="radio" value="replace" />
              <span>Полностью заменить список</span>
            </label>
          </div>

          <button
            type="button"
            :disabled="importing"
            class="btn-tactile inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            style="background-color: var(--color-accent)"
            @click="emit('triggerImport', 'xml')"
          >
            <Upload class="h-4 w-4" />
            <span>{{ importing ? 'Импорт...' : 'Импортировать XML' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
