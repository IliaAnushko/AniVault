import { ref } from 'vue'
import { api } from '@/services/api'
import { useLibraryStore } from '@/stores/library'
import { useToastStore } from '@/stores/toast'

/**
 * Управляет модальным окном редактирования записи библиотеки и подтверждением удаления.
 */
export function useEntryEditorModal({
  onSaved,
  onDeleted,
  successTitle = 'Запись обновлена',
  successMessage,
} = {}) {
  const libraryStore = useLibraryStore()
  const toast = useToastStore()

  const editorOpen = ref(false)
  const editingTarget = ref(null)
  const saving = ref(false)
  const deleteTarget = ref(null)
  const deleting = ref(false)

  function openEditor(target) {
    editingTarget.value = target
    editorOpen.value = true
  }

  function closeEditor() {
    editorOpen.value = false
  }

  async function saveEntry(payload) {
    saving.value = true
    try {
      const saved = await libraryStore.upsertEntry(payload)
      if (onSaved) await onSaved(saved)
      editorOpen.value = false
      if (successTitle) {
        const description =
          typeof successMessage === 'function' ? successMessage(saved) : successMessage || ''
        toast.success(successTitle, description)
      }
    } catch (err) {
      toast.error('Ошибка сохранения', err.message)
    } finally {
      saving.value = false
    }
  }

  function askDelete(entry) {
    editorOpen.value = false
    deleteTarget.value = entry
  }

  function cancelDelete() {
    deleteTarget.value = null
  }

  async function confirmDelete() {
    if (!deleteTarget.value) return
    deleting.value = true
    try {
      const targetId = deleteTarget.value.id
      await libraryStore.deleteEntry(targetId)
      deleteTarget.value = null
      if (onDeleted) await onDeleted(targetId)
    } catch (err) {
      toast.error('Ошибка удаления', err.message)
    } finally {
      deleting.value = false
    }
  }

  return {
    editorOpen,
    editingTarget,
    saving,
    deleteTarget,
    deleting,
    openEditor,
    closeEditor,
    saveEntry,
    askDelete,
    cancelDelete,
    confirmDelete,
  }
}

/**
 * Загружает демонстрационный набор данных и обновляет вызывающее представление.
 */
export function useDemoSeeder({
  successTitle = 'Демо-коллекция загружена',
  formatDescription = (res) =>
    `Добавлено записей: ${res.createdEntries}, в кэше тайтлов: ${res.cachedTitles}`,
  errorTitle = 'Не удалось загрузить демо-данные',
  onSeeded,
} = {}) {
  const toast = useToastStore()
  const seeding = ref(false)

  async function seedDemo() {
    seeding.value = true
    try {
      const res = await api.seedDemo()
      toast.success(successTitle, formatDescription(res))
      toast.showAchievements(res.newlyUnlocked)
      if (onSeeded) await onSeeded(res)
    } catch (err) {
      toast.error(errorTitle, err.message)
    } finally {
      seeding.value = false
    }
  }

  return {
    seeding,
    seedDemo,
  }
}
