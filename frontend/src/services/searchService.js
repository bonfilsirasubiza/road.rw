import { SEARCH_INDEX, SEARCH_GROUPS, TRENDING, groupResults as groupMockResults } from '../mocks/search'

/**
 * Search service — the single entry point for every search surface.
 *
 * The component contract is deliberately narrow: `search(query, { signal })`
 * resolves to a flat list of `{ type, id, title, subtitle, to }` items. Today it
 * runs against the local mock index; swapping in a real backend is a one-line
 * call to `setSearchAdapter(fn)` at app boot:
 *
 *   setSearchAdapter(async (q, { signal }) => {
 *     const { data } = await api.get('/search', { params: { q }, signal })
 *     return data.items
 *   })
 *
 * Results are memoised per query so repeated keystrokes and re-opens are free,
 * and every request is abortable so a fast typist never sees a stale panel.
 */

const cache = new Map()
const LATENCY = 60

/** Rank title hits above keyword hits, then by earliest position. */
function localSearch(query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return []
  if (cache.has(q)) return cache.get(q)

  const scored = []
  for (const item of SEARCH_INDEX) {
    const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase()
    const at = hay.indexOf(q)
    if (at === -1) continue
    const titleAt = item.title.toLowerCase().indexOf(q)
    scored.push({ item, rank: titleAt === -1 ? 1 : 0, at: titleAt === -1 ? at : titleAt })
  }
  scored.sort((a, b) => a.rank - b.rank || a.at - b.at || a.item.title.localeCompare(b.item.title))

  const out = scored.slice(0, 24).map((s) => s.item)
  cache.set(q, out)
  return out
}

let adapter = null

/** Swap the transport for a real backend. Clears the memo cache. */
export function setSearchAdapter(fn) {
  adapter = typeof fn === 'function' ? fn : null
  cache.clear()
}

/** Resolve query → flat result items. Abortable; memoised for the mock path. */
export function search(query, { signal } = {}) {
  const q = String(query || '').trim()
  if (!q) return Promise.resolve([])

  if (adapter) return adapter(q, { signal })

  return new Promise((resolve, reject) => {
    const id = setTimeout(() => {
      if (signal?.aborted) {
        reject(new DOMException('aborted', 'AbortError'))
        return
      }
      resolve(localSearch(q))
    }, LATENCY)
    signal?.addEventListener?.('abort', () => {
      clearTimeout(id)
      reject(new DOMException('aborted', 'AbortError'))
    })
  })
}

export function trending() {
  return TRENDING
}

export const groupResults = groupMockResults
export const groups = SEARCH_GROUPS

export function clearSearchCache() {
  cache.clear()
}

export default { search, trending, setSearchAdapter, groupResults, groups, clearSearchCache }
