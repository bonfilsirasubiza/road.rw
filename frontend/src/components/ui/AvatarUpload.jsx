import { useState, useRef, useEffect } from 'react'

const MAX_WIDTH = 1024
const MAX_HEIGHT = 1024

function applyFilter(ctx, filterName, intensity = 1) {
  const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
  const data = imageData.data

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const a = data[i + 3]

    switch (filterName) {
      case 'none':
        // no op
        break
      case 'sepia':
        data[i] = r * 0.393 + g * 0.769 + b * 0.189
        data[i + 1] = r * 0.349 + g * 0.686 + b * 0.168
        data[i + 2] = r * 0.272 + g * 0.534 + b * 0.131
        data[i + 3] = a
        break
      case 'bw': {
        const gray = 0.299 * r + 0.587 * g + 0.114 * b
        data[i] = gray
        data[i + 1] = gray
        data[i + 2] = gray
        data[i + 3] = a
        break
      }
      case 'brightness':
        data[i] = Math.min(255, r + intensity * 50)
        data[i + 1] = Math.min(255, g + intensity * 50)
        data[i + 2] = Math.min(255, b + intensity * 50)
        data[i + 3] = a
        break
      case 'contrast':
        data[i] = Math.min(255, Math.max(0, (r - 128) * intensity + 128))
        data[i + 1] = Math.min(255, Math.max(0, (g - 128) * intensity + 128))
        data[i + 2] = Math.min(255, Math.max(0, (b - 128) * intensity + 128))
        data[i + 3] = a
        break
    }
  }
  ctx.putImageData(imageData, 0, 0)
}

export default function AvatarUpload({ onImageSelected, onCrop, initialSrc }) {
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 200, height: 200 })
  const [filter, setFilter] = useState('none')
  const [filteredSrc, setFilteredSrc] = useState(initialSrc || '')
  const canvasRef = useRef(null)
  const imageRef = useRef(null)

  useEffect(() => {
    if (!initialSrc || !canvasRef.current) return

    const img = imageRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    img.onload = () => {
      // Resize to max while keeping aspect ratio
      let width = img.width
      let height = img.height

      if (width > height) {
        width = Math.min(width, MAX_WIDTH)
        height = (height / width) * MAX_WIDTH
      } else {
        height = Math.min(height, MAX_HEIGHT)
        width = (width / height) * MAX_HEIGHT
      }

      canvas.width = width
      canvas.height = height

      ctx.drawImage(img, 0, 0, width, height)
      applyFilter(ctx, filter)
      setFilteredSrc(canvas.toDataURL('image/jpeg', 0.8))
    }

    return () => {
      img.onload = null
    }
  }, [initialSrc, filter])

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        setCrop({ x: 0, y: 0, width: 200, height: 200 })
        setFilter('none')
        setFilteredSrc(e.target.result)
        if (onImageSelected) onImageSelected(e.target.result)
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  }

  const applyCrop = () => {
    if (!canvasRef.current || !filteredSrc) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const image = new Image()

    image.onload = () => {
      canvas.width = crop.width
      canvas.height = crop.height
      ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height)
      applyFilter(ctx, filter)
      const result = canvas.toDataURL('image/jpeg', 0.8)
      if (onCrop) onCrop(result)
    }

    image.src = filteredSrc
  }

  return (
    <div>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <img
        ref={imageRef}
        src={filteredSrc}
        alt="avatar-preview"
        style={{ maxWidth: '100%', borderRadius: '8px' }}
      />
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
        defaultValue=""
      />
      <button
        type="button"
        onClick={() => canvasRef.current?.click?.() || document.querySelector('input[type="file"]').click()}
        className="mb-2 rounded-xl bg-portal-accent px-4 py-2 text-sm font-semibold text-white hover:bg-[#B71C2C] transition"
      >
        Upload Photo
      </button>
      {filteredSrc && (
        <div className="mt-3 space-y-3">
          <button
            type="button"
            onClick={() => setFilter(f => {
              const filters = ['none', 'sepia', 'bw', 'brightness', 'contrast']
              return filters[(filters.indexOf(f) + 1) % filters.length]
            })}
            className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition"
          >
            <span className="h-3.5 w-3.5" />
            Filter: {filter}
          </button>
          <button
            type="button"
            onClick={() => applyCrop()}
            className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition bg-portal-accent text-white"
          >
            <span className="h-3.5 w-3.5" /> Crop & Save
          </button>
        </div>
      )}
    </div>
  )
}