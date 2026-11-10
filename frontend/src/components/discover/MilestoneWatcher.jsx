import { useEffect, useRef } from 'react'
import { discoverCopy } from '../../content/discoverCopy'
import { useToast } from '../../context/ToastContext'
import { consumeLevelUp, markMilestone, pendingMilestones } from '../../utils/milestones'
import { track, TRACK_EVENTS } from '../../utils/track'

/**
 * Celebrates each Discover milestone once per browser. Given the signals the
 * page already has (photo count, whether a hello was sent, own-story count,
 * profile completion and the current rewards level) it toasts any milestone not
 * yet shown and records it. Level ups are detected against the last level seen.
 *
 * There is no confetti/motion here — a toast is the whole celebration — so
 * `prefers-reduced-motion` is respected by construction.
 */
export default function MilestoneWatcher({
  profileCompletion = 0,
  photoCount = 0,
  storyCount = 0,
  helloSent = false,
  level = 0,
}) {
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  const signalKey = `${profileCompletion}|${photoCount}|${storyCount}|${helloSent}|${level}`

  useEffect(() => {
    const levelUp = consumeLevelUp(level)
    const signals = { profileCompletion, photoCount, storyCount, helloSent, levelUp }
    for (const key of pendingMilestones(signals)) {
      toastRef.current.success(discoverCopy.milestones[key])
      markMilestone(key)
      track(TRACK_EVENTS.milestone, { key })
    }
    // Re-run only when the underlying signals change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signalKey])

  return null
}
