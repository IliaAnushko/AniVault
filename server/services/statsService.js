import { prisma } from '../lib/prisma.js'
import { WATCH_STATUSES } from '../constants/domain.js'
import { translateGenreName } from '../constants/genres.js'

const DEFAULT_EPISODE_SECONDS = 24 * 60

export async function getLibraryStats() {
  const [entries, cacheCount] = await Promise.all([
    prisma.watchEntry.findMany({
      include: {
        anime: {
          include: {
            genres: true,
          },
        },
      },
    }),
    prisma.animeCache.count(),
  ])

  const byStatus = Object.fromEntries(WATCH_STATUSES.map((s) => [s, 0]))
  const byMediaType = {}
  const scoreMap = new Map()
  for (let i = 1; i <= 10; i++) {
    scoreMap.set(i, 0)
  }
  const genreMap = new Map()

  let favoritesCount = 0
  let totalEpisodesWatched = 0
  let totalSecondsWatched = 0
  let scoreSum = 0
  let ratedCount = 0

  for (const entry of entries) {
    byStatus[entry.status] = (byStatus[entry.status] || 0) + 1
    if (entry.isFavorite) favoritesCount++

    const episodes = entry.watchedEpisodes || 0
    totalEpisodesWatched += episodes

    const durationSec = entry.anime?.averageEpisodeDuration || DEFAULT_EPISODE_SECONDS
    totalSecondsWatched += episodes * durationSec

    if (typeof entry.score === 'number') {
      scoreSum += entry.score
      ratedCount++
      scoreMap.set(entry.score, (scoreMap.get(entry.score) || 0) + 1)
    }

    const mType = entry.anime?.mediaType || 'unknown'
    byMediaType[mType] = (byMediaType[mType] || 0) + 1

    for (const genre of entry.anime?.genres || []) {
      const prev = genreMap.get(genre.id) || {
        id: genre.id,
        name: translateGenreName(genre.name, genre.id),
        count: 0,
        completedCount: 0,
      }
      prev.count++
      if (entry.status === 'completed') prev.completedCount++
      genreMap.set(genre.id, prev)
    }
  }

  const topGenres = Array.from(genreMap.values())
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ru'))
    .slice(0, 8)

  const scoreDistribution = Array.from(scoreMap.entries()).map(([score, count]) => ({
    score,
    count,
  }))

  return {
    totalEntries: entries.length,
    favoritesCount,
    totalEpisodesWatched,
    estimatedHoursWatched: Number((totalSecondsWatched / 3600).toFixed(1)),
    averageUserScore: ratedCount > 0 ? Number((scoreSum / ratedCount).toFixed(2)) : null,
    ratedCount,
    byStatus,
    byMediaType,
    scoreDistribution,
    topGenres,
    cacheCount,
  }
}
