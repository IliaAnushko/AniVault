import { prisma } from '../lib/prisma.js'
import { AppError, WATCH_STATUSES } from '../constants/domain.js'
import {
  collectAnimeFacets,
  matchesAnimeCriteria,
  matchesScoreBucket,
  parseIdList,
  parseStringList,
} from '../utils/animeFilter.js'
import {
  ensureRussianTitlesForRecords,
  formatAnimeDto,
  getAnimeByMalId,
} from './animeCacheService.js'
import { recalculateAchievements } from './achievementService.js'

const ENTRY_INCLUDE = {
  anime: {
    include: {
      genres: { orderBy: { name: 'asc' } },
      studios: { orderBy: { name: 'asc' } },
    },
  },
}

export function formatWatchEntryDto(entry) {
  if (!entry) return null
  return {
    id: entry.id,
    animeId: entry.animeId,
    status: entry.status,
    watchedEpisodes: entry.watchedEpisodes,
    score: entry.score,
    isFavorite: entry.isFavorite,
    notes: entry.notes,
    startedAt: entry.startedAt,
    finishedAt: entry.finishedAt,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    anime: entry.anime ? formatAnimeDto(entry.anime) : null,
  }
}

function parseOptionalDate(val, fieldName) {
  if (val === undefined) return undefined
  if (val === null || val === '') return null
  const date = new Date(val)
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`Некорректная дата в поле ${fieldName}.`, 400, 'VALIDATION_ERROR')
  }
  return date
}

function validateStatus(status) {
  if (!WATCH_STATUSES.includes(status)) {
    throw new AppError(
      `Недопустимый статус просмотра. Допустимые: ${WATCH_STATUSES.join(', ')}.`,
      400,
      'VALIDATION_ERROR',
    )
  }
}

function validateScore(score) {
  if (score === undefined) return undefined
  if (score === null || score === '') return null
  const num = Number(score)
  if (!Number.isInteger(num) || num < 1 || num > 10) {
    throw new AppError('Оценка должна быть целым числом от 1 до 10.', 400, 'VALIDATION_ERROR')
  }
  return num
}

function validateEpisodes(watchedEpisodes, totalEpisodes) {
  if (watchedEpisodes === undefined) return undefined
  const num = Number(watchedEpisodes)
  if (!Number.isInteger(num) || num < 0) {
    throw new AppError(
      'Количество просмотренных серий не может быть отрицательным.',
      400,
      'VALIDATION_ERROR',
    )
  }
  if (totalEpisodes !== null && totalEpisodes !== undefined && num > totalEpisodes) {
    throw new AppError(
      `Количество просмотренных серий (${num}) не может превышать общее число серий тайтла (${totalEpisodes}).`,
      400,
      'VALIDATION_ERROR',
    )
  }
  return num
}

export async function listLibrary({
  status,
  favorite,
  genreId,
  genreIds,
  studioId,
  studioIds,
  mediaType,
  airingStatus,
  scoreRange = 'all',
  episodesRange = 'all',
  hasNotes,
  q,
  sort = 'updatedAt',
  order = 'desc',
} = {}) {
  const statusList = parseStringList(status)
  for (const s of statusList) {
    validateStatus(s)
  }

  const parsedGenres = parseIdList(genreIds || genreId)
  const parsedStudios = parseIdList(studioIds || studioId)
  const parsedMediaTypes = parseStringList(mediaType)
  const parsedAiring = parseStringList(airingStatus)
  const onlyFavorite = favorite === 'true' || favorite === true
  const onlyWithNotes = hasNotes === 'true' || hasNotes === true

  const allRows = await prisma.watchEntry.findMany({
    include: ENTRY_INCLUDE,
  })
  await ensureRussianTitlesForRecords(allRows.map((entry) => entry.anime).filter(Boolean))
  const allDtos = allRows.map(formatWatchEntryDto)

  const statusCounts = {
    all: allDtos.length,
    favorite: 0,
    ...Object.fromEntries(WATCH_STATUSES.map((s) => [s, 0])),
  }
  for (const dto of allDtos) {
    statusCounts[dto.status] = (statusCounts[dto.status] || 0) + 1
    if (dto.isFavorite) statusCounts.favorite++
  }

  const facets = {
    ...collectAnimeFacets(allDtos.map((d) => d.anime).filter(Boolean)),
    statusCounts,
  }

  const filtered = allDtos.filter((entry) => {
    if (statusList.length > 0 && !statusList.includes(entry.status)) return false
    if (onlyFavorite && !entry.isFavorite) return false
    if (onlyWithNotes && !(entry.notes && entry.notes.trim().length > 0)) return false
    if (!matchesScoreBucket(entry.score, scoreRange)) return false

    return matchesAnimeCriteria(
      entry.anime,
      {
        q,
        genreIds: parsedGenres,
        studioIds: parsedStudios,
        mediaTypes: parsedMediaTypes,
        airingStatuses: parsedAiring,
        episodesRange,
      },
      { notes: entry.notes },
    )
  })

  const dir = order === 'asc' ? 1 : -1
  filtered.sort((a, b) => {
    if (sort === 'title') {
      return dir * (a.anime?.title || '').localeCompare(b.anime?.title || '', 'ru')
    }
    if (sort === 'score') {
      const sa = a.score ?? -1
      const sb = b.score ?? -1
      if (sa !== sb) return dir * (sa - sb)
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    }
    if (sort === 'meanScore') {
      const ma = a.anime?.meanScore ?? -1
      const mb = b.anime?.meanScore ?? -1
      if (ma !== mb) return dir * (ma - mb)
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    }
    if (sort === 'totalEpisodes') {
      const ea = a.anime?.totalEpisodes ?? -1
      const eb = b.anime?.totalEpisodes ?? -1
      if (ea !== eb) return dir * (ea - eb)
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    }
    if (sort === 'progress') {
      const pa = a.anime?.totalEpisodes
        ? a.watchedEpisodes / a.anime.totalEpisodes
        : a.watchedEpisodes / 1000
      const pb = b.anime?.totalEpisodes
        ? b.watchedEpisodes / b.anime.totalEpisodes
        : b.watchedEpisodes / 1000
      if (pa !== pb) return dir * (pa - pb)
      return dir * (a.watchedEpisodes - b.watchedEpisodes)
    }
    if (sort === 'createdAt') {
      return dir * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    }
    return dir * (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime())
  })

  return {
    entries: filtered,
    genres: facets.genres,
    facets,
    totalAll: allDtos.length,
  }
}

export async function getOverviewData() {
  const [watching, favorites, recent] = await Promise.all([
    prisma.watchEntry.findMany({
      where: { status: 'watching' },
      include: ENTRY_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.watchEntry.findMany({
      where: { isFavorite: true },
      include: ENTRY_INCLUDE,
      orderBy: [{ score: 'desc' }, { updatedAt: 'desc' }],
    }),
    prisma.watchEntry.findMany({
      include: ENTRY_INCLUDE,
      orderBy: { updatedAt: 'desc' },
      take: 8,
    }),
  ])

  await ensureRussianTitlesForRecords(
    [...watching, ...favorites, ...recent].map((entry) => entry.anime).filter(Boolean),
  )

  return {
    watching: watching.map(formatWatchEntryDto),
    favorites: favorites.map(formatWatchEntryDto),
    recent: recent.map(formatWatchEntryDto),
  }
}

export async function upsertLibraryEntry({
  malId,
  status = 'plan_to_watch',
  watchedEpisodes,
  score,
  isFavorite,
  notes,
  startedAt,
  finishedAt,
  autoComplete = true,
}) {
  const numericMalId = Number(malId)
  if (!Number.isInteger(numericMalId) || numericMalId <= 0) {
    throw new AppError('Некорректный идентификатор тайтла malId.', 400, 'VALIDATION_ERROR')
  }

  validateStatus(status)

  let anime = await prisma.animeCache.findUnique({
    where: { malId: numericMalId },
    include: { watchEntry: true },
  })
  if (!anime) {
    await getAnimeByMalId(numericMalId)
    anime = await prisma.animeCache.findUnique({
      where: { malId: numericMalId },
      include: { watchEntry: true },
    })
  }
  if (!anime) {
    throw new AppError('Тайтл не найден в локальном кэше.', 404, 'NOT_FOUND')
  }

  const existing = anime.watchEntry
  let nextStatus = status
  let nextEpisodes =
    watchedEpisodes !== undefined
      ? validateEpisodes(watchedEpisodes, anime.totalEpisodes)
      : (existing?.watchedEpisodes ?? 0)

  if (nextStatus === 'completed' && watchedEpisodes === undefined && anime.totalEpisodes) {
    nextEpisodes = anime.totalEpisodes
  }

  if (
    autoComplete &&
    anime.totalEpisodes &&
    nextEpisodes === anime.totalEpisodes &&
    nextStatus !== 'completed'
  ) {
    nextStatus = 'completed'
  }

  const nextScore = score !== undefined ? validateScore(score) : (existing?.score ?? null)
  const nextFavorite =
    isFavorite !== undefined ? Boolean(isFavorite) : (existing?.isFavorite ?? false)
  const nextNotes =
    notes !== undefined ? (String(notes).trim() ? String(notes) : null) : (existing?.notes ?? null)

  let nextStartedAt = parseOptionalDate(startedAt, 'startedAt')
  if (nextStartedAt === undefined) {
    nextStartedAt = existing?.startedAt ?? (nextStatus === 'watching' ? new Date() : null)
  }

  let nextFinishedAt = parseOptionalDate(finishedAt, 'finishedAt')
  if (nextFinishedAt === undefined) {
    nextFinishedAt = existing?.finishedAt ?? (nextStatus === 'completed' ? new Date() : null)
  }
  if (nextStatus === 'completed' && !nextFinishedAt && finishedAt === undefined) {
    nextFinishedAt = new Date()
  }

  return prisma.$transaction(async (tx) => {
    const saved = await tx.watchEntry.upsert({
      where: { animeId: anime.id },
      update: {
        status: nextStatus,
        watchedEpisodes: nextEpisodes,
        score: nextScore,
        isFavorite: nextFavorite,
        notes: nextNotes,
        startedAt: nextStartedAt,
        finishedAt: nextFinishedAt,
      },
      create: {
        animeId: anime.id,
        status: nextStatus,
        watchedEpisodes: nextEpisodes,
        score: nextScore,
        isFavorite: nextFavorite,
        notes: nextNotes,
        startedAt: nextStartedAt,
        finishedAt: nextFinishedAt,
      },
      include: ENTRY_INCLUDE,
    })

    const { newlyUnlocked } = await recalculateAchievements(tx)
    return {
      entry: formatWatchEntryDto(saved),
      newlyUnlocked,
    }
  })
}

export async function updateEntryById(entryId, patch = {}) {
  const id = Number(entryId)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Некорректный идентификатор записи.', 400, 'VALIDATION_ERROR')
  }

  const existing = await prisma.watchEntry.findUnique({
    where: { id },
    include: { anime: true },
  })
  if (!existing) {
    throw new AppError('Запись в библиотеке не найдена.', 404, 'NOT_FOUND')
  }

  return upsertLibraryEntry({
    malId: existing.anime.malId,
    status: patch.status ?? existing.status,
    watchedEpisodes: patch.watchedEpisodes,
    score: patch.score,
    isFavorite: patch.isFavorite,
    notes: patch.notes,
    startedAt: patch.startedAt,
    finishedAt: patch.finishedAt,
    autoComplete: patch.autoComplete ?? true,
  })
}

export async function incrementEntryEpisode(entryId, delta = 1) {
  const id = Number(entryId)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Некорректный идентификатор записи.', 400, 'VALIDATION_ERROR')
  }

  const existing = await prisma.watchEntry.findUnique({
    where: { id },
    include: { anime: true },
  })
  if (!existing) {
    throw new AppError('Запись в библиотеке не найдена.', 404, 'NOT_FOUND')
  }

  const step = Number(delta)
  if (!Number.isInteger(step)) {
    throw new AppError('Шаг изменения серий должен быть целым числом.', 400, 'VALIDATION_ERROR')
  }

  const targetEpisodes = existing.watchedEpisodes + step
  validateEpisodes(targetEpisodes, existing.anime.totalEpisodes)

  let nextStatus = existing.status
  let nextFinishedAt = existing.finishedAt
  let nextStartedAt = existing.startedAt

  if (targetEpisodes > 0 && nextStatus === 'plan_to_watch') {
    nextStatus = 'watching'
    if (!nextStartedAt) nextStartedAt = new Date()
  }

  if (
    existing.anime.totalEpisodes &&
    targetEpisodes === existing.anime.totalEpisodes &&
    nextStatus !== 'completed'
  ) {
    nextStatus = 'completed'
    if (!nextFinishedAt) nextFinishedAt = new Date()
  }

  return prisma.$transaction(async (tx) => {
    const saved = await tx.watchEntry.update({
      where: { id },
      data: {
        watchedEpisodes: targetEpisodes,
        status: nextStatus,
        startedAt: nextStartedAt,
        finishedAt: nextFinishedAt,
      },
      include: ENTRY_INCLUDE,
    })
    const { newlyUnlocked } = await recalculateAchievements(tx)
    return {
      entry: formatWatchEntryDto(saved),
      newlyUnlocked,
    }
  })
}

export async function deleteEntryById(entryId) {
  const id = Number(entryId)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Некорректный идентификатор записи.', 400, 'VALIDATION_ERROR')
  }

  const existing = await prisma.watchEntry.findUnique({ where: { id } })
  if (!existing) {
    throw new AppError('Запись в библиотеке не найдена.', 404, 'NOT_FOUND')
  }

  await prisma.$transaction(async (tx) => {
    await tx.watchEntry.delete({ where: { id } })
    await recalculateAchievements(tx)
  })

  return { deletedId: id }
}

export async function listLibraryGenres() {
  return prisma.genre.findMany({
    where: {
      animes: {
        some: {
          watchEntry: { isNot: null },
        },
      },
    },
    orderBy: { name: 'asc' },
  })
}
