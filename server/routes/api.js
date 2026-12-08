import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { getCacheTtlMs, getMalClientId } from '../lib/env.js'
import { checkMalConnectivity } from '../services/malClient.js'
import * as animeCacheService from '../services/animeCacheService.js'
import * as libraryService from '../services/libraryService.js'
import * as statsService from '../services/statsService.js'
import * as achievementService from '../services/achievementService.js'
import * as backupService from '../services/backupService.js'
import * as shikimoriImportService from '../services/shikimoriImportService.js'
import { seedDemoCatalogAndLibrary } from '../services/demoSeedService.js'

const router = Router()

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
}

// Проверка состояния системы, БД и MAL API v2
router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const checkMal = req.query.checkMal === 'true'
    const [dbCount, entryCount] = await Promise.all([
      prisma.animeCache.count(),
      prisma.watchEntry.count(),
    ])
    const malClientId = getMalClientId({ refreshFromFile: true })
    const mal = checkMal
      ? await checkMalConnectivity()
      : {
          configured: Boolean(malClientId),
          reachable: null,
          status: malClientId ? 'configured' : 'not_configured',
          message: malClientId
            ? 'MAL_CLIENT_ID задан в .env (нажмите проверку связи для тестового запроса)'
            : 'MAL_CLIENT_ID не задан в .env',
        }

    res.json({
      ok: true,
      db: 'connected',
      cacheTtlHours: Math.round(getCacheTtlMs() / (60 * 60 * 1000)),
      stats: { cachedTitles: dbCount, libraryEntries: entryCount },
      mal,
    })
  }),
)

// Каталог MAL (поиск, топы, сезоны, локальный кэш + фасетные фильтры)
router.get(
  '/anime/catalog',
  asyncHandler(async (req, res) => {
    const result = await animeCacheService.getCatalog({
      mode: req.query.mode || 'ranking',
      q: req.query.q || '',
      rankingType: req.query.rankingType || 'all',
      year: req.query.year,
      season: req.query.season,
      limit: req.query.limit,
      offset: req.query.offset,
      forceRefresh: req.query.refresh === 'true',
      genreIds: req.query.genreIds,
      genreId: req.query.genreId,
      studioIds: req.query.studioIds,
      mediaType: req.query.mediaType,
      airingStatus: req.query.airingStatus,
      minScore: req.query.minScore,
      episodesRange: req.query.episodesRange,
      inLibrary: req.query.inLibrary,
      sort: req.query.sort,
      order: req.query.order,
    })
    res.json(result)
  }),
)

// Детальная карточка аниме по MAL ID
router.get(
  '/anime/:malId',
  asyncHandler(async (req, res) => {
    const result = await animeCacheService.getAnimeByMalId(req.params.malId, {
      forceRefresh: req.query.refresh === 'true',
    })
    res.json(result)
  }),
)

// Обзор (главная): текущее, избранное, недавние обновления
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const overview = await libraryService.getOverviewData()
    res.json(overview)
  }),
)

// Персональная библиотека (фасеты, мультифильтры и сортировка)
router.get(
  '/library',
  asyncHandler(async (req, res) => {
    const result = await libraryService.listLibrary({
      status: req.query.status,
      favorite: req.query.favorite,
      genreId: req.query.genreId,
      genreIds: req.query.genreIds,
      studioId: req.query.studioId,
      studioIds: req.query.studioIds,
      mediaType: req.query.mediaType,
      airingStatus: req.query.airingStatus,
      scoreRange: req.query.scoreRange,
      episodesRange: req.query.episodesRange,
      hasNotes: req.query.hasNotes,
      q: req.query.q,
      sort: req.query.sort,
      order: req.query.order,
    })
    res.json(result)
  }),
)

router.post(
  '/library',
  asyncHandler(async (req, res) => {
    const result = await libraryService.upsertLibraryEntry(req.body || {})
    res.status(201).json(result)
  }),
)

router.patch(
  '/library/:id',
  asyncHandler(async (req, res) => {
    const result = await libraryService.updateEntryById(req.params.id, req.body || {})
    res.json(result)
  }),
)

router.post(
  '/library/:id/increment',
  asyncHandler(async (req, res) => {
    const delta = req.body?.delta ?? 1
    const result = await libraryService.incrementEntryEpisode(req.params.id, delta)
    res.json(result)
  }),
)

router.delete(
  '/library/:id',
  asyncHandler(async (req, res) => {
    const result = await libraryService.deleteEntryById(req.params.id)
    res.json(result)
  }),
)

// Статистика и достижения
router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [stats, achievements] = await Promise.all([
      statsService.getLibraryStats(),
      achievementService.listAchievements(),
    ])
    res.json({ stats, achievements })
  }),
)

router.get(
  '/achievements',
  asyncHandler(async (_req, res) => {
    const achievements = await achievementService.listAchievements()
    res.json({ achievements })
  }),
)

// Экспорт и импорт резервной копии JSON
router.get(
  '/backup/export',
  asyncHandler(async (req, res) => {
    const payload = await backupService.exportBackup()
    if (req.query.download === 'true') {
      const dateStr = new Date().toISOString().slice(0, 10)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="anivault-backup-${dateStr}.json"`)
    }
    res.json(payload)
  }),
)

router.post(
  '/backup/import',
  asyncHandler(async (req, res) => {
    const mode = req.body?.mode || 'merge'
    const payload = req.body?.data ?? req.body
    const result = await backupService.importBackup(payload, { mode })
    res.json(result)
  }),
)

// Импорт профиля и XML-экспорта из Shikimori
router.get(
  '/import/shikimori/preview',
  asyncHandler(async (req, res) => {
    const result = await shikimoriImportService.previewShikimoriProfile(req.query.profile)
    res.json(result)
  }),
)

router.post(
  '/import/shikimori',
  asyncHandler(async (req, res) => {
    const { profile, mode = 'merge', entries } = req.body || {}
    const result = await shikimoriImportService.importShikimoriProfile({
      profile,
      mode,
      entries,
    })
    res.json(result)
  }),
)

router.post(
  '/import/shikimori/xml',
  asyncHandler(async (req, res) => {
    const { xml, mode = 'merge' } = req.body || {}
    const result = await shikimoriImportService.importShikimoriXml({ xml, mode })
    res.json(result)
  }),
)

// Демо-наполнение для проверки функционала до настройки MAL_CLIENT_ID
router.post(
  '/demo/seed',
  asyncHandler(async (_req, res) => {
    const result = await seedDemoCatalogAndLibrary()
    res.json(result)
  }),
)

export default router
