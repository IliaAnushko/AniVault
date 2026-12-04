import { translateGenreName } from '../constants/genres.js'

export function parseIdList(val) {
  if (!val) return []
  const raw = Array.isArray(val) ? val : String(val).split(',')
  return [
    ...new Set(
      raw.map((x) => Number(String(x).trim())).filter((n) => Number.isInteger(n) && n > 0),
    ),
  ]
}

export function parseStringList(val) {
  if (!val) return []
  const raw = Array.isArray(val) ? val : String(val).split(',')
  return [...new Set(raw.map((x) => String(x).trim()).filter((s) => s.length > 0 && s !== 'all'))]
}

export function matchesEpisodeBucket(totalEpisodes, bucket) {
  if (!bucket || bucket === 'all') return true
  if (bucket === 'unknown') return totalEpisodes === null || totalEpisodes === undefined
  if (typeof totalEpisodes !== 'number') return false
  if (bucket === '1') return totalEpisodes === 1
  if (bucket === 'short') return totalEpisodes >= 2 && totalEpisodes <= 12
  if (bucket === 'medium') return totalEpisodes >= 13 && totalEpisodes <= 26
  if (bucket === 'long') return totalEpisodes >= 27
  return true
}

export function matchesScoreBucket(score, bucket) {
  if (!bucket || bucket === 'all') return true
  if (bucket === 'unrated') return score === null || score === undefined
  if (typeof score !== 'number') return false
  if (bucket === '9-10') return score >= 9
  if (bucket === '7-8') return score >= 7 && score <= 8
  if (bucket === '1-6') return score >= 1 && score <= 6
  return true
}

export function matchesAnimeCriteria(anime, criteria = {}, extra = {}) {
  if (!anime) return false

  if (criteria.q) {
    const needle = String(criteria.q).trim().toLowerCase()
    if (needle) {
      const haystackParts = [
        anime.title,
        anime.titleOriginal,
        anime.titleRu,
        anime.titleEn,
        anime.titleJa,
        ...(Array.isArray(anime.synonyms) ? anime.synonyms : []),
        ...(anime.studios || []).map((s) => s.name),
        ...(anime.genres || []).flatMap((g) => [
          g.name,
          g.nameEn,
          translateGenreName(g.name, g.id),
        ]),
        extra.notes,
      ]
      const matched = haystackParts.some(
        (part) => part && String(part).toLowerCase().includes(needle),
      )
      if (!matched) return false
    }
  }

  if (criteria.genreIds?.length) {
    const owned = new Set((anime.genres || []).map((g) => g.id))
    if (!criteria.genreIds.every((id) => owned.has(id))) return false
  }

  if (criteria.studioIds?.length) {
    const owned = new Set((anime.studios || []).map((s) => s.id))
    if (!criteria.studioIds.some((id) => owned.has(id))) return false
  }

  if (criteria.mediaTypes?.length) {
    if (!criteria.mediaTypes.includes(anime.mediaType || 'unknown')) return false
  }

  if (criteria.airingStatuses?.length) {
    if (!criteria.airingStatuses.includes(anime.airingStatus)) return false
  }

  if (typeof criteria.minScore === 'number' && criteria.minScore > 0) {
    if (typeof anime.meanScore !== 'number' || anime.meanScore < criteria.minScore) {
      return false
    }
  }

  if (criteria.episodesRange && criteria.episodesRange !== 'all') {
    if (!matchesEpisodeBucket(anime.totalEpisodes, criteria.episodesRange)) return false
  }

  if (criteria.inLibrary === 'in' && !anime.watchEntry) return false
  if (criteria.inLibrary === 'out' && anime.watchEntry) return false

  return true
}

export function collectAnimeFacets(animes) {
  const genreMap = new Map()
  const studioMap = new Map()
  const mediaMap = new Map()

  for (const anime of animes) {
    if (!anime) continue
    const mType = anime.mediaType || 'unknown'
    mediaMap.set(mType, (mediaMap.get(mType) || 0) + 1)

    for (const g of anime.genres || []) {
      const ruName = translateGenreName(g.name, g.id)
      const prev = genreMap.get(g.id) || {
        id: g.id,
        name: ruName,
        nameEn: g.nameEn || g.name,
        count: 0,
      }
      prev.count++
      genreMap.set(g.id, prev)
    }

    for (const s of anime.studios || []) {
      const prev = studioMap.get(s.id) || { id: s.id, name: s.name, count: 0 }
      prev.count++
      studioMap.set(s.id, prev)
    }
  }

  return {
    genres: Array.from(genreMap.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ru'),
    ),
    studios: Array.from(studioMap.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    ),
    mediaTypes: Array.from(mediaMap.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count),
  }
}

export function sortAnimeList(items, sort = 'default', order = 'desc') {
  if (!sort || sort === 'default') return items
  const dir = order === 'asc' ? 1 : -1

  return [...items].sort((a, b) => {
    if (sort === 'title') {
      return dir * (a.title || '').localeCompare(b.title || '', 'ru')
    }
    if (sort === 'meanScore') {
      const sa = a.meanScore ?? -1
      const sb = b.meanScore ?? -1
      if (sa !== sb) return dir * (sa - sb)
    }
    if (sort === 'rank') {
      const ra = a.rank ?? 999999
      const rb = b.rank ?? 999999
      if (ra !== rb) return (order === 'desc' ? -1 : 1) * (ra - rb)
    }
    if (sort === 'popularity') {
      const pa = a.popularity ?? 999999
      const pb = b.popularity ?? 999999
      if (pa !== pb) return (order === 'desc' ? -1 : 1) * (pa - pb)
    }
    if (sort === 'seasonYear') {
      const ya = a.seasonYear ?? 0
      const yb = b.seasonYear ?? 0
      if (ya !== yb) return dir * (ya - yb)
    }
    if (sort === 'totalEpisodes') {
      const ea = a.totalEpisodes ?? -1
      const eb = b.totalEpisodes ?? -1
      if (ea !== eb) return dir * (ea - eb)
    }
    if (sort === 'cachedAt') {
      return dir * (new Date(a.cachedAt).getTime() - new Date(b.cachedAt).getTime())
    }
    return 0
  })
}
