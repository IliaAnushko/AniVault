import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = path.resolve(__dirname, '..', '..')
export const ENV_PATH = path.join(ROOT_DIR, '.env')

dotenv.config({ path: ENV_PATH })

export function getPort() {
  return Number(process.env.PORT) || 3001
}

export function getCacheTtlMs() {
  const hours = Number(process.env.MAL_CACHE_TTL_HOURS)
  const validHours = Number.isFinite(hours) && hours > 0 ? hours : 24
  return validHours * 60 * 60 * 1000
}

/**
 * Читает MAL_CLIENT_ID из process.env или свежего .env файла,
 * чтобы добавление ключа в .env не требовало ручного перезапуска сервера.
 */
export function getMalClientId({ refreshFromFile = true } = {}) {
  if (refreshFromFile && fs.existsSync(ENV_PATH)) {
    try {
      const parsed = dotenv.parse(fs.readFileSync(ENV_PATH, 'utf8'))
      if (typeof parsed.MAL_CLIENT_ID === 'string') {
        const trimmed = parsed.MAL_CLIENT_ID.trim()
        if (trimmed) {
          process.env.MAL_CLIENT_ID = trimmed
          return trimmed
        }
      }
    } catch {
      // Игнорируем временную ошибку чтения .env и используем текущее окружение
    }
  }
  return (process.env.MAL_CLIENT_ID || '').trim()
}
