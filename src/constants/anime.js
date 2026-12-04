export const WATCH_STATUSES = [
  {
    value: 'watching',
    label: 'Смотрю',
    shortLabel: 'Смотрю',
    color: 'var(--color-status-watching)',
    badgeStyle: {
      color: 'var(--color-status-watching)',
      borderColor: 'color-mix(in srgb, var(--color-status-watching) 35%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--color-status-watching) 14%, transparent)',
    },
  },
  {
    value: 'completed',
    label: 'Просмотрено',
    shortLabel: 'Готово',
    color: 'var(--color-status-completed)',
    badgeStyle: {
      color: 'var(--color-status-completed)',
      borderColor: 'color-mix(in srgb, var(--color-status-completed) 35%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--color-status-completed) 14%, transparent)',
    },
  },
  {
    value: 'plan_to_watch',
    label: 'В планах',
    shortLabel: 'В планах',
    color: 'var(--color-status-planned)',
    badgeStyle: {
      color: 'var(--color-status-planned)',
      borderColor: 'color-mix(in srgb, var(--color-status-planned) 35%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--color-status-planned) 14%, transparent)',
    },
  },
  {
    value: 'on_hold',
    label: 'Отложено',
    shortLabel: 'Пауза',
    color: 'var(--color-status-hold)',
    badgeStyle: {
      color: 'var(--color-status-hold)',
      borderColor: 'color-mix(in srgb, var(--color-status-hold) 35%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--color-status-hold) 14%, transparent)',
    },
  },
  {
    value: 'dropped',
    label: 'Брошено',
    shortLabel: 'Брошено',
    color: 'var(--color-status-dropped)',
    badgeStyle: {
      color: 'var(--color-status-dropped)',
      borderColor: 'color-mix(in srgb, var(--color-status-dropped) 35%, transparent)',
      backgroundColor: 'color-mix(in srgb, var(--color-status-dropped) 14%, transparent)',
    },
  },
]

export const WATCH_STATUS_MAP = Object.fromEntries(WATCH_STATUSES.map((item) => [item.value, item]))

export const MEDIA_TYPE_LABELS = {
  tv: 'TV Сериал',
  movie: 'Фильм',
  ova: 'OVA',
  ona: 'ONA',
  special: 'Спецвыпуск',
  music: 'Клип',
  unknown: 'Другое',
}

export const MEDIA_TYPE_OPTIONS = [
  { value: 'tv', label: 'TV Сериал' },
  { value: 'movie', label: 'Фильм' },
  { value: 'ova', label: 'OVA' },
  { value: 'ona', label: 'ONA' },
  { value: 'special', label: 'Спецвыпуск' },
]

export const AIRING_STATUS_LABELS = {
  finished_airing: 'Завершён',
  currently_airing: 'Онгоинг',
  not_yet_aired: 'Анонс',
}

export const AIRING_STATUS_OPTIONS = [
  { value: 'all', label: 'Любой выход' },
  { value: 'currently_airing', label: 'Онгоинг' },
  { value: 'finished_airing', label: 'Завершён' },
  { value: 'not_yet_aired', label: 'Анонс' },
]

export const EPISODE_BUCKET_OPTIONS = [
  { value: 'all', label: 'Любая длина' },
  { value: '1', label: 'Полный метр / 1 эп.' },
  { value: 'short', label: 'Короткие (2–12 эп.)' },
  { value: 'medium', label: 'Стандарт (13–26 эп.)' },
  { value: 'long', label: 'Длинные (27+ эп.)' },
  { value: 'unknown', label: 'Онгоинги (? эп.)' },
]

export const SCORE_RANGE_OPTIONS = [
  { value: 'all', label: 'Все оценки' },
  { value: '9-10', label: 'Высокие (9–10)' },
  { value: '7-8', label: 'Хорошие (7–8)' },
  { value: '1-6', label: 'Ниже 7 (1–6)' },
  { value: 'unrated', label: 'Без оценки' },
]

export const CATALOG_MIN_SCORE_OPTIONS = [
  { value: 0, label: 'Любой рейтинг' },
  { value: 7, label: 'MAL 7.0+' },
  { value: 7.5, label: 'MAL 7.5+' },
  { value: 8, label: 'MAL 8.0+' },
  { value: 8.5, label: 'MAL 8.5+' },
  { value: 9, label: 'MAL 9.0+' },
]

export const CATALOG_IN_LIBRARY_OPTIONS = [
  { value: 'all', label: 'Все тайтлы' },
  { value: 'out', label: 'Ещё нет в списке' },
  { value: 'in', label: 'Уже в библиотеке' },
]

export const RANKING_TYPES = [
  { value: 'all', label: 'Топ рейтинга' },
  { value: 'bypopularity', label: 'Популярное' },
  { value: 'airing', label: 'Сейчас в эфире' },
  { value: 'upcoming', label: 'Ожидаемые' },
  { value: 'tv', label: 'Лучшие сериалы' },
  { value: 'movie', label: 'Лучшие фильмы' },
]

export const SEASON_OPTIONS = [
  { value: 'winter', label: 'Зима' },
  { value: 'spring', label: 'Весна' },
  { value: 'summer', label: 'Лето' },
  { value: 'fall', label: 'Осень' },
]

export const CATALOG_SORT_OPTIONS = [
  { value: 'default', label: 'Порядок MAL' },
  { value: 'meanScore', label: 'По рейтингу MAL' },
  { value: 'rank', label: 'По рангу MAL' },
  { value: 'popularity', label: 'По популярности' },
  { value: 'seasonYear', label: 'По году выхода' },
  { value: 'totalEpisodes', label: 'По числу серий' },
  { value: 'title', label: 'По названию' },
]

export const SORT_OPTIONS = [
  { value: 'updatedAt', label: 'По дате обновления' },
  { value: 'score', label: 'По моей оценке' },
  { value: 'meanScore', label: 'По рейтингу MAL' },
  { value: 'progress', label: 'По прогрессу' },
  { value: 'totalEpisodes', label: 'По длине (серии)' },
  { value: 'title', label: 'По названию' },
  { value: 'createdAt', label: 'По дате добавления' },
]

export const ACHIEVEMENT_CATEGORIES = {
  Count: 'Количество и серии',
  Genre: 'Жанры',
  Score: 'Оценки и заметки',
}

export function getCurrentSeasonDefaults() {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  if (month <= 3) return { year, season: 'winter' }
  if (month <= 6) return { year, season: 'spring' }
  if (month <= 9) return { year, season: 'summer' }
  return { year, season: 'fall' }
}
