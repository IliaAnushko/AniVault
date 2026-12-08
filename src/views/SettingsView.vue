<script setup>
import { Sun, Moon } from '@lucide/vue'
import { useAppStatusStore } from '@/stores/appStatus'
import { useThemeStore } from '@/stores/theme'
import { useSettingsBackup } from '@/composables/useSettingsBackup'
import { useShikimoriImport } from '@/composables/useShikimoriImport'
import { useDemoSeeder } from '@/composables/useEntryActions'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import SettingsMalStatusCard from '@/components/settings/SettingsMalStatusCard.vue'
import SettingsShikimoriImport from '@/components/settings/SettingsShikimoriImport.vue'
import SettingsBackupPanel from '@/components/settings/SettingsBackupPanel.vue'
import SettingsHelpGuide from '@/components/settings/SettingsHelpGuide.vue'

const statusStore = useAppStatusStore()
const themeStore = useThemeStore()

const {
  exporting,
  importing,
  importMode,
  pendingImportData,
  pendingFileName,
  confirmReplaceOpen,
  malInfo,
  refreshDiagnostics,
  handleExport,
  handleFileSelect,
  triggerImport,
  executeImport,
} = useSettingsBackup()

const {
  profileInput: shikiProfileInput,
  loadingPreview: shikiLoadingPreview,
  importing: shikiImporting,
  importMode: shikiImportMode,
  previewData: shikiPreviewData,
  xmlFileName: shikiXmlFileName,
  pendingXmlCount: shikiPendingXmlCount,
  confirmReplaceOpen: shikiConfirmReplaceOpen,
  fetchPreview: fetchShikimoriPreview,
  clearPreview: clearShikimoriPreview,
  handleXmlSelect: handleShikimoriXmlSelect,
  triggerImport: triggerShikimoriImport,
  executeImport: executeShikimoriImport,
  cancelReplace: cancelShikimoriReplace,
} = useShikimoriImport()

const { seeding, seedDemo } = useDemoSeeder({
  successTitle: 'Демо-данные загружены',
  formatDescription: (res) =>
    `Записей добавлено: ${res.createdEntries}, тайтлов в кэше: ${res.cachedTitles}`,
  errorTitle: 'Ошибка загрузки демо-данных',
  onSeeded: () => statusStore.checkHealth(false),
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
          Диагностика MyAnimeList API v2, импорт из Shikimori, оформление и резервные копии JSON.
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
      <div class="space-y-8">
        <SettingsMalStatusCard
          :mal-info="malInfo"
          :health="statusStore.health"
          :checking="statusStore.checking"
          @check="refreshDiagnostics(true)"
        />

        <SettingsShikimoriImport
          v-model:profile-input="shikiProfileInput"
          v-model:import-mode="shikiImportMode"
          :loading-preview="shikiLoadingPreview"
          :importing="shikiImporting"
          :preview-data="shikiPreviewData"
          :xml-file-name="shikiXmlFileName"
          :pending-xml-count="shikiPendingXmlCount"
          @fetch-preview="fetchShikimoriPreview"
          @clear-preview="clearShikimoriPreview"
          @xml-select="handleShikimoriXmlSelect"
          @trigger-import="triggerShikimoriImport"
        />
      </div>

      <SettingsBackupPanel
        v-model:import-mode="importMode"
        :exporting="exporting"
        :importing="importing"
        :seeding="seeding"
        :pending-import-data="pendingImportData"
        :pending-file-name="pendingFileName"
        @export="handleExport"
        @file-select="handleFileSelect"
        @trigger-import="triggerImport"
        @seed-demo="seedDemo"
      />

      <SettingsHelpGuide />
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

    <ConfirmModal
      :open="shikiConfirmReplaceOpen"
      title="Заменить библиотеку данными Shikimori?"
      message="Все текущие записи вашего списка будут удалены и заменены импортированным списком Shikimori."
      confirm-text="Заменить"
      :loading="shikiImporting"
      @cancel="cancelShikimoriReplace"
      @confirm="executeShikimoriImport()"
    />
  </div>
</template>
