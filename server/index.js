import express from 'express'
import cors from 'cors'
import { getPort } from './lib/env.js'
import { prisma } from './lib/prisma.js'
import { ensureAchievementCatalog } from './services/achievementService.js'
import apiRouter from './routes/api.js'

const app = express()
const port = getPort()

app.use(cors())
app.use(express.json({ limit: '10mb' }))

app.use('/api', apiRouter)

app.use('/api/*', (_req, res) => {
  res.status(404).json({
    error: 'API маршрут не найден.',
    code: 'NOT_FOUND',
  })
})

app.use((err, _req, res, _next) => {
  const status = err.status || 500
  const code = err.code || 'INTERNAL_ERROR'
  if (status >= 500) {
    console.error(`[AniVault API Error] ${code}:`, err)
  }
  res.status(status).json({
    error: err.message || 'Внутренняя ошибка сервера.',
    code,
    details: err.details || undefined,
  })
})

async function start() {
  await prisma.$connect()
  await ensureAchievementCatalog(prisma)

  const server = app.listen(port, () => {
    console.log(`[AniVault API] Сервер запущен на http://localhost:${port}`)
  })

  const shutdown = async () => {
    server.close(async () => {
      await prisma.$disconnect()
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

start().catch((err) => {
  console.error('[AniVault API] Ошибка запуска сервера:', err)
  process.exit(1)
})
