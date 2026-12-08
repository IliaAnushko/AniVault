import { ref } from 'vue'
import { api } from '@/services/api'
import { useAppStatusStore } from '@/stores/appStatus'
import { useToastStore } from '@/stores/toast'

/**
 * Управляет предпросмотром и импортом библиотеки из публичного профиля Shikimori или XML-экспорта.
 */
export function useShikimoriImport() {
  const statusStore = useAppStatusStore()
  const toast = useToastStore()

  const profileInput = ref('')
  const loadingPreview = ref(false)
  const importing = ref(false)
  const importMode = ref('merge')
  const previewData = ref(null)

  const xmlFileName = ref('')
  const pendingXmlText = ref('')
  const pendingXmlCount = ref(0)

  const confirmReplaceOpen = ref(false)
  const pendingReplaceTarget = ref(null) // 'profile' | 'xml'

  async function fetchPreview() {
    const raw = profileInput.value.trim()
    if (!raw) {
      toast.warning('Укажите профиль', 'Введите ник или ссылку на профиль Shikimori.')
      return
    }

    loadingPreview.value = true
    previewData.value = null
    try {
      const data = await api.previewShikimoriProfile(raw)
      previewData.value = data
      if (data.totalEntries === 0) {
        toast.warning('Список пуст', `В профиле «${data.user.nickname}» нет записей аниме.`)
      }
    } catch (err) {
      toast.error('Не удалось загрузить профиль Shikimori', err.message)
    } finally {
      loadingPreview.value = false
    }
  }

  function clearPreview() {
    previewData.value = null
  }

  function handleXmlSelect(event) {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      const matches = content.match(/<anime>/gi)
      if (!matches || matches.length === 0) {
        toast.error(
          'Неверный XML-файл',
          'В файле не найдены записи <anime>. Используйте экспорт списка с Shikimori или MyAnimeList.',
        )
        return
      }
      pendingXmlText.value = content
      pendingXmlCount.value = matches.length
      xmlFileName.value = file.name
    }
    reader.readAsText(file, 'utf-8')
  }

  function triggerImport(target = 'profile') {
    if (target === 'profile' && !previewData.value?.entries?.length) return
    if (target === 'xml' && !pendingXmlText.value) return

    if (importMode.value === 'replace') {
      pendingReplaceTarget.value = target
      confirmReplaceOpen.value = true
    } else {
      executeImport(target)
    }
  }

  async function executeImport(explicitTarget) {
    const target = explicitTarget || pendingReplaceTarget.value || 'profile'
    importing.value = true
    try {
      let res
      if (target === 'xml') {
        res = await api.importShikimoriXml(pendingXmlText.value, importMode.value)
        pendingXmlText.value = ''
        pendingXmlCount.value = 0
        xmlFileName.value = ''
      } else {
        res = await api.importShikimoriProfile({
          profile: previewData.value?.user || profileInput.value,
          mode: importMode.value,
          entries: previewData.value?.entries,
        })
        previewData.value = null
      }

      confirmReplaceOpen.value = false
      pendingReplaceTarget.value = null
      toast.success('Импорт из Shikimori завершён', `Импортировано тайтлов: ${res.importedCount}`)
      toast.showAchievements(res.newlyUnlocked)
      await statusStore.checkHealth(false)
    } catch (err) {
      toast.error('Ошибка импорта из Shikimori', err.message)
    } finally {
      importing.value = false
    }
  }

  function cancelReplace() {
    confirmReplaceOpen.value = false
    pendingReplaceTarget.value = null
  }

  return {
    profileInput,
    loadingPreview,
    importing,
    importMode,
    previewData,
    xmlFileName,
    pendingXmlCount,
    confirmReplaceOpen,
    fetchPreview,
    clearPreview,
    handleXmlSelect,
    triggerImport,
    executeImport,
    cancelReplace,
  }
}
