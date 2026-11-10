/**
 * Ensures only one voice note plays at a time across the whole thread.
 *
 * Each VoicePlayer registers its <audio> element before playing; registering
 * pauses whatever was playing. A module-level reference is enough — there is
 * only ever one active playback in the app.
 */
let currentAudio = null

export function setActiveAudio(audio) {
  if (currentAudio && currentAudio !== audio) {
    try {
      currentAudio.pause()
    } catch {
      /* the element may already be detached */
    }
  }
  currentAudio = audio
}

export function clearActiveAudio(audio) {
  if (currentAudio === audio) currentAudio = null
}
