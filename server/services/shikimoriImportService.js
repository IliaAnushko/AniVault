import { prisma } from '../lib/prisma.js'
import { AppError, WATCH_STATUSES } from '../constants/domain.js'
import { extractRussianTitle, mergeRussianSynonym } from './malClient.js'
import { recalculateAchievements } from './achievementService.js'

const SHIKIMORI_ORIGIN = 'https://shikimori.one'
const PAGE_LIMIT = 100
const MAX_PAGES = 50
const REQUEST_TIMEOUT_MS = 9000

const SHIKIMORI_STATUS_MAP = {
  watching: 'watching',
  rewatching: 'watching',
  completed: 'completed',
  planned: 'plan_to_watch',
  plan_to_watch: 'plan_to_watch',
  on_hold: 'on_hold',
  dropped: 'dropped',
}

const SHIKIMORI_KIND_MAP = {
  tv: 'tv',
  movie: 'movie',
  ova: 'ova',
  ona: 'ona',
  special: 'special',
  tv_special: 'special',
  music: 'music',
}

const SHIKIMORI_AIRING_MAP = {
  released: 'finished_airing',
  ongoing: 'currently_airing',
  anons: 'not_yet_aired',
}

const XML_STATUS_MAP = {
  watching: 'watching',
  rewatching: 'watching',
  1: 'watching',
  completed: 'completed',
  2: 'completed',
  'on-hold': 'on_hold',
  'on hold': 'on_hold',
  3: 'on_hold',
  dropped: 'dropped',
  4: 'dropped',
  'plan to watch': 'plan_to_watch',
  planned: 'plan_to_watch',
  6: 'plan_to_watch',
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function parseSynonymsJson(synonymsJson) {
  if (!synonymsJson) return []
  try {
    const parsed = JSON.parse(synonymsJson)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function deriveSeasonFromDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return { year: null, season: null }
  const match = /^(\d{4})-(\d{2})/.exec(dateStr.trim())
  if (!match) return { year: null, season: null }
  const year = Number(match[1])
  const month = Number(match[2])
  if (!year || !month) return { year: year || null, season: null }
  let season = 'fall'
  if (month <= 3) season = 'winter'
  else if (month <= 6) season = 'spring'
  else if (month <= 9) season = 'summer'
  return { year, season }
}

function normalizeShikimoriImageUrl(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return null
  const clean = rawPath.trim()
  if (!clean || clean.includes('missing_')) return null
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean
  return `${SHIKIMORI_ORIGIN}${clean.startsWith('/') ? clean : `/${clean}`}`
}

function parseValidDate(raw) {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.startsWith('0000')) return null
  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? null : date
}

export function extractProfileIdentifier(rawInput) {
  const value = String(rawInput || '').trim()
  if (!value) {
    throw new AppError('Укажите ник или ссылку на профиль Shikimori.', 400, 'VALIDATION_ERROR')
  }

  let candidate = value.replace(/^@+/, '').trim()
  if (/shikimori\.(one|io)/i.test(candidate) || /^https?:\/\//i.test(candidate)) {
    const withProto = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`
    let parsedUrl
    try {
      parsedUrl = new URL(withProto)
    } catch {
      throw new AppError('Некорректная ссылка на профиль Shikimori.', 400, 'VALIDATION_ERROR')
    }
    const segments = parsedUrl.pathname.split('/').filter(Boolean)
    if (segments.length === 0) {
      throw new AppError('В ссылке не найден ник или ID пользователя.', 400, 'VALIDATION_ERROR')
    }
    candidate = segments[0] === 'users' && segments[1] ? segments[1] : segments[0]
    try {
      candidate = decodeURIComponent(candidate)
    } catch {
      // Оставляем исходный сегмент, если percent-decoding не удался
    }
  } else {
    candidate = candidate.split('/')[0].trim()
  }

  if (!candidate) {
    throw new AppError('Укажите ник или ссылку на профиль Shikimori.', 400, 'VALIDATION_ERROR')
  }
  return candidate
}

async function shikimoriFetchJson(path, { allowNotFound = false } = {}) {
  const url = `${SHIKIMORI_ORIGIN}/api${path}`
  let lastError = null

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'AniVault/1.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })

      if (response.status === 404 && allowNotFound) {
        return { status: 404, data: null }
      }
      if (response.status === 403 || response.status === 401) {
        throw new AppError(
          'Список аниме этого профиля скрыт настройками приватности на Shikimori. Воспользуйтесь импортом XML-файла.',
          403,
          'SHIKIMORI_PRIVATE',
        )
      }
      if (response.status === 429 && attempt === 0) {
        await sleep(1200)
        continue
      }
      if (response.status >= 500 && attempt === 0) {
        await sleep(400)
        continue
      }
      if (!response.ok) {
        throw new AppError(
          `Shikimori API вернул ошибку (HTTP ${response.status}).`,
          502,
          'SHIKIMORI_UNAVAILABLE',
        )
      }

      const data = await response.json().catch(() => null)
      return { status: response.status, data }
    } catch (err) {
      if (err instanceof AppError) throw err
      lastError = err
      if (attempt === 0) {
        await sleep(350)
      }
    }
  }

  const isTimeout = lastError?.name === 'TimeoutError' || lastError?.name === 'AbortError'
  throw new AppError(
    isTimeout
      ? 'Таймаут подключения к Shikimori. Попробуйте ещё раз или используйте импорт из XML-файла.'
      : 'Не удалось подключиться к Shikimori. Проверьте сеть или воспользуйтесь импортом из XML-файла.',
    503,
    'SHIKIMORI_UNAVAILABLE',
  )
}

async function resolveShikimoriUser(profileInput) {
  const identifier = extractProfileIdentifier(profileInput)
  let res = await shikimoriFetchJson(`/users/${encodeURIComponent(identifier)}?is_nickname=1`, {
    allowNotFound: true,
  })

  if (res.status === 404 && /^\d+$/.test(identifier)) {
    res = await shikimoriFetchJson(`/users/${identifier}`, { allowNotFound: true })
  }

  if (res.status === 404 || !res.data || !res.data.id) {
    throw new AppError(
      `Профиль «${identifier}» не найден на Shikimori. Проверьте ник или ссылку.`,
      404,
      'SHIKIMORI_NOT_FOUND',
    )
  }

  return res.data
}

async function fetchAllUserRatesAndFavorites(userId) {
  const collected = []
  const seenMalIds = new Set()

  for (let page = 1; page <= MAX_PAGES; page++) {
    if (page > 1) {
      await sleep(220)
    }

    const { data } = await shikimoriFetchJson(
      `/users/${userId}/anime_rates?limit=${PAGE_LIMIT}&page=${page}`,
    )

    if (!Array.isArray(data) || data.length === 0) {
      break
    }

    // Shikimori возвращает limit + 1 запись как маркер наличия следующей страницы
    const hasMore = data.length > PAGE_LIMIT
    const slice = data.slice(0, PAGE_LIMIT)

    for (const rate of slice) {
      const malId = Number(rate?.anime?.id ?? rate?.target_id)
      if (!Number.isInteger(malId) || malId <= 0 || seenMalIds.has(malId)) continue
      seenMalIds.add(malId)
      collected.push(rate)
    }

    if (!hasMore) {
      break
    }
  }

  const favoriteIds = new Set()
  try {
    const favRes = await shikimoriFetchJson(`/users/${userId}/favourites`, { allowNotFound: true })
    const favAnimes = favRes?.data?.animes
    if (Array.isArray(favAnimes)) {
      for (const fav of favAnimes) {
        const id = Number(fav?.id)
        if (Number.isInteger(id) && id > 0) {
          favoriteIds.add(id)
        }
      }
    }
  } catch {
    // Избранное не должно блокировать импорт основного списка
  }

  return { rates: collected, favoriteIds }
}

function mapShikimoriRateToEntry(rate, favoriteIds) {
  const anime = rate.anime || {}
  const malId = Number(anime.id ?? rate.target_id)
  if (!Number.isInteger(malId) || malId <= 0) return null

  const mappedStatus =
    SHIKIMORI_STATUS_MAP[String(rate.status || '').toLowerCase()] || 'plan_to_watch'
  const totalEpisodes = Number(anime.episodes) > 0 ? Number(anime.episodes) : null
  const rawWatched = Math.max(0, Math.trunc(Number(rate.episodes || 0)))
  const watchedEpisodes =
    totalEpisodes !== null && rawWatched > totalEpisodes ? totalEpisodes : rawWatched
  const rawScore = Number(rate.score)
  const score = Number.isInteger(rawScore) && rawScore >= 1 && rawScore <= 10 ? rawScore : null

  const titleOriginal = String(anime.name || anime.russian || `Anime #${malId}`).trim()
  const titleRu = anime.russian ? String(anime.russian).trim() : null
  const synonyms = titleRu && /[а-яё]/i.test(titleRu) ? [titleRu] : []

  const posterLargeUrl = normalizeShikimoriImageUrl(anime.image?.original)
  const posterPreviewUrl = normalizeShikimoriImageUrl(anime.image?.preview)
  const startDate = anime.aired_on ? String(anime.aired_on) : null
  const { year: seasonYear, season: seasonName } = deriveSeasonFromDate(startDate)

  const parsedScore = anime.score ? Number.parseFloat(anime.score) : NaN
  const meanScore =
    Number.isFinite(parsedScore) && parsedScore > 0 ? Number(parsedScore.toFixed(2)) : null

  const updatedDate = parseValidDate(rate.updated_at)
  const createdDate = parseValidDate(rate.created_at)

  return {
    malId,
    status: mappedStatus,
    watchedEpisodes,
    score,
    isFavorite: favoriteIds.has(malId),
    notes: rate.text ? String(rate.text).trim() || null : null,
    startedAt:
      mappedStatus === 'watching' || mappedStatus === 'completed'
        ? (createdDate || updatedDate)?.toISOString() || null
        : null,
    finishedAt: mappedStatus === 'completed' ? updatedDate?.toISOString() || null : null,
    anime: {
      malId,
      title: titleOriginal,
      titleRu,
      synonyms,
      mediaType: SHIKIMORI_KIND_MAP[String(anime.kind || '').toLowerCase()] || 'unknown',
      airingStatus: SHIKIMORI_AIRING_MAP[String(anime.status || '').toLowerCase()] || null,
      totalEpisodes,
      meanScore,
      startDate,
      endDate: anime.released_on ? String(anime.released_on) : null,
      seasonYear,
      seasonName,
      posterUrl: posterPreviewUrl || posterLargeUrl,
      posterLargeUrl: posterLargeUrl || posterPreviewUrl,
    },
  }
}

function buildImportSummary(entries) {
  const statusCounts = Object.fromEntries(WATCH_STATUSES.map((s) => [s, 0]))
  let favoritesCount = 0

  for (const item of entries) {
    if (statusCounts[item.status] !== undefined) {
      statusCounts[item.status]++
    }
    if (item.isFavorite) {
      favoritesCount++
    }
  }

  return {
    totalEntries: entries.length,
    favoritesCount,
    statusCounts,
  }
}

export async function previewShikimoriProfile(profileInput) {
  const user = await resolveShikimoriUser(profileInput)
  const { rates, favoriteIds } = await fetchAllUserRatesAndFavorites(user.id)
  const entries = rates.map((r) => mapShikimoriRateToEntry(r, favoriteIds)).filter(Boolean)
  const summary = buildImportSummary(entries)

  return {
    source: 'shikimori_profile',
    user: {
      id: user.id,
      nickname: user.nickname,
      url: user.url
        ? `${SHIKIMORI_ORIGIN}${user.url.startsWith('/') ? '' : '/'}${user.url}`
        : `${SHIKIMORI_ORIGIN}/${encodeURIComponent(user.nickname)}`,
      avatar: normalizeShikimoriImageUrl(user.image?.x80 || user.avatar),
    },
    ...summary,
    entries,
  }
}

function decodeXmlEntities(text) {
  return String(text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCodePoint(Number(code)))
    .trim()
}

function readXmlTag(block, tagName) {
  const match = new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, 'i').exec(block)
  return match ? decodeXmlEntities(match[1]) : ''
}

export function parseShikimoriXml(xmlText) {
  const raw = String(xmlText || '').trim()
  if (!raw || !/<anime>/i.test(raw)) {
    throw new AppError(
      'Неверный формат XML: не найдены записи <anime>. Экспортируйте список аниме со страницы настроек Shikimori или MyAnimeList.',
      400,
      'VALIDATION_ERROR',
    )
  }

  const entries = []
  const seenMalIds = new Set()
  const animeRegex = /<anime>([\s\S]*?)<\/anime>/gi
  let match

  while ((match = animeRegex.exec(raw)) !== null) {
    const block = match[1]
    const malId = Number(readXmlTag(block, 'series_animedb_id'))
    if (!Number.isInteger(malId) || malId <= 0 || seenMalIds.has(malId)) continue
    seenMalIds.add(malId)

    const statusKey = readXmlTag(block, 'my_status').toLowerCase()
    const mappedStatus = XML_STATUS_MAP[statusKey] || 'plan_to_watch'
    const rawEpisodes = Number(readXmlTag(block, 'series_episodes'))
    const totalEpisodes = Number.isInteger(rawEpisodes) && rawEpisodes > 0 ? rawEpisodes : null
    const rawWatched = Math.max(
      0,
      Math.trunc(Number(readXmlTag(block, 'my_watched_episodes') || 0)),
    )
    const watchedEpisodes =
      totalEpisodes !== null && rawWatched > totalEpisodes ? totalEpisodes : rawWatched
    const rawScore = Number(readXmlTag(block, 'my_score'))
    const score = Number.isInteger(rawScore) && rawScore >= 1 && rawScore <= 10 ? rawScore : null

    const rawTitle = readXmlTag(block, 'series_title') || `Anime #${malId}`
    const isCyrillicTitle = /[а-яё]/i.test(rawTitle)
    const rawType = readXmlTag(block, 'series_type').toLowerCase()
    const mediaType =
      SHIKIMORI_KIND_MAP[rawType === 'tv special' ? 'tv_special' : rawType] || 'unknown'
    const comments = readXmlTag(block, 'my_comments') || null
    const startDate = parseValidDate(readXmlTag(block, 'my_start_date'))
    const finishDate = parseValidDate(readXmlTag(block, 'my_finish_date'))

    entries.push({
      malId,
      status: mappedStatus,
      watchedEpisodes,
      score,
      isFavorite: false,
      notes: comments,
      startedAt: startDate ? startDate.toISOString() : null,
      finishedAt: finishDate ? finishDate.toISOString() : null,
      anime: {
        malId,
        title: rawTitle,
        titleRu: isCyrillicTitle ? rawTitle : null,
        synonyms: isCyrillicTitle ? [rawTitle] : [],
        mediaType,
        totalEpisodes,
      },
    })
  }

  if (entries.length === 0) {
    throw new AppError(
      'В XML-файле не найдено ни одной валидной записи аниме.',
      400,
      'VALIDATION_ERROR',
    )
  }

  return entries
}

function validateNormalizedEntry(item, index) {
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
}

export async function importExternalEntries(entries, { mode = 'merge', profile = null } = {}) {
  if (!['merge', 'replace'].includes(mode)) {
    throw new AppError('Недопустимый режим импорта (merge или replace).', 400, 'VALIDATION_ERROR')
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new AppError('В выбранном источнике нет тайтлов для импорта.', 400, 'VALIDATION_ERROR')
  }

  entries.forEach(validateNormalizedEntry)

  return prisma.$transaction(async (tx) => {
    if (mode === 'replace') {
      await tx.watchEntry.deleteMany()
    }

    const malIds = [...new Set(entries.map((e) => Number(e.malId ?? e.anime?.malId)))]
    const existingByMalId = new Map()
    const chunkSize = 400
    for (let i = 0; i < malIds.length; i += chunkSize) {
      const rows = await tx.animeCache.findMany({
        where: { malId: { in: malIds.slice(i, i + chunkSize) } },
      })
      for (const row of rows) {
        existingByMalId.set(row.malId, row)
      }
    }

    let importedCount = 0
    let createdCacheCount = 0

    for (const item of entries) {
      const malId = Number(item.malId ?? item.anime?.malId)
      const meta = item.anime || {}
      let animeRecord = existingByMalId.get(malId)

      if (!animeRecord) {
        const synonyms = []
        if (meta.titleRu && /[а-яё]/i.test(meta.titleRu)) {
          synonyms.push(meta.titleRu)
        } else if (Array.isArray(meta.synonyms)) {
          for (const s of meta.synonyms) {
            if (s) synonyms.push(String(s))
          }
        }

        animeRecord = await tx.animeCache.create({
          data: {
            malId,
            title: String(meta.title || `Anime #${malId}`),
            synonymsJson: JSON.stringify(synonyms),
            mediaType: meta.mediaType || 'unknown',
            airingStatus: meta.airingStatus ?? null,
            totalEpisodes:
              typeof meta.totalEpisodes === 'number' && meta.totalEpisodes > 0
                ? meta.totalEpisodes
                : null,
            meanScore: typeof meta.meanScore === 'number' ? meta.meanScore : null,
            startDate: meta.startDate ?? null,
            endDate: meta.endDate ?? null,
            seasonYear: typeof meta.seasonYear === 'number' ? meta.seasonYear : null,
            seasonName: meta.seasonName ?? null,
            posterUrl: meta.posterUrl ?? null,
            posterLargeUrl: meta.posterLargeUrl ?? null,
            // Помечаем кэш устаревшим, чтобы при открытии карточки автоматически подтянуть жанры, студии и описание с MAL
            cachedAt: new Date(0),
          },
        })
        existingByMalId.set(malId, animeRecord)
        createdCacheCount++
      } else if (meta.titleRu && /[а-яё]/i.test(meta.titleRu)) {
        const currentSynonyms = parseSynonymsJson(animeRecord.synonymsJson)
        if (!extractRussianTitle(currentSynonyms)) {
          const nextSynonyms = mergeRussianSynonym(currentSynonyms, meta.titleRu)
          animeRecord = await tx.animeCache.update({
            where: { id: animeRecord.id },
            data: { synonymsJson: JSON.stringify(nextSynonyms) },
          })
          existingByMalId.set(malId, animeRecord)
        }
      }

      const total = animeRecord.totalEpisodes
      const rawWatched = Math.max(0, Math.trunc(Number(item.watchedEpisodes ?? 0)))
      const watchedEpisodes = total !== null && rawWatched > total ? total : rawWatched
      const rawScore = item.score !== null && item.score !== undefined ? Number(item.score) : null
      const score = Number.isInteger(rawScore) && rawScore >= 1 && rawScore <= 10 ? rawScore : null

      const startedAt = parseValidDate(item.startedAt)
      const finishedAt = parseValidDate(item.finishedAt)

      await tx.watchEntry.upsert({
        where: { animeId: animeRecord.id },
        update: {
          status: item.status,
          watchedEpisodes,
          score,
          isFavorite: Boolean(item.isFavorite),
          notes: item.notes ?? null,
          startedAt,
          finishedAt,
        },
        create: {
          animeId: animeRecord.id,
          status: item.status,
          watchedEpisodes,
          score,
          isFavorite: Boolean(item.isFavorite),
          notes: item.notes ?? null,
          startedAt,
          finishedAt,
        },
      })
      importedCount++
    }

    const { newlyUnlocked } = await recalculateAchievements(tx)
    return {
      importedCount,
      createdCacheCount,
      mode,
      profile,
      newlyUnlocked,
    }
  })
}

export async function importShikimoriProfile({ profile, mode = 'merge', entries } = {}) {
  if (Array.isArray(entries) && entries.length > 0) {
    return importExternalEntries(entries, { mode, profile: profile || null })
  }

  const preview = await previewShikimoriProfile(profile)
  return importExternalEntries(preview.entries, {
    mode,
    profile: preview.user,
  })
}

export async function importShikimoriXml({ xml, mode = 'merge' } = {}) {
  const entries = parseShikimoriXml(xml)
  return importExternalEntries(entries, { mode })
}
