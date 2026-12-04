import { MEDIA_TYPE_OPTIONS } from '@/constants/anime'

/**
 * Разбирает CSV-строку из query-параметров в массив положительных целых ID.
 */
export function parseCsvIds(raw) {
  if (!raw) return []
  return String(raw)
    .split(',')
    .map((x) => Number(x))
    .filter((n) => Number.isInteger(n) && n > 0)
}

/**
 * Разбирает CSV-строку из query-параметров в массив непустых строковых значений.
 */
export function parseCsvStrings(raw) {
  if (!raw) return []
  return String(raw).split(',').filter(Boolean)
}

/**
 * Преобразует фасеты форматов (TV, Movie, OVA...) в список опций для FacetMultiSelect.
 */
export function buildMediaTypeFacetOptions(facets) {
  const countMap = new Map((facets?.mediaTypes || []).map((m) => [m.value, m.count]))
  return MEDIA_TYPE_OPTIONS.map((opt) => ({
    id: opt.value,
    name: opt.label,
    count: countMap.get(opt.value) ?? 0,
  }))
}

/**
 * Строит словарь id -> name по массиву фасетных элементов.
 */
export function buildNamedFacetMap(items = []) {
  return new Map((items || []).map((item) => [String(item.id), item.name]))
}

/**
 * Определяет начальное состояние панели фильтров (открыта на планшетах и десктопах, свёрнута на телефонах).
 */
export function getInitialFiltersOpen() {
  return typeof window !== 'undefined' ? window.innerWidth >= 640 : true
}
