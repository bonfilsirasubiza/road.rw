import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/client'

export default function CityHubDetail() {
  const { slug } = useParams()
  const [data, setData] = useState({ experiences: [], businesses: [], events: [] })
  const [tab, setTab] = useState('experiences')

  useEffect(() => {
    api.get(`/city-hubs/${slug}`).then(r => setData(r.data)).catch(() => {})
  }, [slug])

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold capitalize">{slug.replace(/-/g, ' ')}</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">City Hub</p>
      </div>

      <div className="flex gap-2 border-b border-neutral-200 dark:border-neutral-800">
        {['experiences', 'businesses', 'events'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm capitalize ${tab === t ? 'border-b-2 border-neutral-900 dark:border-white' : 'text-neutral-500'}`}>{t}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(data[tab] || []).length === 0 && <div className="col-span-full text-center py-10 text-neutral-500">No {tab} yet</div>}
      </div>
    </div>
  )
}
