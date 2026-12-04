import { AppError } from '../constants/domain.js'
import { getMalClientId } from '../lib/env.js'

const MAL_BASE_URL = 'https://api.myanimelist.net/v2'
const DEFAULT_FIELDS = [
  'id',
  'title',
  'main_picture',
  'alternative_titles',
  'start_date',
  'end_date',
  'synopsis',
  'mean',
  'rank',
  'popularity',
  'media_type',
  'status',
  'genres',
  'num_episodes',
  'start_season',
  'average_episode_duration',
  'studios',
].join(',')

export function normalizeMalAnime(node) {
  if (!node || !node.id) {
    return null
  }

  const alt = node.alternative_titles || {}
  const pic = node.main_picture || {}
  const season = node.start_season || {}

  return {
    malId: Number(node.id),
    title: String(node.title || `Anime #${node.id}`),
    titleEn: alt.en ? String(alt.en).trim() || null : null,
    titleJa: alt.ja ? String(alt.ja).trim() || null : null,
    synonyms: Array.isArray(alt.synonyms) ? alt.synonyms.filter(Boolean) : [],
    synopsis: node.synopsis ? String(node.synopsis) : null,
    mediaType: node.media_type ? String(node.media_type) : 'unknown',
    airingStatus: node.status ? String(node.status) : null,
    totalEpisodes:
      typeof node.num_episodes === 'number' && node.num_episodes > 0 ? node.num_episodes : null,
    averageEpisodeDuration:
      typeof node.average_episode_duration === 'number' && node.average_episode_duration > 0
        ? node.average_episode_duration
        : null,
    meanScore: typeof node.mean === 'number' ? Number(node.mean.toFixed(2)) : null,
    rank: typeof node.rank === 'number' ? node.rank : null,
    popularity: typeof node.popularity === 'number' ? node.popularity : null,
    startDate: node.start_date ? String(node.start_date) : null,
    endDate: node.end_date ? String(node.end_date) : null,
    seasonYear: typeof season.year === 'number' ? season.year : null,
    seasonName: season.season ? String(season.season) : null,
    posterUrl: pic.medium || pic.large || null,
    posterLargeUrl: pic.large || pic.medium || null,
    genres: Array.isArray(node.genres)
      ? node.genres
          .filter((g) => g && g.id && g.name)
          .map((g) => ({ id: Number(g.id), name: String(g.name) }))
      : [],
    studios: Array.isArray(node.studios)
      ? node.studios
          .filter((s) => s && s.id && s.name)
          .map((s) => ({ id: Number(s.id), name: String(s.name) }))
      : [],
  }
}

async function malFetch(endpoint, params = {}) {
  const clientId = getMalClientId()
  if (!clientId) {
    throw new AppError(
      'MAL_CLIENT_ID не задан в файле .env. Настройте ключ в разделе «Настройки».',
      428,
      'MAL_NOT_CONFIGURED',
    )
  }

  const url = new URL(`${MAL_BASE_URL}${endpoint}`)
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v))
    }
  }

  let response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-MAL-CLIENT-ID': clientId,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(9000),
    })
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError'
    throw new AppError(
      isTimeout
        ? 'Таймаут обращения к MyAnimeList API v2.'
        : 'Не удалось подключиться к MyAnimeList API v2. Проверьте соединение с сетью.',
      503,
      'MAL_UNAVAILABLE',
    )
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new AppError(
        'MyAnimeList API отклонил запрос (401/403). Проверьте корректность MAL_CLIENT_ID.',
        502,
        'MAL_AUTH_ERROR',
      )
    }
    if (response.status === 404) {
      throw new AppError('Тайтл не найден в каталоге MyAnimeList.', 404, 'MAL_NOT_FOUND')
    }
    if (response.status === 429) {
      throw new AppError(
        'Превышен лимит запросов к MyAnimeList API (429). Попробуйте повторить позже.',
        503,
        'MAL_RATE_LIMIT',
      )
    }
    if (response.status === 400) {
      const body = await response.text().catch(() => '')
      throw new AppError(
        'Некорректные параметры запроса к MyAnimeList API.',
        400,
        'MAL_BAD_REQUEST',
        body || undefined,
      )
    }
    throw new AppError(
      `Ошибка внешнего сервиса MyAnimeList API (HTTP ${response.status}).`,
      503,
      'MAL_UNAVAILABLE',
    )
  }

  return response.json()
}

export function extractRussianTitle(synonyms = []) {
  if (!Array.isArray(synonyms)) return null
  for (const item of synonyms) {
    const str = String(item || '').trim()
    if (str && /[а-яё]/i.test(str)) {
      return str
    }
  }
  return null
}

export function mergeRussianSynonym(synonyms = [], ruName) {
  const cleanRu = String(ruName || '').trim()
  const list = Array.isArray(synonyms)
    ? synonyms.map((s) => String(s || '').trim()).filter(Boolean)
    : []
  if (!cleanRu) return [...new Set(list)]
  // Кладём актуальное русское название первым элементом без дубликатов
  const rest = list.filter((s) => s.toLowerCase() !== cleanRu.toLowerCase())
  return [cleanRu, ...rest]
}

export async function fetchRussianTitlesDetailed(malIds = []) {
  const uniqueIds = [
    ...new Set(
      (Array.isArray(malIds) ? malIds : [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  ]
  const titles = new Map()
  const checkedIds = new Set()
  if (uniqueIds.length === 0) {
    return { titles, checkedIds }
  }

  const chunkSize = 50
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    const chunk = uniqueIds.slice(i, i + chunkSize)
    try {
      const query = `{ animes(ids: "${chunk.join(',')}", limit: ${chunk.length}) { malId russian } }`
      const response = await fetch('https://shikimori.one/api/graphql', {
        method: 'POST',
        headers: {
          'User-Agent': 'AniVault/1.0',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(4500),
      })
      if (!response.ok) {
        if (response.status === 429) break
        continue
      }
      const json = await response.json().catch(() => null)
      const list = json?.data?.animes
      if (!Array.isArray(list)) continue

      for (const id of chunk) {
        checkedIds.add(id)
      }
      for (const entry of list) {
        const malId = Number(entry?.malId)
        const ru = entry?.russian ? String(entry.russian).trim() : ''
        if (Number.isInteger(malId) && malId > 0 && ru && /[а-яё]/i.test(ru)) {
          titles.set(malId, ru)
        }
      }
    } catch {
      // Вспомогательный справочник русских названий не должен ломать каталог MAL при сбое сети
      break
    }
  }

  return { titles, checkedIds }
}

export async function fetchRussianTitlesByMalIds(malIds = []) {
  const { titles } = await fetchRussianTitlesDetailed(malIds)
  return titles
}

async function enrichItemsWithRussianTitles(items = []) {
  if (!Array.isArray(items) || items.length === 0) return items
  const missingIds = items
    .filter((item) => item && item.malId && !extractRussianTitle(item.synonyms))
    .map((item) => item.malId)
  if (missingIds.length === 0) return items

  const ruMap = await fetchRussianTitlesByMalIds(missingIds)
  for (const item of items) {
    if (!item) continue
    const ru = ruMap.get(item.malId)
    if (ru) {
      item.synonyms = mergeRussianSynonym(item.synonyms, ru)
    }
  }
  return items
}

async function resolveRussianAnimeIds(query, { limit = 10, offset = 0 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 12)
  const page = Math.floor(Math.max(Number(offset) || 0, 0) / safeLimit) + 1
  const url = new URL('https://shikimori.one/api/animes')
  url.searchParams.set('search', query)
  url.searchParams.set('limit', String(safeLimit))
  url.searchParams.set('page', String(page))
  url.searchParams.set('order', 'popularity')

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'User-Agent': 'AniVault/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) {
    return { entries: [], hasNext: false }
  }
  const data = await response.json().catch(() => [])
  if (!Array.isArray(data)) {
    return { entries: [], hasNext: false }
  }
  return {
    entries: data
      .filter((x) => x && Number.isInteger(Number(x.id)))
      .map((x) => ({
        malId: Number(x.id),
        russian: x.russian ? String(x.russian).trim() : '',
        name: x.name ? String(x.name).trim() : '',
      })),
    hasNext: data.length === safeLimit,
  }
}

export async function searchAnime(query, { limit = 20, offset = 0 } = {}) {
  const q = String(query || '').trim()
  if (q.length < 2) {
    throw new AppError('Введите минимум 2 символа для поиска аниме.', 400, 'VALIDATION_ERROR')
  }

  // Если запрос на кириллице — официальный MAL API v2 не индексирует русские названия,
  // поэтому находим MAL ID через русскоязычный справочник и подтягиваем карточки из MAL API v2.
  if (/[а-яё]/i.test(q)) {
    const clientId = getMalClientId()
    if (!clientId) {
      throw new AppError(
        'MAL_CLIENT_ID не задан в файле .env. Настройте ключ в разделе «Настройки».',
        428,
        'MAL_NOT_CONFIGURED',
      )
    }

    let bridge = { entries: [], hasNext: false }
    try {
      bridge = await resolveRussianAnimeIds(q, { limit: Math.min(limit, 12), offset })
    } catch {
      bridge = { entries: [], hasNext: false }
    }

    if (bridge.entries.length > 0) {
      const items = []
      const batchSize = 4
      for (let i = 0; i < bridge.entries.length; i += batchSize) {
        const chunk = bridge.entries.slice(i, i + batchSize)
        const settled = await Promise.allSettled(
          chunk.map((item) => getAnimeDetails(item.malId, { skipRuLookup: true })),
        )
        settled.forEach((res, idx) => {
          if (res.status === 'fulfilled' && res.value) {
            const anime = res.value
            const ruName = chunk[idx].russian
            if (ruName && /[а-яё]/i.test(ruName)) {
              anime.synonyms = mergeRussianSynonym(anime.synonyms, ruName)
            }
            items.push(anime)
          }
        })
      }
      if (items.length > 0) {
        await enrichItemsWithRussianTitles(items)
        return {
          items,
          hasNext: bridge.hasNext,
        }
      }

      // Фолбэк: пробуем текстовый поиск в MAL по оригинальному названию первого совпадения
      const firstOriginal = bridge.entries.find((e) => e.name)?.name
      if (firstOriginal) {
        const fallbackData = await malFetch('/anime', {
          q: firstOriginal,
          limit: Math.min(limit, 20),
          offset: 0,
          fields: DEFAULT_FIELDS,
        })
        const fallbackItems = Array.isArray(fallbackData.data)
          ? fallbackData.data.map((entry) => normalizeMalAnime(entry.node)).filter(Boolean)
          : []
        await enrichItemsWithRussianTitles(fallbackItems)
        return {
          items: fallbackItems,
          hasNext: Boolean(fallbackData.paging?.next),
        }
      }
    }
  }

  const data = await malFetch('/anime', {
    q,
    limit,
    offset,
    fields: DEFAULT_FIELDS,
  })
  const items = Array.isArray(data.data)
    ? data.data.map((entry) => normalizeMalAnime(entry.node)).filter(Boolean)
    : []
  await enrichItemsWithRussianTitles(items)
  return {
    items,
    hasNext: Boolean(data.paging?.next),
  }
}

export async function getRankingAnime(rankingType = 'all', { limit = 20, offset = 0 } = {}) {
  const data = await malFetch('/anime/ranking', {
    ranking_type: rankingType,
    limit,
    offset,
    fields: DEFAULT_FIELDS,
  })
  const items = Array.isArray(data.data)
    ? data.data
        .map((entry) => {
          const normalized = normalizeMalAnime(entry.node)
          if (normalized && entry.ranking?.rank && !normalized.rank) {
            normalized.rank = entry.ranking.rank
          }
          return normalized
        })
        .filter(Boolean)
    : []
  await enrichItemsWithRussianTitles(items)
  return {
    items,
    hasNext: Boolean(data.paging?.next),
  }
}

export async function getSeasonAnime(
  year,
  season,
  { sort = 'anime_num_list_users', limit = 20, offset = 0 } = {},
) {
  try {
    const data = await malFetch(`/anime/season/${Number(year)}/${String(season)}`, {
      sort,
      limit,
      offset,
      fields: DEFAULT_FIELDS,
    })
    const items = Array.isArray(data.data)
      ? data.data.map((entry) => normalizeMalAnime(entry.node)).filter(Boolean)
      : []
    await enrichItemsWithRussianTitles(items)
    return {
      items,
      hasNext: Boolean(data.paging?.next),
      seasonNotOpened: false,
    }
  } catch (err) {
    if (err.code === 'MAL_NOT_FOUND') {
      return {
        items: [],
        hasNext: false,
        seasonNotOpened: true,
      }
    }
    throw err
  }
}

export async function getAnimeDetails(malId, { skipRuLookup = false } = {}) {
  const data = await malFetch(`/anime/${Number(malId)}`, {
    fields: DEFAULT_FIELDS,
  })
  const normalized = normalizeMalAnime(data)
  if (!normalized) {
    throw new AppError('Не удалось разобрать ответ MyAnimeList API.', 502, 'MAL_BAD_RESPONSE')
  }
  if (!skipRuLookup) {
    await enrichItemsWithRussianTitles([normalized])
  }
  return normalized
}

export async function checkMalConnectivity() {
  const clientId = getMalClientId({ refreshFromFile: true })
  if (!clientId) {
    return {
      configured: false,
      reachable: false,
      status: 'not_configured',
      message: 'MAL_CLIENT_ID не задан в файле .env',
    }
  }
  try {
    await malFetch('/anime/ranking', {
      ranking_type: 'all',
      limit: 1,
      fields: 'id,title',
    })
    return {
      configured: true,
      reachable: true,
      status: 'connected',
      message: 'Подключение к MyAnimeList API v2 активно',
    }
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      status: err.code === 'MAL_AUTH_ERROR' ? 'auth_error' : 'unreachable',
      message: err.message,
      code: err.code,
    }
  }
}
