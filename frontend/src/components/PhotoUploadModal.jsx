import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Image as ImageIcon,
  RefreshCw,
  Save,
} from 'lucide-react'
import Modal from './Modal'

/**
 * PhotoUploadModal — profile photo upload with circle crop, filters, and live
 * preview (spec §1.4).
 */
const FILTERS = [
  { key: 'original', label: 'Original', filter: 'none' },
  { key: 'warm', label: 'Warm', filter: 'sepia(0.15) saturate(1.15)' },
  { key: 'cool', label: 'Cool', filter: 'saturate(0.9) contrast(1.05)' },
  { key: 'vivid', label: 'Vivid', filter: 'saturate(1.35) contrast(1.1)' },
  { key: 'bw', label: 'B&W', filter: 'grayscale(1) contrast(1.05)' },
  { key: 'soft', label: 'Soft', filter: 'contrast(0.92) saturate(0.95)' },
  { key: 'sunset', label: 'Sunset', filter: 'sepia(0.35) saturate(1.25) contrast(1.05)' },
]

const ADJUSTMENTS = [
  { key: 'brightness', label: 'Brightness', min: 50, max: 150, value: 100, unit: '%' },
  { key: 'contrast', label: 'Contrast', min: 50, max: 150, value: 100, unit: '%' },
  { key: 'saturation', label: 'Saturation', min: 0, max: 200, value: 100, unit: '%' },
]

export default function PhotoUploadModal({
  open,
  onClose,
  onSave,
}) {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedFilter, setSelectedFilter] = useState('original')
  const [adjustments, setAdjustments] = useState(
    Object.fromEntries(ADJUSTMENTS.map((a) => [a.key, a.value])),
  )
  const [processedBlob, setProcessedBlob] = useState(null)
  const [processing, setProcessing] = useState(false)

  const imgRef = useRef(null)
  const canvasRef = useRef(null)

  const renderProcessed = useCallback(() => {
    const img = imgRef.current
    const canvas = canvasRef.current
    if (!img || !canvas) return
    const ctx = canvas.getContext('2d')
    const size = Math.min(canvas.width, canvas.height)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.beginPath()
    ctx.arc(canvas.width / 2, canvas.height / 2, size / 2, 0, Math.PI * 2)
    ctx.closePath()
    ctx.clip()
    const filter =
      FILTERS.find((f) => f.key === selectedFilter)?.filter ??
      `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`
    ctx.filter = filter
    const drawSize = Math.max(canvas.width, canvas.height)
    ctx.drawImage(img, (canvas.width - drawSize) / 2, (canvas.height - drawSize) / 2, drawSize, drawSize)
    ctx.restore()
    canvas.toBlob(
      (blob) => {
        if (blob) setProcessedBlob(blob)
      },
      'image/jpeg',
      0.92,
    )
  }, [selectedFilter, adjustments])

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
      renderProcessed()
    }
    img.src = url
    return () => URL.revokeObjectURL(url)
  }, [file, renderProcessed])

  useEffect(() => {
    renderProcessed()
  }, [renderProcessed, selectedFilter, adjustments])

  const handleFilePick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      alert('Please choose an image file.')
      return
    }
    setFile(f)
  }

  const handleSave = async () => {
    if (!processedBlob) return
    setProcessing(true)
    try {
      const fileToSave = new File([processedBlob], 'profile-photo.jpg', { type: 'image/jpeg' })
      await onSave?.(fileToSave)
    } finally {
      setProcessing(false)
      onClose?.()
    }
  }

  const setAdjustment = (key, value) => {
    setAdjustments((prev) => ({ ...prev, [key]: value }))
  }

  if (!open) return null

  const rightColumn = previewUrl ? (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-white p-4">
        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">Profile card</p>
        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
          <span className="shrink-0 h-12 w-12 rounded-full overflow-hidden border border-white ring-2 ring-white">
            <img src={previewUrl} className="h-full w-full object-cover" alt="" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">You</p>
            <p className="text-[11px] text-slate-500 truncate">Good morning — someone may be waiting to say hello.</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-white p-4">
        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">People you may click with</p>
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
          <span className="shrink-0 h-10 w-10 rounded-full overflow-hidden border border-white ring-2 ring-white">
            <img src={previewUrl} className="h-full w-full object-cover" alt="" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">Potential match</p>
            <p className="text-[11px] text-slate-500 truncate">Kigali, Rwanda · Travel, Music</p>
          </div>
          <span className="ml-auto text-[11px] font-semibold text-brand-600">Say hello</span>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-white p-4">
        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">Topbar avatar</p>
        <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
          <span className="shrink-0 h-8 w-8 rounded-full overflow-hidden border border-white ring-1 ring-white">
            <img src={previewUrl} className="h-full w-full object-cover" alt="" />
          </span>
          <span className="text-[11px] text-slate-600">Topbar · anywhere in the portal</span>
        </div>
      </div>
    </div>
  ) : null

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Profile photo"
      description="Choose a photo, crop it to a circle, apply a filter, and preview how it looks before saving."
      hideClose={processing}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-dashed bg-white px-6 py-8 text-sm font-medium text-slate-500 transition hover:border-brand-600 hover:text-brand-600">
              <ImageIcon className="h-5 w-5" />
              <span>Choose a photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFilePick}
              />
            </label>
            {previewUrl && (
              <div className="relative h-32 w-32 shrink-0 rounded-full overflow-hidden border border-line bg-slate-100">
                <img src={previewUrl} className="h-full w-full object-cover" alt="Crop preview" />
              </div>
            )}
          </div>

          {previewUrl && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Filters</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FILTERS.map((f) => {
                  const active = selectedFilter === f.key
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setSelectedFilter(f.key)}
                      aria-pressed={active}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                        active
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white border-line text-slate-600 hover:border-brand-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  )
                })}
              </div>

              <div className="space-y-2">
                {ADJUSTMENTS.map((adj) => {
                  const val = adjustments[adj.key]
                  return (
                    <div key={adj.key} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">{adj.label}</span>
                        <span className="text-slate-500">{val}{adj.unit}</span>
                      </div>
                      <input
                        type="range"
                        min={adj.min}
                        max={adj.max}
                        value={val}
                        onChange={(e) => setAdjustment(adj.key, Number(e.target.value))}
                        className="w-full accent-brand-600"
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {rightColumn}
      </div>

      <footer className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            setFile(null)
            setPreviewUrl(null)
            setSelectedFilter('original')
            setAdjustments(
              Object.fromEntries(ADJUSTMENTS.map((a) => [a.key, a.value])),
            )
            setProcessedBlob(null)
            if (imgRef.current) imgRef.current = null
            if (canvasRef.current) {
              const ctx = canvasRef.current.getContext('2d')
              ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
            }
          }}
          className="text-[11px] font-semibold text-slate-500 hover:text-brand-600 underline hover:decoration-brand-600"
        >
          <RefreshCw className="h-3 w-3 mr-1" /> Reset
        </button>
        {processedBlob && (
          <button
            type="button"
            onClick={handleSave}
            disabled={processing}
            className="btn-primary flex items-center gap-2"
          >
            {processing && <Save className="h-4 w-4 animate-spin" />} {processing ? 'Saving…' : 'Save photo'}
          </button>
        )}
      </footer>
    </Modal>
  )
}
