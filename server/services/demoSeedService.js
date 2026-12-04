import { prisma } from '../lib/prisma.js'
import { upsertAnimeCache } from './animeCacheService.js'
import { recalculateAchievements } from './achievementService.js'

const DEMO_ANIME = [
  {
    malId: 1,
    title: 'Cowboy Bebop',
    titleEn: 'Cowboy Bebop',
    titleJa: 'カウボーイビバップ',
    synonyms: ['Ковбой Бибоп'],
    synopsis:
      'В 2071 году команда охотников за головами путешествует по Солнечной системе на корабле «Бибоп» в поисках беглых преступников и собственного прошлого.',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 26,
    averageEpisodeDuration: 1440,
    meanScore: 8.75,
    rank: 48,
    popularity: 43,
    startDate: '1998-04-03',
    endDate: '1999-04-24',
    seasonYear: 1998,
    seasonName: 'spring',
    genres: [
      { id: 1, name: 'Action' },
      { id: 24, name: 'Sci-Fi' },
      { id: 46, name: 'Award Winning' },
    ],
    studios: [{ id: 14, name: 'Sunrise' }],
  },
  {
    malId: 5114,
    title: 'Fullmetal Alchemist: Brotherhood',
    titleEn: 'Fullmetal Alchemist: Brotherhood',
    titleJa: '鋼の錬金術師 FULLMETAL ALCHEMIST',
    synonyms: ['Стальной алхимик: Братство'],
    synopsis:
      'Братья Эдвард и Альфонс Элрики нарушают главный запрет алхимии и отправляются на поиски Философского камня, чтобы вернуть утраченные тела.',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 64,
    averageEpisodeDuration: 1460,
    meanScore: 9.09,
    rank: 3,
    popularity: 3,
    startDate: '2009-04-05',
    endDate: '2010-07-04',
    seasonYear: 2009,
    seasonName: 'spring',
    genres: [
      { id: 1, name: 'Action' },
      { id: 2, name: 'Adventure' },
      { id: 8, name: 'Drama' },
      { id: 10, name: 'Fantasy' },
    ],
    studios: [{ id: 4, name: 'Bones' }],
  },
  {
    malId: 9253,
    title: 'Steins;Gate',
    titleEn: 'Steins;Gate',
    titleJa: 'シュタインズ・ゲート',
    synonyms: ['Врата Штейна'],
    synopsis:
      'Эксцентричный учёный Ринтаро Окабэ случайно создаёт устройство, способное отправлять сообщения в прошлое, что запускает цепочку непредсказуемых последствий.',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 24,
    averageEpisodeDuration: 1440,
    meanScore: 9.07,
    rank: 4,
    popularity: 13,
    startDate: '2011-04-06',
    endDate: '2011-09-14',
    seasonYear: 2011,
    seasonName: 'spring',
    genres: [
      { id: 8, name: 'Drama' },
      { id: 24, name: 'Sci-Fi' },
      { id: 41, name: 'Suspense' },
    ],
    studios: [{ id: 314, name: 'White Fox' }],
  },
  {
    malId: 52991,
    title: 'Sousou no Frieren',
    titleEn: 'Frieren: Beyond Journey’s End',
    titleJa: '葬送のフリーレン',
    synonyms: ['Провожающая в последний путь Фрирен'],
    synopsis:
      'После победы над Королём Демонов эльфийская волшебница Фрирен осознаёт быстротечность человеческой жизни и отправляется в новое путешествие.',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 28,
    averageEpisodeDuration: 1440,
    meanScore: 9.3,
    rank: 1,
    popularity: 165,
    startDate: '2023-09-29',
    endDate: '2024-03-22',
    seasonYear: 2023,
    seasonName: 'fall',
    genres: [
      { id: 2, name: 'Adventure' },
      { id: 8, name: 'Drama' },
      { id: 10, name: 'Fantasy' },
    ],
    studios: [{ id: 11, name: 'Madhouse' }],
  },
  {
    malId: 199,
    title: 'Sen to Chihiro no Kamikakushi',
    titleEn: 'Spirited Away',
    titleJa: '千と千尋の神隠し',
    synonyms: ['Унесённые призраками'],
    synopsis:
      'Десятилетняя Тихиро попадает в загадочный мир духов и должна проявить смелость, чтобы спасти своих родителей.',
    mediaType: 'movie',
    airingStatus: 'finished_airing',
    totalEpisodes: 1,
    averageEpisodeDuration: 7500,
    meanScore: 8.77,
    rank: 41,
    popularity: 45,
    startDate: '2001-07-20',
    endDate: '2001-07-20',
    seasonYear: 2001,
    seasonName: 'summer',
    genres: [
      { id: 2, name: 'Adventure' },
      { id: 10, name: 'Fantasy' },
      { id: 46, name: 'Award Winning' },
    ],
    studios: [{ id: 21, name: 'Studio Ghibli' }],
  },
  {
    malId: 33352,
    title: 'Violet Evergarden',
    titleEn: 'Violet Evergarden',
    titleJa: 'ヴァイオレット・エヴァーガーデン',
    synonyms: ['Вайолет Эвергарден'],
    synopsis:
      'Бывшая девушка-солдат устраивается автозаписывающей куклой в почтовую службу, чтобы научиться понимать человеческие чувства и смысл слов «я люблю тебя».',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 13,
    averageEpisodeDuration: 1440,
    meanScore: 8.68,
    rank: 66,
    popularity: 56,
    startDate: '2018-01-11',
    endDate: '2018-04-05',
    seasonYear: 2018,
    seasonName: 'winter',
    genres: [{ id: 8, name: 'Drama' }],
    studios: [{ id: 2, name: 'Kyoto Animation' }],
  },
  {
    malId: 40748,
    title: 'Jujutsu Kaisen',
    titleEn: 'Jujutsu Kaisen',
    titleJa: '呪術廻戦',
    synonyms: ['Магическая битва'],
    synopsis:
      'Старшеклассник Юдзи Итадори поступает в Токийский магический техникум, чтобы сражаться с проклятиями и собрать все пальцы Рёмэна Сукуны.',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 24,
    averageEpisodeDuration: 1440,
    meanScore: 8.56,
    rank: 112,
    popularity: 14,
    startDate: '2020-10-03',
    endDate: '2021-03-27',
    seasonYear: 2020,
    seasonName: 'fall',
    genres: [
      { id: 1, name: 'Action' },
      { id: 10, name: 'Fantasy' },
    ],
    studios: [{ id: 569, name: 'MAPPA' }],
  },
  {
    malId: 37999,
    title: 'Kaguya-sama wa Kokurasetai',
    titleEn: 'Kaguya-sama: Love is War',
    titleJa: 'かぐや様は告らせたい～天才たちの恋愛頭脳戦～',
    synonyms: ['Госпожа Кагуя: В любви как на войне'],
    synopsis:
      'Президент и вице-президент школьного совета элитной академии ведут изощрённую интеллектуальную дуэль, пытаясь заставить друг друга признаться в любви первыми.',
    mediaType: 'tv',
    airingStatus: 'finished_airing',
    totalEpisodes: 12,
    averageEpisodeDuration: 1440,
    meanScore: 8.4,
    rank: 196,
    popularity: 51,
    startDate: '2019-01-12',
    endDate: '2019-03-30',
    seasonYear: 2019,
    seasonName: 'winter',
    genres: [
      { id: 4, name: 'Comedy' },
      { id: 22, name: 'Romance' },
    ],
    studios: [{ id: 56, name: 'A-1 Pictures' }],
  },
]

const DEMO_ENTRIES = [
  {
    malId: 52991,
    status: 'watching',
    watchedEpisodes: 14,
    score: 10,
    isFavorite: true,
    notes: 'Потрясающая атмосфера спокойного путешествия и музыка Эвана Колла.',
    daysAgoStart: 12,
  },
  {
    malId: 1,
    status: 'completed',
    watchedEpisodes: 26,
    score: 9,
    isFavorite: true,
    notes: 'Нестареющая классика, джаз и финал, который запоминается навсегда.',
    daysAgoStart: 45,
    daysAgoFinish: 30,
  },
  {
    malId: 9253,
    status: 'completed',
    watchedEpisodes: 24,
    score: 10,
    isFavorite: true,
    notes: 'El Psy Kongroo. Вторая половина сезона смотрится на одном дыхании.',
    daysAgoStart: 28,
    daysAgoFinish: 20,
  },
  {
    malId: 199,
    status: 'completed',
    watchedEpisodes: 1,
    score: 9,
    isFavorite: false,
    notes: null,
    daysAgoStart: 18,
    daysAgoFinish: 18,
  },
  {
    malId: 5114,
    status: 'on_hold',
    watchedEpisodes: 32,
    score: null,
    isFavorite: false,
    notes: 'Остановился на середине, вернусь на выходных.',
    daysAgoStart: 25,
  },
  {
    malId: 33352,
    status: 'plan_to_watch',
    watchedEpisodes: 0,
    score: null,
    isFavorite: false,
    notes: 'Посмотреть в оригинале с субтитрами.',
  },
]

export async function seedDemoCatalogAndLibrary() {
  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000

  return prisma.$transaction(async (tx) => {
    const animeIdByMalId = new Map()
    for (const item of DEMO_ANIME) {
      const saved = await upsertAnimeCache(item, tx)
      // Помечаем кэш чуть устаревшим, чтобы при появлении MAL_CLIENT_ID сразу подтянулись реальные постеры с MAL
      const oldDate = new Date(now - 72 * 60 * 60 * 1000)
      await tx.animeCache.update({
        where: { id: saved.id },
        data: { cachedAt: oldDate },
      })
      animeIdByMalId.set(item.malId, saved.id)
    }

    let createdEntries = 0
    for (const entry of DEMO_ENTRIES) {
      const animeId = animeIdByMalId.get(entry.malId)
      if (!animeId) continue
      const existing = await tx.watchEntry.findUnique({ where: { animeId } })
      if (existing) continue

      await tx.watchEntry.create({
        data: {
          animeId,
          status: entry.status,
          watchedEpisodes: entry.watchedEpisodes,
          score: entry.score,
          isFavorite: entry.isFavorite,
          notes: entry.notes,
          startedAt: entry.daysAgoStart ? new Date(now - entry.daysAgoStart * dayMs) : null,
          finishedAt: entry.daysAgoFinish ? new Date(now - entry.daysAgoFinish * dayMs) : null,
        },
      })
      createdEntries++
    }

    const { newlyUnlocked } = await recalculateAchievements(tx)
    return {
      cachedTitles: DEMO_ANIME.length,
      createdEntries,
      newlyUnlocked,
    }
  })
}
