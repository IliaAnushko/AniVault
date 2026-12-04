import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'anivault-theme'

export const useThemeStore = defineStore('theme', () => {
  const initial =
    typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === 'light'
      ? 'light'
      : 'dark'

  const theme = ref(initial)
  const isDark = computed(() => theme.value === 'dark')

  function applyTheme(next) {
    theme.value = next
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next === 'dark')
      document.documentElement.style.colorScheme = next
    }
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Игнорируем ошибку доступа к localStorage
    }
  }

  function toggleTheme() {
    applyTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  function initTheme() {
    applyTheme(theme.value)
  }

  return { theme, isDark, toggleTheme, applyTheme, initTheme }
})
