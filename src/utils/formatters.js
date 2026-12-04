import { AIRING_STATUS_LABELS, MEDIA_TYPE_LABELS } from '@/constants/anime'

export function formatMediaType(type) {
  return MEDIA_TYPE_LABELS[type] || MEDIA_TYPE_LABELS.unknown
}

export function formatAiringStatus(status) {
  if (!status) return 'Неизвестно'
  return AIRING_STATUS_LABELS[status] || status
}

export function formatDateRu(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatRelativeDateRu(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return 'только что'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} мин. назад`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours} ч. назад`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays} дн. назад`
  return formatDateRu(value)
}

export function toInputDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function formatEpisodesProgress(watched, total) {
  const w = Number(watched || 0)
  return total ? `${w} / ${total}` : `${w} / ?`
}

export function calcProgressPercent(watched, total) {
  const w = Number(watched || 0)
  if (!total || total <= 0) {
    return w > 0 ? Math.min(100, Math.round((w / 24) * 100)) : 0
  }
  return Math.min(100, Math.round((w / total) * 100))
}
