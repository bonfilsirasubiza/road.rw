import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Pause } from 'lucide-react'
import { setActiveAudio, clearActiveAudio } from './voicePlayback'
import { formatDuration } from './helpers'

const BARS = 20
const RATES = [1, 1.5, 2]

/** A stable 20-bar shape derived from the duration so every render matches. */
function makeBars(seed) {
  const base = Math.max(1, Math.floor((seed || 3) * 7))
  return Array.from({ length: BARS }, (_, i) => 28 + Math.round(64 * Math.abs(Math.sin((i + base) * 1.7))))
}

/**
 * Voice-note player: play/pause, a 20-bar waveform with a progress fill, an
 * elapsed readout and a 1x/1.5x/2x speed toggle. Playback is exclusive — the
 * module-level audio registry pauses any other note when this one starts.
 */
export default function VoicePlayer({ src, duration = 0, mine = false }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [total, setTotal] = useState(Number(duration) || 0)
  const [rate, setRate] = useState(1)

  const bars = useMemo(() => makeBars(total || duration), [total, duration])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined
    const onTime = () => setCurrent(audio.currentTime || 0)
    const onMeta = () => {
      if (isFinite(audio.duration) && audio.duration > 0) setTotal(audio.duration)
    }
    const onPause = () => setPlaying(false)
    const onEnd = () => {
      setPlaying(false)
      setCurrent(0)
      clearActiveAudio(audio)
    }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnd)
    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnd)
    }
  }, [])

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate
  }, [rate])

  useEffect(() => () => {
    const audio = audioRef.current
    if (audio) clearActiveAudio(audio)
  }, [])

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
    } else {
      setActiveAudio(audio)
      audio.play().catch(() => setPlaying(false))
      setPlaying(true)
    }
  }

  const seek = (e) => {
    const audio = audioRef.current
    if (!audio || !total) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    audio.currentTime = ratio * total
    setCurrent(ratio * total)
  }

  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0
  const filled = mine ? '#ffffff' : 'var(--c-crimson)'
  const empty = mine ? 'rgba(255,255,255,0.35)' : 'var(--c-border)'

  return (
    <div className="mt-1 flex items-center gap-2.5" style={{ minWidth: 210 }}>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className="rd-msg-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={mine ? { background: 'rgba(255,255,255,0.22)' } : { background: 'var(--c-crimson)', color: '#fff' }}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-[1px]" />}
      </button>

      <button
        type="button"
        onClick={seek}
        aria-label="Seek voice message"
        className="rd-msg-focus flex h-9 flex-1 items-center gap-[3px]"
      >
        {bars.map((h, i) => {
          const on = (i + 1) / BARS <= pct / 100
          return (
            <span
              key={i}
              className="w-[3px] rounded-full"
              style={{ height: `${h}%`, background: on ? filled : empty, minHeight: 4 }}
            />
          )
        })}
      </button>

      <span className="shrink-0 text-[11px] tabular-nums opacity-80">
        {formatDuration(playing || current > 0 ? current : total)}
      </span>

      <button
        type="button"
        onClick={() => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length])}
        aria-label={`Playback speed ${rate}x`}
        className="rd-msg-focus shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold"
        style={{ background: mine ? 'rgba(255,255,255,0.18)' : 'var(--c-hover)' }}
      >
        {rate}x
      </button>

      <audio ref={audioRef} src={src} preload="metadata" className="hidden" />
    </div>
  )
}
