import { ref } from 'vue'
import { defineStore } from 'pinia'

let seq = 1

export const useToastStore = defineStore('toast', () => {
  const items = ref([])

  function remove(id) {
    items.value = items.value.filter((t) => t.id !== id)
  }

  function push({ title, message = '', type = 'info', duration = 4000 }) {
    const id = seq++
    items.value.push({ id, title, message, type })
    if (duration > 0) {
      setTimeout(() => remove(id), duration)
    }
    return id
  }

  function success(title, message = '') {
    return push({ title, message, type: 'success', duration: 3500 })
  }

  function error(title, message = '') {
    return push({ title, message, type: 'error', duration: 5500 })
  }

  function warning(title, message = '') {
    return push({ title, message, type: 'warning', duration: 4800 })
  }

  function showAchievements(list) {
    if (!Array.isArray(list) || list.length === 0) return
    for (const ach of list) {
      push({
        title: `Достижение открыто: ${ach.title}`,
        message: ach.description,
        type: 'achievement',
        duration: 6000,
      })
    }
  }

  return { items, push, remove, success, error, warning, showAchievements }
})
