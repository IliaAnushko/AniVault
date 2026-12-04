<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  Download,
  Upload,
  RefreshCw,
  KeyRound,
  Check,
  AlertTriangle,
  Database,
  BookOpen,
  Sun,
  Moon,
  ExternalLink,
} from '@lucide/vue'
import { api } from '@/services/api'
import { useAppStatusStore } from '@/stores/appStatus'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { WATCH_STATUSES } from '@/constants/anime'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

const statusStore = useAppStatusStore()
const themeStore = useThemeStore()
const toast = useToastStore()

const exporting = ref(false)
const importing = ref(false)
const seeding = ref(false)
const importMode = ref('merge')
const pendingImportData = ref(null)
const pendingFileName = ref('')
const confirmReplaceOpen = ref(false)
const fileInputRef = ref(null)

const malInfo = computed(() => statusStore.health?.mal || null)

async function refreshDiagnostics(checkMal = true) {
  const res = await statusStore.checkHealth(checkMal)
  if (res) {
    if (checkMal && res.mal?.reachable) {
      toast.success('Подключение к MyAnimeList API v2 активно')
    } else if (checkMal && res.mal && !res.mal.configured) {
      toast.warning('Ключ MAL_CLIENT_ID не найден в .env')
    } else if (checkMal && res.mal && res.mal.reachable === false) {
      toast.error('MAL API недоступен', res.mal.message)
    }
  } else {
    toast.error('Сервер недоступен')
  }
}

async function handleExport() {
  exporting.value = true
  try {
    const data = await api.exportBackup()
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `anivault-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Резервная копия скачана', `Экспортировано записей: ${data.totalEntries}`)
  } catch (err) {
    toast.error('Ошибка экспорта', err.message)
  } finally {
    exporting.value = false
  }
}

function handleFileSelect(event) {
  const file = event.target.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''))
      if (!parsed || !Array.isArray(parsed.entries)) {
        toast.error('Неверный формат файла', 'Ожидается JSON с массивом entries.')
        return
      }
      pendingImportData.value = parsed
      pendingFileName.value = file.name
    } catch {
      toast.error('Ошибка чтения JSON', 'Файл повреждён или не является корректным JSON.')
    }
  }
  reader.readAsText(file, 'utf-8')
}

function triggerImport() {
  if (!pendingImportData.value) return
  if (importMode.value === 'replace') {
    confirmReplaceOpen.value = true
  } else {
    executeImport()
  }
}

async function executeImport() {
  if (!pendingImportData.value) return
  importing.value = true
  try {
    const res = await api.importBackup(pendingImportData.value, importMode.value)
    toast.success('Импорт завершён', `Загружено записей: ${res.importedCount}`)
    toast.showAchievements(res.newlyUnlocked)
    pendingImportData.value = null
    pendingFileName.value = ''
    confirmReplaceOpen.value = false
    if (fileInputRef.value) fileInputRef.value.value = ''
    await statusStore.checkHealth(false)
  } catch (err) {
    toast.error('Ошибка импорта', err.message)
  } finally {
    importing.value = false
  }
}

async function handleSeedDemo() {
  seeding.value = true
  try {
    const res = await api.seedDemo()
    toast.success(
      'Демо-данные загружены',
      `Записей добавлено: ${res.createdEntries}, тайтлов в кэше: ${res.cachedTitles}`,
    )
    toast.showAchievements(res.newlyUnlocked)
    await statusStore.checkHealth(false)
  } catch (err) {
    toast.error('Ошибка загрузки демо-данных', err.message)
  } finally {
    seeding.value = false
  }
}

onMounted(() => {
  statusStore.checkHealth(false)
})
</script>

<template>
  <div class="space-y-8">
    <!-- Заголовок -->
    <section
      class="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end"
      style="border-color: var(--color-border)"
    >
      <div>
        <h1 class="font-heading text-3xl font-bold tracking-tight">
          Настройки и резервное копирование
        </h1>
        <p class="mt-1.5 text-sm" style="color: var(--color-muted-foreground)">
          Диагностика MyAnimeList API v2, оформление, экспорт/импорт JSON и встроенная справка.
        </p>
      </div>

      <button
        type="button"
        class="btn-tactile inline-flex items-center gap-2 self-start rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-[var(--color-surface-2)]"
        style="background-color: var(--color-surface-1); border-color: var(--color-border)"
        @click="themeStore.toggleTheme()"
      >
        <Sun v-if="themeStore.isDark" class="h-4 w-4" style="color: var(--color-status-hold)" />
        <Moon v-else class="h-4 w-4" style="color: var(--color-accent)" />
        <span>{{ themeStore.isDark ? 'Светлая тема' : 'Тёмная тема' }}</span>
      </button>
    </section>

    <!-- Асимметричная сетка: 1 колонка на мобилках, 2 на ноутбуках, 3 колонки на 2K мониторе -->
    <section
      class="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1fr] 2xl:grid-cols-[1.1fr_1.15fr_0.9fr] 2xl:items-start 2xl:gap-10"
    >
      <!-- Статус API и БД -->
      <div class="glass-panel rounded-[var(--radius-xl)] p-4 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <KeyRound class="h-5 w-5 shrink-0" style="color: var(--color-accent)" />
            <h2 class="font-heading text-base font-bold">Статус MyAnimeList API v2</h2>
          </div>

          <button
            type="button"
            :disabled="statusStore.checking"
            class="btn-tactile inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:w-auto"
            style="background-color: var(--color-accent)"
            @click="refreshDiagnostics(true)"
          >
            <RefreshCw :class="{ 'animate-spin': statusStore.checking }" class="h-3.5 w-3.5" />
            <span>Проверить связь</span>
          </button>
        </div>

        <div class="mt-4 space-y-4">
          <div
            :style="
              malInfo?.reachable
                ? {
                    borderColor:
                      'color-mix(in srgb, var(--color-status-completed) 40%, transparent)',
                    backgroundColor:
                      'color-mix(in srgb, var(--color-status-completed) 10%, transparent)',
                  }
                : malInfo?.configured
                  ? {
                      borderColor:
                        'color-mix(in srgb, var(--color-status-planned) 40%, transparent)',
                      backgroundColor:
                        'color-mix(in srgb, var(--color-status-planned) 10%, transparent)',
                    }
                  : {
                      borderColor: 'color-mix(in srgb, var(--color-status-hold) 40%, transparent)',
                      backgroundColor:
                        'color-mix(in srgb, var(--color-status-hold) 10%, transparent)',
                    }
            "
            class="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
          >
            <Check
              v-if="malInfo?.reachable"
              class="mt-0.5 h-4 w-4 shrink-0"
              style="color: var(--color-status-completed)"
            />
            <AlertTriangle
              v-else
              class="mt-0.5 h-4 w-4 shrink-0"
              style="color: var(--color-status-hold)"
            />
            <div>
              <div class="font-semibold">
                {{ malInfo?.message || 'Статус не определён' }}
              </div>
              <div v-if="statusStore.health" class="font-mono-num mt-1 text-xs opacity-85">
                SQLite: активна • Кэш: {{ statusStore.health.stats.cachedTitles }} • В списке:
                {{ statusStore.health.stats.libraryEntries }} • TTL:
                {{ statusStore.health.cacheTtlHours }} ч.
              </div>
            </div>
          </div>

          <div
            class="border-t pt-4 text-xs leading-relaxed"
            style="border-color: var(--color-border); color: var(--color-muted-foreground)"
          >
            <div class="font-semibold" style="color: var(--color-foreground)">
              Как получить и подключить MAL_CLIENT_ID:
            </div>
            <ol class="mt-2 list-decimal space-y-1.5 pl-4">
              <li>
                Войдите на
                <a
                  href="https://myanimelist.net/apiconfig"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-0.5 font-semibold underline"
                  style="color: var(--color-accent)"
                >
                  myanimelist.net/apiconfig
                  <ExternalLink class="h-3 w-3" />
                </a>
                и создайте приложение (<strong>Create ID</strong>) типа <code>web</code>.
              </li>
              <li>
                Скопируйте <strong>Client ID</strong> и запишите в файл <code>AniVault/.env</code> в
                строку <code>MAL_CLIENT_ID="..."</code>.
              </li>
              <li>
                Нажмите <strong>«Проверить связь»</strong> — сервер подхватит ключ из файла
                автоматически.
              </li>
            </ol>
          </div>
        </div>
      </div>

      <!-- Экспорт и Импорт JSON -->
      <div class="space-y-4">
        <div class="flex items-center gap-2.5">
          <Database class="h-5 w-5" style="color: var(--color-status-completed)" />
          <h2 class="font-heading text-base font-bold">Резервное копирование (JSON)</h2>
        </div>

        <div class="divide-y border-t border-b" style="border-color: var(--color-border)">
          <div class="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <div>
              <div class="text-sm font-semibold">Экспорт библиотеки</div>
              <div class="text-xs" style="color: var(--color-muted-foreground)">
                Сохраняет записи просмотра, оценки, заметки и кэш тайтлов в JSON.
              </div>
            </div>
            <button
              type="button"
              :disabled="exporting"
              class="btn-tactile inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:w-auto"
              style="background-color: var(--color-status-completed)"
              @click="handleExport"
            >
              <Download class="h-4 w-4" />
              <span>{{ exporting ? 'Экспорт...' : 'Скачать JSON' }}</span>
            </button>
          </div>

          <div class="space-y-3 py-4" style="border-color: var(--color-border)">
            <div>
              <div class="text-sm font-semibold">Импорт из JSON</div>
              <div class="text-xs" style="color: var(--color-muted-foreground)">
                Восстановление библиотеки из ранее сохранённого файла AniVault.
              </div>
            </div>

            <input
              ref="fileInputRef"
              type="file"
              accept=".json,application/json"
              class="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-accent)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:opacity-90"
              style="color: var(--color-muted-foreground)"
              @change="handleFileSelect"
            />

            <div v-if="pendingImportData" class="space-y-3 pt-1">
              <div class="font-mono-num text-xs font-medium" style="color: var(--color-accent)">
                Файл «{{ pendingFileName }}» готов ({{ pendingImportData.entries.length }} зап.).
              </div>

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
                @click="triggerImport"
              >
                <Upload class="h-4 w-4" />
                <span>{{ importing ? 'Импорт...' : 'Импортировать записи' }}</span>
              </button>
            </div>
          </div>

          <div
            class="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
            style="border-color: var(--color-border)"
          >
            <div>
              <div class="text-sm font-semibold">Демонстрационный набор</div>
              <div class="text-xs" style="color: var(--color-muted-foreground)">
                Добавляет 8 известных тайтлов в кэш и 6 записей для теста.
              </div>
            </div>
            <button
              type="button"
              :disabled="seeding"
              class="btn-tactile w-full shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:bg-[var(--color-surface-2)] disabled:opacity-50 sm:w-auto"
              style="background-color: var(--color-surface-1); border-color: var(--color-border)"
              @click="handleSeedDemo"
            >
              {{ seeding ? 'Загрузка...' : 'Загрузить демо' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Справка (на 2K в 3-й колонке, на ноутбуках и мобильных — ниже во всю ширину) -->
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
              • При увеличении счётчика серий до известного максимума запись автоматически переходит
              в статус <strong>«Просмотрено»</strong> с фиксацией даты завершения.
            </p>
            <p>
              • Метаданные MyAnimeList кэшируются локально в SQLite — библиотека и фильтрация по
              кэшу работают даже без интернета.
            </p>
            <p>
              • Резервная копия JSON включает массив <code>entries</code> с полями
              <code>malId</code>, <code>status</code>, <code>watchedEpisodes</code>,
              <code>score</code>, <code>isFavorite</code>, <code>notes</code> и вложенными
              метаданными <code>anime</code>.
            </p>
          </div>
        </div>
      </div>
    </section>

    <ConfirmModal
      :open="confirmReplaceOpen"
      title="Заменить всю библиотеку?"
      message="Текущие записи вашего списка будут удалены и заменены данными из выбранного JSON-файла."
      confirm-text="Заменить"
      :loading="importing"
      @cancel="confirmReplaceOpen = false"
      @confirm="executeImport"
    />
  </div>
</template>
