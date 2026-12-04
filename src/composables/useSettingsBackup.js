import { computed, onMounted, ref } from 'vue'
import { api } from '@/services/api'
import { useAppStatusStore } from '@/stores/appStatus'
import { useToastStore } from '@/stores/toast'

/**
 * Управляет диагностикой подключения MyAnimeList API v2, JSON-экспортом и восстановлением из файла.
 */
export function useSettingsBackup() {
  const statusStore = useAppStatusStore()
  const toast = useToastStore()

  const exporting = ref(false)
  const importing = ref(false)
  const importMode = ref('merge')
  const pendingImportData = ref(null)
  const pendingFileName = ref('')
  const confirmReplaceOpen = ref(false)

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
      await statusStore.checkHealth(false)
    } catch (err) {
      toast.error('Ошибка импорта', err.message)
    } finally {
      importing.value = false
    }
  }

  onMounted(() => {
    statusStore.checkHealth(false)
  })

  return {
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
  }
}
