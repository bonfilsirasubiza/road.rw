import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import api from '../api/client'
import { fill, matchesCopy } from '../content/matchesCopy'
import { getMatches } from '../services/matchesApi'
import { requestConnection } from '../services/connectionService'
import { CONNECT, reduceConnect } from '../utils/connectState'
import { useToast } from '../context/ToastContext'
import MatchCard from '../components/matches/MatchCard'
import MatchesFilters from '../components/matches/MatchesFilters'

const EMPTY_FILTERS = { distance: 'any', minAge: null, maxAge: null, interest: '' }

function SkeletonGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label={matchesCopy.grid.loading}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="overflow-hidden rounded-3xl bg-[#FFFFFF] shadow-portal-sm ring-1 ring-black/5">
          <div className="aspect-[4/5] w-full animate-pulse bg-slate-100" />
          <div className="space-y-2 p-3.5">
            <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Section 5 — Matches. White surface, image-first cards three per row with a
 * static red compatibility ring, a compact filters bar, and card actions for
 * like, comment, share, follow and viewing the member profile.
 */
export default function Matches() {
  const navigate = useNavigate()
  const toast = useToast()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [sort, setSort] = useState('best')
  const [likedIds, setLikedIds] = useState([])
  const [connectStates, setConnectStates] = useState({})
  const [connectingId, setConnectingId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      setMatches(await getMatches())
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const interests = useMemo(() => {
    const seen = new Set()
    const list = []
    for (const match of matches) {
      for (const tag of match.interests) {
        const key = tag.toLowerCase()
        if (!seen.has(key)) { seen.add(key); list.push(tag) }
      }
    }
    return list.slice(0, 8)
  }, [matches])

  const visible = useMemo(() => {
    let list = matches
    if (filters.minAge != null) list = list.filter((m) => (m.age ?? 0) >= filters.minAge)
    if (filters.maxAge != null) list = list.filter((m) => (m.age ?? 0) <= filters.maxAge)
    if (filters.distance !== 'any') {
      const max = Number(filters.distance)
      list = list.filter((m) => m.distanceKm == null || m.distanceKm <= max)
    }
    if (filters.interest) {
      list = list.filter((m) => m.interests.some((i) => i.toLowerCase() === filters.interest.toLowerCase()))
    }
    const sorted = [...list]
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name))
    else if (sort === 'newest') sorted.reverse()
    else sorted.sort((a, b) => b.compatibility - a.compatibility)
    return sorted
  }, [matches, filters, sort])

  const toggleLike = useCallback((match) => {
    setLikedIds((current) => current.includes(match.id)
      ? current.filter((id) => id !== match.id)
      : [...current, match.id])
    api.post(`/likes/${match.id}`).catch(() => { /* optimistic — a failed like is not fatal */ })
  }, [])

  const stateFor = (id) => connectStates[id] || CONNECT.NONE

  const toggleFollow = useCallback(async (match) => {
    const current = connectStates[match.id] || CONNECT.NONE
    if (current !== CONNECT.NONE) {
      setConnectStates((prev) => ({ ...prev, [match.id]: CONNECT.NONE }))
      toast?.info(fill(matchesCopy.grid.unfollowedToast, { name: match.name }))
      return
    }
    setConnectingId(match.id)
    try {
      await requestConnection({ userId: match.id })
      setConnectStates((prev) => ({ ...prev, [match.id]: reduceConnect(prev[match.id] || CONNECT.NONE, { type: 'request' }) }))
      toast?.success(fill(matchesCopy.grid.followingToast, { name: match.name }))
    } catch {
      toast?.error(matchesCopy.grid.followErrorToast)
    } finally {
      setConnectingId(null)
    }
  }, [connectStates, toast])

  const shareMatch = useCallback(async (match) => {
    const url = `${window.location.origin}/member/${match.id}`
    const copyLink = async () => {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
        return
      }
      const field = document.createElement('textarea')
      field.value = url
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      const copied = document.execCommand('copy')
      document.body.removeChild(field)
      if (!copied) throw new Error('copy failed')
    }

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${match.name} on ROAD`,
          text: `Take a look at ${match.name}'s profile on ROAD.`,
          url,
        })
        return
      }
      await copyLink()
      toast?.success(matchesCopy.grid.shareCopied)
    } catch (error) {
      if (error?.name === 'AbortError') return
      try {
        await copyLink()
        toast?.success(matchesCopy.grid.shareCopied)
      } catch {
        toast?.error(matchesCopy.grid.shareError)
      }
    }
  }, [toast])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDECEE] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#B71C2C]">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" /> {matchesCopy.label}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{matchesCopy.headline}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{matchesCopy.subtitle}</p>
        </div>
        <p className="text-sm font-semibold text-slate-400" aria-live="polite">
          {fill(matchesCopy.grid.results, { n: visible.length })}
        </p>
      </header>

      <MatchesFilters
        value={filters}
        onChange={setFilters}
        sort={sort}
        onSortChange={setSort}
        interests={interests}
        onReset={() => { setFilters(EMPTY_FILTERS); setSort('best') }}
      />

      {loading ? (
        <SkeletonGrid />
      ) : error ? (
        <div role="alert" className="rounded-3xl bg-[#FFFFFF] p-8 text-center shadow-portal-sm ring-1 ring-black/5">
          <p className="text-sm text-slate-600">{matchesCopy.grid.error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-[#E11D2E] px-5 text-sm font-bold text-white transition hover:bg-[#B71C2C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
          >
            {matchesCopy.grid.retry}
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFFFF] p-10 text-center shadow-portal-sm ring-1 ring-black/5">
          <Heart className="mx-auto h-9 w-9 text-[#E11D2E]" aria-hidden="true" />
          <p className="mt-4 text-lg font-extrabold text-slate-900">{matchesCopy.grid.empty}</p>
          <p className="mt-1 text-sm text-slate-500">{matchesCopy.grid.emptyHint}</p>
          <button
            type="button"
            onClick={() => { setFilters(EMPTY_FILTERS); setSort('best') }}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-[#E11D2E] px-5 text-sm font-bold text-white transition hover:bg-[#B71C2C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
          >
            {matchesCopy.grid.resetCta}
          </button>
        </div>
      ) : (
        <div data-testid="matches-grid" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              liked={likedIds.includes(match.id)}
              connectState={stateFor(match.id)}
              busy={connectingId === match.id}
              onLike={toggleLike}
              onShare={shareMatch}
              onView={(m) => navigate(`/member/${m.id}`)}
              onConnect={toggleFollow}
            />
          ))}
        </div>
      )}
    </div>
  )
}
