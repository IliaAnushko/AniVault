export const WATCH_STATUSES = ['watching', 'completed', 'plan_to_watch', 'on_hold', 'dropped']

export const WATCH_STATUS_LABELS = {
  watching: 'Смотрю',
  completed: 'Просмотрено',
  plan_to_watch: 'В планах',
  on_hold: 'Отложено',
  dropped: 'Брошено',
}

export const MEDIA_TYPE_LABELS = {
  tv: 'TV Сериал',
  movie: 'Фильм',
  ova: 'OVA',
  ona: 'ONA',
  special: 'Спецвыпуск',
  music: 'Клип',
  unknown: 'Неизвестно',
}

export const AIRING_STATUS_LABELS = {
  finished_airing: 'Завершён',
  currently_airing: 'Онгоинг',
  not_yet_aired: 'Анонс',
}

export const RANKING_TYPES = [
  { value: 'all', label: 'Топ рейтинга' },
  { value: 'bypopularity', label: 'Популярное' },
  { value: 'airing', label: 'Сейчас в эфире' },
  { value: 'upcoming', label: 'Ожидаемые анонсы' },
  { value: 'movie', label: 'Лучшие фильмы' },
  { value: 'tv', label: 'Лучшие сериалы' },
]

export const SEASONS = ['winter', 'spring', 'summer', 'fall']

export function getCurrentSeasonInfo(date = new Date()) {
  const month = date.getMonth() + 1
  const year = date.getFullYear()
  if (month <= 3) return { year, season: 'winter' }
  if (month <= 6) return { year, season: 'spring' }
  if (month <= 9) return { year, season: 'summer' }
  return { year, season: 'fall' }
}

export class AppError extends Error {
  constructor(message, status = 400, code = 'BAD_REQUEST', details = null) {
    super(message)
    this.name = 'AppError'
    this.status = status
    this.code = code
    this.details = details
  }
}
