let modelPromise = null

export const MODEL_LOAD_TIMEOUT_MS = 25000
export const DETECT_TIMEOUT_MS = 15000

function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs')
      await tf.ready()
      const { default: cocoSsd } = await import('@tensorflow-models/coco-ssd')
      return cocoSsd.load({ base: 'lite_mobilenet_v2' })
    })()
  }
  return modelPromise
}

function withTimeout(promise, ms, label) {
  if (!ms) return promise
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out waiting for ${label}`)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

/**
 * Kick off the model download in the background (once per page session) so the
 * user usually has it ready by the time they pick a photo. Never throws.
 */
export function warmModel() {
  return loadModel().catch((err) => {
    console.warn('Person-detection model failed to load, will retry on next scan:', err)
    modelPromise = null
  })
}

export function loadImageElement(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read image'))
    img.src = dataUrl
  })
}

export async function detectPersonInImage(dataUrl) {
  try {
    const model = await withTimeout(loadModel(), MODEL_LOAD_TIMEOUT_MS, 'AI model')
    const img = await loadImageElement(dataUrl)
    const predictions = await withTimeout(model.detect(img, 3), DETECT_TIMEOUT_MS, 'AI scan')
    const persons = predictions.filter((p) => p.class === 'person' && p.score >= 0.45)
    const best = persons.sort((a, b) => b.score - a.score)[0]
    return {
      ok: Boolean(best),
      count: persons.length,
      score: best ? Math.round(best.score * 100) : 0,
      modelAvailable: true,
    }
  } catch (err) {
    console.warn('Person detection unavailable, allowing upload:', err)
    return { ok: true, count: 0, score: 0, modelAvailable: false }
  }
}