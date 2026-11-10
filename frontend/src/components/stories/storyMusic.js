import { useEffect, useRef } from 'react'

/**
 * Story music beds, synthesised in the browser with the Web Audio API.
 *
 * The platform ships no licensed audio files and a CDN link would 404 or be
 * blocked behind CORS, so each track is generated from a handful of
 * oscillators and a low-pass filter: a warm pad for "Acoustic", a round bass
 * and beat for "Afrobeat", a soft detuned wobble for "Lo-fi". The result is a
 * quiet, pleasant loop that proves a story carries sound without adding media
 * weight or a network dependency.
 *
 * A single `StoryMusicPlayer` owns one `AudioContext`; `useStoryMusic` starts
 * and stops it in step with React. Browsers refuse to start audio outside a
 * user gesture, which is why the editor previews on a button press and the
 * viewer starts from the tap that opened it.
 */

const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

const TRACKS = {
  afrobeat: {
    root: 45,
    chords: [
      [0, 7, 12, 16],
      [5, 12, 17, 21],
      [7, 14, 19, 24],
      [0, 7, 12, 16],
    ],
    bpm: 104,
    wave: 'triangle',
    cutoff: 2400,
    bass: true,
    kick: true,
    hat: true,
  },
  acoustic: {
    root: 48,
    chords: [
      [0, 4, 7, 12],
      [5, 9, 12, 17],
      [7, 11, 14, 19],
      [0, 4, 7, 12],
    ],
    bpm: 84,
    wave: 'sine',
    cutoff: 3200,
    arp: true,
  },
  lofi: {
    root: 50,
    chords: [
      [0, 3, 7, 10],
      [5, 8, 12, 15],
      [3, 7, 10, 14],
      [0, 3, 7, 10],
    ],
    bpm: 72,
    wave: 'sine',
    cutoff: 1500,
    detune: 7,
    arp: true,
  },
}

/** The track keys the creator offers, in menu order. */
export const MUSIC_TRACK_KEYS = ['afrobeat', 'acoustic', 'lofi']

/** Is this a music key that has an audible bed? */
export function hasMusic(key) {
  return Boolean(key) && key !== 'none' && Boolean(TRACKS[key])
}

let sharedContext = null

function audioContext() {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  if (!sharedContext) sharedContext = new Ctor()
  if (sharedContext.state === 'suspended') sharedContext.resume().catch(() => {})
  return sharedContext
}

export class StoryMusicPlayer {
  constructor() {
    this.volume = 0.5
    this.master = null
    this.track = null
    this.timer = null
    this.beat = 0
    this.chordIndex = 0
    this.nextTime = 0
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value))
    if (this.master && sharedContext) this.master.gain.value = this.volume
  }

  isPlaying() {
    return Boolean(this.timer)
  }

  start(key) {
    if (!hasMusic(key)) return this.stop()
    const ac = audioContext()
    if (!ac) return undefined
    this.stop()

    const track = TRACKS[key]
    const master = ac.createGain()
    master.gain.value = this.volume
    master.connect(ac.destination)

    this.master = master
    this.track = track
    this.beatDur = 60 / track.bpm
    this.beat = 0
    this.chordIndex = 0
    // A small lead-in so the first scheduled note lands after the context
    // resumes rather than being swallowed by the resume latency.
    this.nextTime = ac.currentTime + 0.1
    this.noise = null
    this.timer = window.setInterval(() => this.tick(ac), 25)
    this.tick(ac)
    return this
  }

  tick(ac) {
    const horizon = ac.currentTime + 0.18
    while (this.nextTime < horizon) {
      this.scheduleBeat(ac, this.beat, this.nextTime)
      this.nextTime += this.beatDur
      this.beat += 1
    }
  }

  scheduleBeat(ac, beat, time) {
    const track = this.track
    const beatInBar = beat % 4
    const chord = track.chords[Math.floor(beat / 4) % track.chords.length]

    if (beatInBar === 0) {
      const padDur = this.beatDur * 4
      chord.forEach((semi, i) => {
        this.tone(ac, midiToFreq(track.root + semi), time, padDur, track.wave, i === 0 ? 0.13 : 0.06, track.cutoff, track.detune)
      })
      if (track.bass) {
        this.tone(ac, midiToFreq(track.root - 12), time, this.beatDur * 2, 'sine', 0.2, 900)
      }
    }

    if (track.arp) {
      const semi = chord[beat % chord.length] + 12
      this.tone(ac, midiToFreq(track.root + semi), time, this.beatDur * 0.9, 'triangle', 0.07, track.cutoff)
    }

    if (track.kick && (beatInBar === 0 || beatInBar === 2)) this.kick(ac, time)
    if (track.hat && beatInBar % 2 === 1) this.hat(ac, time)
  }

  tone(ac, freq, time, dur, wave, peak, cutoff, detune = 0) {
    const osc = ac.createOscillator()
    osc.type = wave
    osc.frequency.value = freq
    if (detune) osc.detune.value = detune

    const filter = ac.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = cutoff

    const gain = ac.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(peak, time + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    osc.start(time)
    osc.stop(time + dur + 0.05)
  }

  kick(ac, time) {
    const osc = ac.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, time)
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12)

    const gain = ac.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.45, time + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2)

    osc.connect(gain)
    gain.connect(this.master)
    osc.start(time)
    osc.stop(time + 0.22)
  }

  hat(ac, time) {
    const src = ac.createBufferSource()
    src.buffer = this.noiseBuffer(ac)
    const hp = ac.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7000
    const gain = ac.createGain()
    gain.gain.setValueAtTime(0.1, time)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)
    src.connect(hp)
    hp.connect(gain)
    gain.connect(this.master)
    src.start(time)
    src.stop(time + 0.06)
  }

  noiseBuffer(ac) {
    if (this.noise) return this.noise
    const length = Math.floor(ac.sampleRate * 0.5)
    const buffer = ac.createBuffer(1, length, ac.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
    this.noise = buffer
    return buffer
  }

  stop() {
    if (this.timer) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    const master = this.master
    this.master = null
    this.track = null
    if (master && sharedContext) {
      const now = sharedContext.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0.0001, now + 0.2)
      window.setTimeout(() => {
        try {
          master.disconnect()
        } catch {
          /* already torn down */
        }
      }, 300)
    }
  }
}

/**
 * Starts a synthesised bed for `key` while `playing` is true and stops it
 * otherwise. Returns the player so callers can adjust volume or inspect state.
 */
export function useStoryMusic(key, playing) {
  const playerRef = useRef(null)
  if (!playerRef.current) playerRef.current = new StoryMusicPlayer()

  useEffect(() => {
    const player = playerRef.current
    if (playing && hasMusic(key)) player.start(key)
    else player.stop()
    return undefined
  }, [key, playing])

  useEffect(() => () => playerRef.current?.stop(), [])

  return playerRef.current
}
