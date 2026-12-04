import { prisma } from '../lib/prisma.js'
import { getCacheTtlMs } from '../lib/env.js'
import { AppError, getCurrentSeasonInfo, RANKING_TYPES, SEASONS } from '../constants/domain.js'
import { translateGenreName } from '../constants/genres.js'
import {
  collectAnimeFacets,
  matchesAnimeCriteria,
  parseIdList,
  parseStringList,
  sortAnimeList,
} from '../utils/animeFilter.js'
import * as malClient from './malClient.js'

const ANIME_INCLUDE = {
  genres: { orderBy: { name: 'asc' } },
  studios: { orderBy: { name: 'asc' } },
  watchEntry: true,
}

export function isCacheFresh(cachedAt) {
  if (!cachedAt) return false
  return Date.now() - new Date(cachedAt).getTime() < getCacheTtlMs()
}

const MISSING_RU_COOLDOWN_MS = 6 * 60 * 60 * 1000
const missingRuCheckedAt = new Map()
const inFlightRuByMalId = new Map()

function parseSynonymsJson(synonymsJson) {
  if (!synonymsJson) return []
  try {
    const parsed = JSON.parse(synonymsJson)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function ensureRussianTitlesForRecords(records = []) {
  const rows = (Array.isArray(records) ? records : []).filter((r) => r && r.malId)
  if (rows.length === 0) return

  const now = Date.now()
  const needRows = []
  const needIdsSet = new Set()

  for (const row of rows) {
    const synonyms = parseSynonymsJson(row.synonymsJson)
    if (malClient.extractRussianTitle(synonyms)) continue
    const lastMiss = missingRuCheckedAt.get(row.malId)
    if (lastMiss && now - lastMiss < MISSING_RU_COOLDOWN_MS) continue
    needRows.push(row)
    needIdsSet.add(row.malId)
  }

  if (needIdsSet.size === 0) return

  const idsToFetch = [...needIdsSet].filter((id) => !inFlightRuByMalId.has(id))
  if (idsToFetch.length > 0) {
    const batchPromise = malClient.fetchRussianTitlesDetailed(idsToFetch).finally(() => {
      for (const id of idsToFetch) {
        inFlightRuByMalId.delete(id)
      }
    })
    for (const id of idsToFetch) {
      inFlightRuByMalId.set(id, batchPromise)
    }
  }

  const settledBatches = await Promise.all([
    ...new Set([...needIdsSet].map((id) => inFlightRuByMalId.get(id)).filter(Boolean)),
  ])
  const ruMap = new Map()
  const checkedSet = new Set()
  for (const batch of settledBatches) {
    for (const [id, title] of batch.titles.entries()) {
      ruMap.set(id, title)
    }
    for (const id of batch.checkedIds) {
      checkedSet.add(id)
    }
  }

  for (const id of needIdsSet) {
    if (ruMap.has(id)) {
      missingRuCheckedAt.delete(id)
    } else if (checkedSet.has(id)) {
      missingRuCheckedAt.set(id, now)
    }
  }

  const updates = []
  const seenUpdateIds = new Set()
  for (const row of needRows) {
    const ru = ruMap.get(row.malId)
    if (!ru) continue
    const merged = malClient.mergeRussianSynonym(parseSynonymsJson(row.synonymsJson), ru)
    const nextJson = JSON.stringify(merged)
    row.synonymsJson = nextJson
    if (!seenUpdateIds.has(row.malId)) {
      seenUpdateIds.add(row.malId)
      updates.push({ malId: row.malId, synonymsJson: nextJson })
    }
  }

  if (updates.length > 0) {
    await prisma.$transaction(
      updates.map((u) =>
        prisma.animeCache.update({
          where: { malId: u.malId },
          data: { synonymsJson: u.synonymsJson },
        }),
      ),
    )
  }
}

export function formatAnimeDto(record, extra = {}) {
  if (!record) return null
  const synonyms = parseSynonymsJson(record.synonymsJson)
  const titleRu = malClient.extractRussianTitle(synonyms)
  const originalTitle = record.title

  return {
    id: record.id,
    malId: record.malId,
    title: titleRu || originalTitle,
    titleOriginal: originalTitle,
    titleRu: titleRu || null,
    titleEn: record.titleEn,
    titleJa: record.titleJa,
    synonyms,
    synopsis: record.synopsis,
    mediaType: record.mediaType,
    airingStatus: record.airingStatus,
    totalEpisodes: record.totalEpisodes,
    averageEpisodeDuration: record.averageEpisodeDuration,
    meanScore: record.meanScore,
    rank: record.rank,
    popularity: record.popularity,
    startDate: record.startDate,
    endDate: record.endDate,
    seasonYear: record.seasonYear,
    seasonName: record.seasonName,
    posterUrl: record.posterUrl,
    posterLargeUrl: record.posterLargeUrl,
    cachedAt: record.cachedAt,
    isStale: Boolean(extra.isStale) || !isCacheFresh(record.cachedAt),
    genres: (record.genres || []).map((g) => ({
      id: g.id,
      name: translateGenreName(g.name, g.id),
      nameEn: g.name,
    })),
    studios: record.studios || [],
    watchEntry: record.watchEntry || null,
  }
}

export async function upsertAnimeCache(normalized, tx = prisma) {
  const genres = Array.isArray(normalized.genres) ? normalized.genres : []
  const studios = Array.isArray(normalized.studios) ? normalized.studios : []

  for (const genre of genres) {
    await tx.genre.upsert({
      where: { id: genre.id },
      update: { name: genre.name },
      create: { id: genre.id, name: genre.name },
    })
  }

  for (const studio of studios) {
    await tx.studio.upsert({
      where: { id: studio.id },
      update: { name: studio.name },
      create: { id: studio.id, name: studio.name },
    })
  }

  let nextSynonyms = Array.isArray(normalized.synonyms) ? [...normalized.synonyms] : []
  if (normalized.titleRu) {
    nextSynonyms = malClient.mergeRussianSynonym(nextSynonyms, normalized.titleRu)
  }
  if (!malClient.extractRussianTitle(nextSynonyms)) {
    const existing = await tx.animeCache.findUnique({
      where: { malId: normalized.malId },
      select: { synonymsJson: true },
    })
    const existingRu = malClient.extractRussianTitle(parseSynonymsJson(existing?.synonymsJson))
    if (existingRu) {
      nextSynonyms = malClient.mergeRussianSynonym(nextSynonyms, existingRu)
    }
  }

  const payload = {
    title: normalized.title,
    titleEn: normalized.titleEn ?? null,
    titleJa: normalized.titleJa ?? null,
    synonymsJson: JSON.stringify(nextSynonyms),
    synopsis: normalized.synopsis ?? null,
    mediaType: normalized.mediaType ?? 'unknown',
    airingStatus: normalized.airingStatus ?? null,
    totalEpisodes: normalized.totalEpisodes ?? null,
    averageEpisodeDuration: normalized.averageEpisodeDuration ?? null,
    meanScore: normalized.meanScore ?? null,
    rank: normalized.rank ?? null,
    popularity: normalized.popularity ?? null,
    startDate: normalized.startDate ?? null,
    endDate: normalized.endDate ?? null,
    seasonYear: normalized.seasonYear ?? null,
    seasonName: normalized.seasonName ?? null,
    posterUrl: normalized.posterUrl ?? null,
    posterLargeUrl: normalized.posterLargeUrl ?? null,
    cachedAt: new Date(),
  }

  return tx.animeCache.upsert({
    where: { malId: normalized.malId },
    update: {
      ...payload,
      genres: { set: genres.map((g) => ({ id: g.id })) },
      studios: { set: studios.map((s) => ({ id: s.id })) },
    },
    create: {
      malId: normalized.malId,
      ...payload,
      genres: { connect: genres.map((g) => ({ id: g.id })) },
      studios: { connect: studios.map((s) => ({ id: s.id })) },
    },
    include: ANIME_INCLUDE,
  })
}

export async function upsertManyAnimeCache(items) {
  if (!items.length) return []
  return prisma.$transaction(async (tx) => {
    const saved = []
    for (const item of items) {
      saved.push(await upsertAnimeCache(item, tx))
    }
    return saved
  })
}

export async function getAnimeByMalId(malId, { forceRefresh = false } = {}) {
  const id = Number(malId)
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Некорректный идентификатор аниме (malId).', 400, 'VALIDATION_ERROR')
  }

  const cached = await prisma.animeCache.findUnique({
    where: { malId: id },
    include: ANIME_INCLUDE,
  })

  if (cached && !forceRefresh && isCacheFresh(cached.cachedAt)) {
    await ensureRussianTitlesForRecords([cached])
    return {
      anime: formatAnimeDto(cached, { isStale: false }),
      source: 'cache',
      isStale: false,
      warning: null,
    }
  }

  try {
    const fresh = await malClient.getAnimeDetails(id)
    const saved = await upsertAnimeCache(fresh)
    return {
      anime: formatAnimeDto(saved, { isStale: false }),
      source: 'mal',
      isStale: false,
      warning: null,
    }
  } catch (err) {
    if (cached && err.code !== 'MAL_NOT_FOUND') {
      return {
        anime: formatAnimeDto(cached, { isStale: true }),
        source: 'cache_fallback',
        isStale: true,
        warning: err.message,
        warningCode: err.code,
      }
    }
    throw err
  }
}

async function readSnapshotItems(snapshotKey) {
  const snap = await prisma.catalogSnapshot.findUnique({
    where: { key: snapshotKey },
  })
  if (!snap) return null

  let malIds = []
  try {
    malIds = JSON.parse(snap.malIdsJson)
  } catch {
    return null
  }
  if (!Array.isArray(malIds) || malIds.length === 0) {
    return { items: [], cachedAt: snap.cachedAt, fresh: isCacheFresh(snap.cachedAt) }
  }

  const rows = await prisma.animeCache.findMany({
    where: { malId: { in: malIds } },
    include: ANIME_INCLUDE,
  })
  const byMalId = new Map(rows.map((r) => [r.malId, r]))
  const ordered = malIds.map((id) => byMalId.get(id)).filter(Boolean)

  return {
    items: ordered,
    cachedAt: snap.cachedAt,
    fresh: isCacheFresh(snap.cachedAt),
  }
}

async function saveSnapshot(snapshotKey, malIds) {
  await prisma.catalogSnapshot.upsert({
    where: { key: snapshotKey },
    update: {
      malIdsJson: JSON.stringify(malIds),
      cachedAt: new Date(),
    },
    create: {
      key: snapshotKey,
      malIdsJson: JSON.stringify(malIds),
      cachedAt: new Date(),
    },
  })
}

export async function getCatalog({
  mode = 'ranking',
  q = '',
  rankingType = 'all',
  year,
  season,
  limit = 20,
  offset = 0,
  forceRefresh = false,
  genreIds,
  genreId,
  studioIds,
  mediaType,
  airingStatus,
  minScore,
  episodesRange = 'all',
  inLibrary = 'all',
  sort = 'default',
  order = 'desc',
} = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100)
  const safeOffset = Math.max(Number(offset) || 0, 0)

  const parsedGenres = parseIdList(genreIds || genreId)
  const parsedStudios = parseIdList(studioIds)
  const parsedMediaTypes = parseStringList(mediaType)
  const parsedAiring = parseStringList(airingStatus)
  const numericMinScore = Number(minScore) > 0 ? Number(minScore) : 0

  const filterCriteria = {
    q: mode === 'local' ? q : '',
    genreIds: parsedGenres,
    studioIds: parsedStudios,
    mediaTypes: parsedMediaTypes,
    airingStatuses: parsedAiring,
    minScore: numericMinScore,
    episodesRange,
    inLibrary,
  }

  const hasSubFilters = Boolean(
    parsedGenres.length ||
    parsedStudios.length ||
    parsedMediaTypes.length ||
    parsedAiring.length ||
    numericMinScore > 0 ||
    (episodesRange && episodesRange !== 'all') ||
    (inLibrary && inLibrary !== 'all') ||
    (sort && sort !== 'default'),
  )

  if (mode === 'local') {
    const rows = await prisma.animeCache.findMany({
      include: ANIME_INCLUDE,
      orderBy: [{ cachedAt: 'desc' }],
    })
    await ensureRussianTitlesForRecords(rows)
    const allDtos = rows.map((r) => formatAnimeDto(r))
    const facets = collectAnimeFacets(allDtos)
    const filtered = allDtos.filter((dto) => matchesAnimeCriteria(dto, filterCriteria))
    const sorted = sort === 'default' ? filtered : sortAnimeList(filtered, sort, order)
    const paged = sorted.slice(safeOffset, safeOffset + safeLimit)

    return {
      items: paged,
      totalMatched: sorted.length,
      facets,
      source: 'local_cache',
      isStale: false,
      warning: null,
      hasNext: safeOffset + paged.length < sorted.length,
    }
  }

  const fetchLimit = hasSubFilters ? 100 : safeLimit
  const fetchOffset = hasSubFilters ? 0 : safeOffset

  let snapshotKey
  if (mode === 'search') {
    const cleanQ = String(q || '').trim()
    if (cleanQ.length < 2) {
      throw new AppError('Введите минимум 2 символа для поиска.', 400, 'VALIDATION_ERROR')
    }
    snapshotKey = `search:${cleanQ.toLowerCase()}:${fetchLimit}:${fetchOffset}`
  } else if (mode === 'season') {
    const current = getCurrentSeasonInfo()
    const targetYear = Number(year) || current.year
    const targetSeason = SEASONS.includes(season) ? season : current.season
    snapshotKey = `season:${targetYear}:${targetSeason}:${fetchLimit}:${fetchOffset}`
  } else {
    const validType = RANKING_TYPES.some((r) => r.value === rankingType) ? rankingType : 'all'
    snapshotKey = `ranking:${validType}:${fetchLimit}:${fetchOffset}`
  }

  const finalizeList = (dtos, meta) => {
    const facets = collectAnimeFacets(dtos)
    const filtered = dtos.filter((dto) => matchesAnimeCriteria(dto, filterCriteria))
    const sorted = sort === 'default' ? filtered : sortAnimeList(filtered, sort, order)
    if (hasSubFilters) {
      const paged = sorted.slice(safeOffset, safeOffset + safeLimit)
      return {
        items: paged,
        totalMatched: sorted.length,
        facets,
        hasNext: safeOffset + paged.length < sorted.length,
        ...meta,
      }
    }
    return {
      items: sorted,
      totalMatched: sorted.length,
      facets,
      ...meta,
    }
  }

  const cachedSnap = await readSnapshotItems(snapshotKey)
  if (cachedSnap && cachedSnap.fresh && cachedSnap.items.length > 0 && !forceRefresh) {
    await ensureRussianTitlesForRecords(cachedSnap.items)
    const dtos = cachedSnap.items.map((r) => formatAnimeDto(r, { isStale: false }))
    return finalizeList(dtos, {
      source: 'cache',
      isStale: false,
      warning: null,
      ...(hasSubFilters ? {} : { hasNext: cachedSnap.items.length === fetchLimit }),
    })
  }

  try {
    let result
    if (mode === 'search') {
      result = await malClient.searchAnime(q, { limit: fetchLimit, offset: fetchOffset })
    } else if (mode === 'season') {
      const current = getCurrentSeasonInfo()
      const targetYear = Number(year) || current.year
      const targetSeason = SEASONS.includes(season) ? season : current.season
      result = await malClient.getSeasonAnime(targetYear, targetSeason, {
        limit: fetchLimit,
        offset: fetchOffset,
      })
    } else {
      const validType = RANKING_TYPES.some((r) => r.value === rankingType) ? rankingType : 'all'
      result = await malClient.getRankingAnime(validType, {
        limit: fetchLimit,
        offset: fetchOffset,
      })
    }

    const savedRows = await upsertManyAnimeCache(result.items)
    if (savedRows.length > 0) {
      await saveSnapshot(
        snapshotKey,
        savedRows.map((r) => r.malId),
      )
    }

    const dtos = savedRows.map((r) => formatAnimeDto(r, { isStale: false }))
    return finalizeList(dtos, {
      source: 'mal',
      isStale: false,
      warning: null,
      seasonNotOpened: Boolean(result.seasonNotOpened),
      ...(hasSubFilters ? {} : { hasNext: result.hasNext }),
    })
  } catch (err) {
    if (cachedSnap) {
      const dtos = cachedSnap.items.map((r) => formatAnimeDto(r, { isStale: true }))
      return finalizeList(dtos, {
        source: 'cache_fallback',
        isStale: true,
        warning: err.message,
        warningCode: err.code,
        ...(hasSubFilters ? {} : { hasNext: false }),
      })
    }

    if (mode === 'search') {
      const allCached = await prisma.animeCache.findMany({
        include: ANIME_INCLUDE,
        orderBy: [{ cachedAt: 'desc' }],
      })
      const dtos = allCached
        .map((r) => formatAnimeDto(r, { isStale: true }))
        .filter((dto) => matchesAnimeCriteria(dto, { ...filterCriteria, q }))
      if (dtos.length > 0) {
        return {
          items: dtos.slice(safeOffset, safeOffset + safeLimit),
          totalMatched: dtos.length,
          facets: collectAnimeFacets(dtos),
          source: 'local_fallback',
          isStale: true,
          warning: `${err.message} Показаны совпадения из локального кэша.`,
          warningCode: err.code,
          hasNext: false,
        }
      }
    }

    throw err
  }
}
