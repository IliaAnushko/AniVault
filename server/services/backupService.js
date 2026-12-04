import { prisma } from '../lib/prisma.js'
import { AppError, WATCH_STATUSES } from '../constants/domain.js'
import { extractRussianTitle } from './malClient.js'
import { getAnimeByMalId, upsertAnimeCache } from './animeCacheService.js'
import { recalculateAchievements } from './achievementService.js'

export async function exportBackup() {
  const entries = await prisma.watchEntry.findMany({
    include: {
      anime: {
        include: {
          genres: true,
          studios: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  return {
    app: 'AniVault',
    version: '1.00',
    exportedAt: new Date().toISOString(),
    totalEntries: entries.length,
    entries: entries.map((entry) => {
      const synonyms = entry.anime.synonymsJson ? JSON.parse(entry.anime.synonymsJson) : []
      return {
        malId: entry.anime.malId,
        status: entry.status,
        watchedEpisodes: entry.watchedEpisodes,
        score: entry.score,
        isFavorite: entry.isFavorite,
        notes: entry.notes,
        startedAt: entry.startedAt ? entry.startedAt.toISOString() : null,
        finishedAt: entry.finishedAt ? entry.finishedAt.toISOString() : null,
        anime: {
          malId: entry.anime.malId,
          title: entry.anime.title,
          titleRu: extractRussianTitle(synonyms),
          titleEn: entry.anime.titleEn,
          titleJa: entry.anime.titleJa,
          synonyms,
          synopsis: entry.anime.synopsis,
          mediaType: entry.anime.mediaType,
          airingStatus: entry.anime.airingStatus,
          totalEpisodes: entry.anime.totalEpisodes,
          averageEpisodeDuration: entry.anime.averageEpisodeDuration,
          meanScore: entry.anime.meanScore,
          rank: entry.anime.rank,
          popularity: entry.anime.popularity,
          startDate: entry.anime.startDate,
          endDate: entry.anime.endDate,
          seasonYear: entry.anime.seasonYear,
          seasonName: entry.anime.seasonName,
          posterUrl: entry.anime.posterUrl,
          posterLargeUrl: entry.anime.posterLargeUrl,
          genres: entry.anime.genres.map((g) => ({ id: g.id, name: g.name })),
          studios: entry.anime.studios.map((s) => ({ id: s.id, name: s.name })),
        },
      }
    }),
  }
}

function validateImportItem(item, index) {
  if (!item || typeof item !== 'object') {
    throw new AppError(`Запись #${index + 1} имеет неверный формат.`, 400, 'VALIDATION_ERROR')
  }
  const malId = Number(item.malId ?? item.anime?.malId)
  if (!Number.isInteger(malId) || malId <= 0) {
    throw new AppError(`Запись #${index + 1}: некорректный malId.`, 400, 'VALIDATION_ERROR')
  }
  if (!WATCH_STATUSES.includes(item.status)) {
    throw new AppError(
      `Запись #${index + 1} (malId ${malId}): недопустимый статус "${item.status}".`,
      400,
      'VALIDATION_ERROR',
    )
  }
  const watchedEpisodes = Number(item.watchedEpisodes ?? 0)
  if (!Number.isInteger(watchedEpisodes) || watchedEpisodes < 0) {
    throw new AppError(
      `Запись #${index + 1} (malId ${malId}): некорректное количество серий.`,
      400,
      'VALIDATION_ERROR',
    )
  }
  const totalEpisodes = item.anime?.totalEpisodes
  if (typeof totalEpisodes === 'number' && totalEpisodes > 0 && watchedEpisodes > totalEpisodes) {
    throw new AppError(
      `Запись #${index + 1} (malId ${malId}): серий (${watchedEpisodes}) больше, чем всего (${totalEpisodes}).`,
      400,
      'VALIDATION_ERROR',
    )
  }
  if (item.score !== null && item.score !== undefined) {
    const score = Number(item.score)
    if (!Number.isInteger(score) || score < 1 || score > 10) {
      throw new AppError(
        `Запись #${index + 1} (malId ${malId}): оценка должна быть от 1 до 10.`,
        400,
        'VALIDATION_ERROR',
      )
    }
  }
}

export async function importBackup(payload, { mode = 'merge' } = {}) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.entries)) {
    throw new AppError(
      'Неверный формат JSON: ожидается объект с массивом entries.',
      400,
      'VALIDATION_ERROR',
    )
  }
  if (!['merge', 'replace'].includes(mode)) {
    throw new AppError('Недопустимый режим импорта (merge или replace).', 400, 'VALIDATION_ERROR')
  }

  payload.entries.forEach(validateImportItem)

  // Для записей без встроенных метаданных anime заранее проверяем локальный кэш или подтягиваем из MAL
  for (const item of payload.entries) {
    const malId = Number(item.malId ?? item.anime?.malId)
    if (!item.anime || !item.anime.title) {
      const existing = await prisma.animeCache.findUnique({ where: { malId } })
      if (!existing) {
        await getAnimeByMalId(malId)
      }
    }
  }

  return prisma.$transaction(async (tx) => {
    if (mode === 'replace') {
      await tx.watchEntry.deleteMany()
    }

    let importedCount = 0
    for (const item of payload.entries) {
      const malId = Number(item.malId ?? item.anime?.malId)
      let animeRecord
      if (item.anime && item.anime.title) {
        animeRecord = await upsertAnimeCache(
          {
            ...item.anime,
            malId,
          },
          tx,
        )
      } else {
        animeRecord = await tx.animeCache.findUnique({ where: { malId } })
      }

      if (!animeRecord) continue

      const total = animeRecord.totalEpisodes
      const watched = Number(item.watchedEpisodes ?? 0)
      if (total !== null && watched > total) {
        throw new AppError(
          `Тайтл "${animeRecord.title}": серий (${watched}) больше, чем всего (${total}).`,
          400,
          'VALIDATION_ERROR',
        )
      }

      const startedAt = item.startedAt ? new Date(item.startedAt) : null
      const finishedAt = item.finishedAt ? new Date(item.finishedAt) : null

      await tx.watchEntry.upsert({
        where: { animeId: animeRecord.id },
        update: {
          status: item.status,
          watchedEpisodes: watched,
          score: item.score ?? null,
          isFavorite: Boolean(item.isFavorite),
          notes: item.notes ?? null,
          startedAt: startedAt && !Number.isNaN(startedAt.getTime()) ? startedAt : null,
          finishedAt: finishedAt && !Number.isNaN(finishedAt.getTime()) ? finishedAt : null,
        },
        create: {
          animeId: animeRecord.id,
          status: item.status,
          watchedEpisodes: watched,
          score: item.score ?? null,
          isFavorite: Boolean(item.isFavorite),
          notes: item.notes ?? null,
          startedAt: startedAt && !Number.isNaN(startedAt.getTime()) ? startedAt : null,
          finishedAt: finishedAt && !Number.isNaN(finishedAt.getTime()) ? finishedAt : null,
        },
      })
      importedCount++
    }

    const { newlyUnlocked } = await recalculateAchievements(tx)
    return {
      importedCount,
      mode,
      newlyUnlocked,
    }
  })
}
