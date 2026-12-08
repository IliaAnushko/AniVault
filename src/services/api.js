export class ApiError extends Error {
  constructor(message, status = 500, code = 'API_ERROR', details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, params } = options
  const url = new URL(`/api${path}`, window.location.origin)

  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val))
      }
    }
  }

  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(url.pathname + url.search, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Сервер AniVault недоступен. Убедитесь, что backend запущен.',
      0,
      'NETWORK_ERROR',
    )
  }

  let data = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null)
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Ошибка сервера (HTTP ${response.status})`,
      response.status,
      data?.code || 'API_ERROR',
      data?.details,
    )
  }

  return data
}

export const api = {
  getHealth: (checkMal = false) =>
    request('/health', { params: checkMal ? { checkMal: 'true' } : undefined }),

  getCatalog: (params) => request('/anime/catalog', { params }),

  getAnimeDetails: (malId, refresh = false) =>
    request(`/anime/${malId}`, { params: refresh ? { refresh: 'true' } : undefined }),

  getOverview: () => request('/overview'),

  getLibrary: (params) => request('/library', { params }),

  upsertLibraryEntry: (payload) => request('/library', { method: 'POST', body: payload }),

  updateLibraryEntry: (id, payload) =>
    request(`/library/${id}`, { method: 'PATCH', body: payload }),

  incrementEpisode: (id, delta = 1) =>
    request(`/library/${id}/increment`, { method: 'POST', body: { delta } }),

  deleteLibraryEntry: (id) => request(`/library/${id}`, { method: 'DELETE' }),

  getStats: () => request('/stats'),

  getAchievements: () => request('/achievements'),

  exportBackup: () => request('/backup/export'),

  importBackup: (data, mode = 'merge') =>
    request('/backup/import', { method: 'POST', body: { data, mode } }),

  previewShikimoriProfile: (profile) =>
    request('/import/shikimori/preview', { params: { profile } }),

  importShikimoriProfile: (payload) =>
    request('/import/shikimori', { method: 'POST', body: payload }),

  importShikimoriXml: (xml, mode = 'merge') =>
    request('/import/shikimori/xml', { method: 'POST', body: { xml, mode } }),

  seedDemo: () => request('/demo/seed', { method: 'POST' }),
}
