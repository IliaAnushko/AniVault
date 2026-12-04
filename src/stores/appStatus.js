import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/services/api'

export const useAppStatusStore = defineStore('appStatus', () => {
  const health = ref(null)
  const checking = ref(false)
  const lastError = ref(null)

  async function checkHealth(checkMal = false) {
    checking.value = true
    lastError.value = null
    try {
      health.value = await api.getHealth(checkMal)
      return health.value
    } catch (err) {
      lastError.value = err.message
      return null
    } finally {
      checking.value = false
    }
  }

  return { health, checking, lastError, checkHealth }
})
