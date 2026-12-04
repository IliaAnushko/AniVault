<script setup>
import { ref, watch } from 'vue'
import { Download, Upload, Database } from '@lucide/vue'

const props = defineProps({
  exporting: {
    type: Boolean,
    default: false,
  },
  importing: {
    type: Boolean,
    default: false,
  },
  seeding: {
    type: Boolean,
    default: false,
  },
  pendingImportData: {
    type: Object,
    default: null,
  },
  pendingFileName: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['export', 'fileSelect', 'triggerImport', 'seedDemo'])

const importMode = defineModel('importMode', { type: String, default: 'merge' })
const fileInputEl = ref(null)

watch(
  () => props.pendingFileName,
  (nextName) => {
    if (!nextName && fileInputEl.value) {
      fileInputEl.value.value = ''
    }
  },
)
</script>

<template>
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
          @click="emit('export')"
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
          ref="fileInputEl"
          type="file"
          accept=".json,application/json"
          class="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-accent)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:opacity-90"
          style="color: var(--color-muted-foreground)"
          @change="emit('fileSelect', $event)"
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
            @click="emit('triggerImport')"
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
          @click="emit('seedDemo')"
        >
          {{ seeding ? 'Загрузка...' : 'Загрузить демо' }}
        </button>
      </div>
    </div>
  </div>
</template>
