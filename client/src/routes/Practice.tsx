import { useEffect, useMemo, useState } from 'react'
import Nav from './Nav'
import classNames from 'classnames'

type ImageItem = {
  id: string
  url: string
  thumbnail: string
  title: string
  author: string | null
  width?: number
  height?: number
}

async function fetchJSON<T>(path: string): Promise<T> {
  const r = await fetch(path)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

export default function Practice() {
  const [query, setQuery] = useState('still life bowl fruit')
  const [images, setImages] = useState<ImageItem[]>([])
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [selected, setSelected] = useState<Record<string, ImageItem>>({})

  useEffect(() => {
    fetchJSON<{ suggestions: string[] }>(`/api/suggestions?mode=mixed`).then((d) => setSuggestions(d.suggestions)).catch(() => {})
  }, [])

  async function search() {
    setLoading(true)
    try {
      const data = await fetchJSON<{ images: ImageItem[] }>(`/api/images?q=${encodeURIComponent(query)}&pageSize=40`)
      setImages(data.images)
    } finally {
      setLoading(false)
    }
  }

  function toggle(img: ImageItem) {
    setSelected((prev) => {
      const next = { ...prev }
      if (next[img.id]) delete next[img.id]
      else next[img.id] = img
      return next
    })
  }

  const selectedList = useMemo(() => Object.values(selected), [selected])

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
      <Nav />
      <h2>Pick reference images</h2>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search images (e.g., office desk pens)"
          style={{ flex: 1, minWidth: 260, padding: 8 }}
        />
        <button onClick={search} disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        {suggestions.map((s) => (
          <button key={s} onClick={() => setQuery(s)} style={{ padding: '6px 10px' }}>{s}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10, marginTop: 16 }}>
        {images.map((img) => (
          <div key={img.id} className={classNames('img-tile', { selected: !!selected[img.id] })} style={{ position: 'relative', border: '1px solid #ddd' }}>
            <img src={img.thumbnail || img.url} alt={img.title} style={{ width: '100%', height: 140, objectFit: 'cover' }} onClick={() => toggle(img)} />
            <div style={{ padding: 6, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{img.title?.slice(0, 24) || 'Untitled'}</span>
                <input type="checkbox" checked={!!selected[img.id]} onChange={() => toggle(img)} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ position: 'sticky', bottom: 0, background: 'white', padding: 12, marginTop: 16, borderTop: '1px solid #eee' }}>
        <strong>{selectedList.length} selected</strong>
        <a href={`/session?ids=${encodeURIComponent(selectedList.map((i) => i.url).join(','))}`} style={{ marginLeft: 12 }}>
          Start session →
        </a>
      </div>
    </div>
  )
}


