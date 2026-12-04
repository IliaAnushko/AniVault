import { prisma } from '../lib/prisma.js'

function countCompletedGenre(entries, genreNames) {
  const targets = new Set(genreNames.map((n) => n.toLowerCase()))
  const matched = entries.filter(
    (e) =>
      e.status === 'completed' && e.anime?.genres?.some((g) => targets.has(g.name.toLowerCase())),
  )
  return {
    value: matched.length,
    entryIds: matched.map((e) => e.id),
  }
}

export const ACHIEVEMENT_DEFINITIONS = [
  {
    code: 'completed_1',
    title: 'Первый финиш',
    description: 'Завершить просмотр 1 аниме-тайтла.',
    category: 'Count',
    targetValue: 1,
    evaluate(entries) {
      const matched = entries.filter((e) => e.status === 'completed')
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'completed_5',
    title: 'Набирая обороты',
    description: 'Завершить просмотр 5 аниме-тайтлов.',
    category: 'Count',
    targetValue: 5,
    evaluate(entries) {
      const matched = entries.filter((e) => e.status === 'completed')
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'completed_15',
    title: 'Опытный зритель',
    description: 'Завершить просмотр 15 аниме-тайтлов.',
    category: 'Count',
    targetValue: 15,
    evaluate(entries) {
      const matched = entries.filter((e) => e.status === 'completed')
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'completed_30',
    title: 'Хранитель коллекции',
    description: 'Завершить просмотр 30 аниме-тайтлов.',
    category: 'Count',
    targetValue: 30,
    evaluate(entries) {
      const matched = entries.filter((e) => e.status === 'completed')
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'episodes_24',
    title: 'Марафон сезона',
    description: 'Просмотреть суммарно 24 эпизода.',
    category: 'Count',
    targetValue: 24,
    evaluate(entries) {
      const matched = entries.filter((e) => e.watchedEpisodes > 0)
      const total = matched.reduce((acc, e) => acc + e.watchedEpisodes, 0)
      return { value: total, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'episodes_100',
    title: 'Сотня серий',
    description: 'Просмотреть суммарно 100 эпизодов.',
    category: 'Count',
    targetValue: 100,
    evaluate(entries) {
      const matched = entries.filter((e) => e.watchedEpisodes > 0)
      const total = matched.reduce((acc, e) => acc + e.watchedEpisodes, 0)
      return { value: total, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'episodes_500',
    title: 'Легенда экрана',
    description: 'Просмотреть суммарно 500 эпизодов.',
    category: 'Count',
    targetValue: 500,
    evaluate(entries) {
      const matched = entries.filter((e) => e.watchedEpisodes > 0)
      const total = matched.reduce((acc, e) => acc + e.watchedEpisodes, 0)
      return { value: total, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'favorites_3',
    title: 'Золотая полка',
    description: 'Добавить 3 тайтла в «Избранное».',
    category: 'Count',
    targetValue: 3,
    evaluate(entries) {
      const matched = entries.filter((e) => e.isFavorite)
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'genre_action_3',
    title: 'Поклонник экшена',
    description: 'Завершить 3 тайтла в жанре «Экшен».',
    category: 'Genre',
    targetValue: 3,
    evaluate(entries) {
      return countCompletedGenre(entries, ['Action'])
    },
  },
  {
    code: 'genre_drama_3',
    title: 'Ценитель драмы',
    description: 'Завершить 3 тайтла в жанре «Драма».',
    category: 'Genre',
    targetValue: 3,
    evaluate(entries) {
      return countCompletedGenre(entries, ['Drama'])
    },
  },
  {
    code: 'genre_comedy_3',
    title: 'Любитель комедий',
    description: 'Завершить 3 тайтла в жанре «Комедия».',
    category: 'Genre',
    targetValue: 3,
    evaluate(entries) {
      return countCompletedGenre(entries, ['Comedy'])
    },
  },
  {
    code: 'genre_worlds_3',
    title: 'Путешественник миров',
    description: 'Завершить 3 тайтла в жанре «Фэнтези» или «Фантастика».',
    category: 'Genre',
    targetValue: 3,
    evaluate(entries) {
      return countCompletedGenre(entries, ['Fantasy', 'Sci-Fi'])
    },
  },
  {
    code: 'genre_diversity_5',
    title: 'Широкий кругозор',
    description: 'Охватить минимум 5 разных жанров в завершённых тайтлах.',
    category: 'Genre',
    targetValue: 5,
    evaluate(entries) {
      const completed = entries.filter((e) => e.status === 'completed')
      const genreSet = new Set()
      for (const e of completed) {
        for (const g of e.anime?.genres || []) {
          genreSet.add(g.id)
        }
      }
      return { value: genreSet.size, entryIds: completed.map((e) => e.id) }
    },
  },
  {
    code: 'score_5',
    title: 'Начинающий критик',
    description: 'Выставить личную оценку 5 тайтлам.',
    category: 'Score',
    targetValue: 5,
    evaluate(entries) {
      const matched = entries.filter((e) => typeof e.score === 'number')
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'score_15',
    title: 'Главный рецензент',
    description: 'Выставить личную оценку 15 тайтлам.',
    category: 'Score',
    targetValue: 15,
    evaluate(entries) {
      const matched = entries.filter((e) => typeof e.score === 'number')
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
  {
    code: 'notes_3',
    title: 'Летописец',
    description: 'Оставить личные текстовые заметки к 3 тайтлам.',
    category: 'Score',
    targetValue: 3,
    evaluate(entries) {
      const matched = entries.filter((e) => e.notes && e.notes.trim().length > 0)
      return { value: matched.length, entryIds: matched.map((e) => e.id) }
    },
  },
]

export async function ensureAchievementCatalog(tx = prisma) {
  for (const def of ACHIEVEMENT_DEFINITIONS) {
    await tx.achievement.upsert({
      where: { code: def.code },
      update: {
        title: def.title,
        description: def.description,
        category: def.category,
        targetValue: def.targetValue,
      },
      create: {
        code: def.code,
        title: def.title,
        description: def.description,
        category: def.category,
        targetValue: def.targetValue,
        currentValue: 0,
      },
    })
  }
}

export async function recalculateAchievements(tx = prisma) {
  await ensureAchievementCatalog(tx)

  const [entries, existingRows] = await Promise.all([
    tx.watchEntry.findMany({
      include: {
        anime: {
          include: {
            genres: true,
          },
        },
      },
    }),
    tx.achievement.findMany(),
  ])

  const byCode = new Map(existingRows.map((row) => [row.code, row]))
  const now = new Date()
  const newlyUnlocked = []
  const updatedList = []

  for (const def of ACHIEVEMENT_DEFINITIONS) {
    const existing = byCode.get(def.code)
    const { value, entryIds } = def.evaluate(entries)
    const currentValue = Math.max(0, Number(value) || 0)
    const isUnlocked = currentValue >= def.targetValue

    let unlockedAt = existing?.unlockedAt ?? null
    if (isUnlocked && !unlockedAt) {
      unlockedAt = now
      newlyUnlocked.push({
        code: def.code,
        title: def.title,
        description: def.description,
        category: def.category,
      })
    } else if (!isUnlocked && unlockedAt) {
      unlockedAt = null
    }

    const updated = await tx.achievement.update({
      where: { code: def.code },
      data: {
        currentValue,
        unlockedAt,
        entries: {
          set: entryIds.map((id) => ({ id })),
        },
      },
    })
    updatedList.push(updated)
  }

  return {
    achievements: updatedList,
    newlyUnlocked,
  }
}

export async function listAchievements() {
  await ensureAchievementCatalog(prisma)
  const count = await prisma.achievement.count()
  if (count === 0) {
    await recalculateAchievements(prisma)
  }
  return prisma.achievement.findMany({
    orderBy: [{ unlockedAt: 'desc' }, { category: 'asc' }, { targetValue: 'asc' }],
  })
}
