import { useEffect, useMemo, useState } from 'react'
import Nav from './Nav'

type Phase = 'setup' | 'study' | 'recall' | 'review'

type Overlay = 'none' | 'grid' | 'scan' | 'clock'

function useCountdown(seconds: number, running: boolean) {
  const [remaining, setRemaining] = useState(seconds)
  useEffect(() => {
    if (!running) return
    setRemaining(seconds)
    const t0 = Date.now()
    const id = setInterval(() => {
      const dt = Math.floor((Date.now() - t0) / 1000)
      setRemaining(Math.max(0, seconds - dt))
    }, 200)
    return () => clearInterval(id)
  }, [seconds, running])
  return remaining
}

function GridOverlay() {
  return (
    <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox="0 0 100 100" preserveAspectRatio="none">
      {[33.33, 66.66].map((x) => (
        <line key={x} x1={x} y1={0} x2={x} y2={100} stroke="rgba(255,255,255,0.6)" strokeWidth={0.5} />
      ))}
      {[33.33, 66.66].map((y) => (
        <line key={y} x1={0} y1={y} x2={100} y2={y} stroke="rgba(255,255,255,0.6)" strokeWidth={0.5} />
      ))}
    </svg>
  )
}

function ScanOverlay() {
  return (
    <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox="0 0 100 100" preserveAspectRatio="none">
      {[10, 30, 50, 70, 90].map((y) => (
        <line key={y} x1={0} y1={y} x2={100} y2={y} stroke="rgba(255,255,255,0.5)" strokeWidth={0.5} />
      ))}
    </svg>
  )
}

function ClockOverlay() {
  return (
    <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} viewBox="0 0 100 100" preserveAspectRatio="none">
      <circle cx={50} cy={50} r={45} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={0.7} />
      {[0, 90, 180, 270].map((deg) => {
        const rad = (deg * Math.PI) / 180
        const x = 50 + 45 * Math.cos(rad)
        const y = 50 + 45 * Math.sin(rad)
        return <line key={deg} x1={50} y1={50} x2={x} y2={y} stroke="rgba(255,255,255,0.5)" strokeWidth={0.7} />
      })}
    </svg>
  )
}

// Recall question types
type QuestionKind = 'text' | 'number' | 'choice'
type Question = { id: string; prompt: string; kind: QuestionKind; options?: string[] }

const BASE_QUESTIONS: Question[] = [
  { id: 'count-items', prompt: 'Roughly how many distinct items are present?', kind: 'number' },
  { id: 'dominant-colors', prompt: 'What are the dominant colors?', kind: 'text' },
  { id: 'main-subject-location', prompt: 'Where is the main subject located?', kind: 'choice', options: [
    'Top Left', 'Top Center', 'Top Right', 'Middle Left', 'Center', 'Middle Right', 'Bottom Left', 'Bottom Center', 'Bottom Right',
  ] },
  { id: 'background-tone', prompt: 'How would you describe the background tone?', kind: 'choice', options: [
    'Light', 'Dark', 'Colorful', 'Monochrome'
  ] },
  { id: 'materials-textures', prompt: 'List any notable materials or textures you recall.', kind: 'text' },
  { id: 'people-animals', prompt: 'How many people or animals do you see?', kind: 'number' },
  { id: 'text-present', prompt: 'Is any text or signage present? If so, what?', kind: 'text' },
]

export default function Session() {
  const params = new URLSearchParams(location.search)
  const urls = useMemo(() => (params.get('ids')?.split(',') || []).filter(Boolean), [])
  const [phase, setPhase] = useState<Phase>('setup')
  const [overlay, setOverlay] = useState<Overlay>('grid')
  const [studySeconds, setStudySeconds] = useState(30)
  const [recallSeconds, setRecallSeconds] = useState(300)
  const remainingStudy = useCountdown(studySeconds, phase === 'study')
  const remainingRecall = useCountdown(recallSeconds, phase === 'recall')
  const [index, setIndex] = useState(0)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})

  function pickRandomQuestions(base: Question[], count: number): Question[] {
    const pool = [...base]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = pool[i]
      pool[i] = pool[j]
      pool[j] = tmp
    }
    return pool.slice(0, Math.min(count, pool.length))
  }

  useEffect(() => {
    if (phase === 'study' && remainingStudy === 0) setPhase('recall')
  }, [phase, remainingStudy])
  useEffect(() => {
    if (phase === 'recall' && remainingRecall === 0) finishRecall()
  }, [phase, remainingRecall])

  useEffect(() => {
    if (phase === 'recall') {
      setQuestions(pickRandomQuestions(BASE_QUESTIONS, 4))
      setAnswers({})
    }
  }, [phase])

  function finishRecall() {
    setPhase('review')
  }

  const current = urls[index]

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
      <Nav />
      <h2>Session</h2>
      {phase === 'setup' && (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <label>
            Study seconds:
            <input type="number" value={studySeconds} onChange={(e) => setStudySeconds(parseInt(e.target.value) || 0)} style={{ marginLeft: 6 }} />
          </label>
          <label>
            Recall seconds:
            <input type="number" value={recallSeconds} onChange={(e) => setRecallSeconds(parseInt(e.target.value) || 0)} style={{ marginLeft: 6 }} />
          </label>
          <label>
            Overlay:
            <select value={overlay} onChange={(e) => setOverlay(e.target.value as Overlay)} style={{ marginLeft: 6 }}>
              <option value="none">None</option>
              <option value="grid">Grid 3×3</option>
              <option value="scan">Scan lines</option>
              <option value="clock">Clock-face</option>
            </select>
          </label>
          <button onClick={() => setPhase('study')} disabled={urls.length === 0}>Start</button>
        </div>
      )}

      {phase !== 'setup' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start', marginTop: 12 }}>
          <div>
            <div style={{ position: 'relative', border: '1px solid #ddd', height: 420, overflow: 'hidden' }}>
              {phase !== 'recall' && current && (
                <img src={current} style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }} />
              )}
              {phase === 'study' && overlay === 'grid' && <GridOverlay />}
              {phase === 'study' && overlay === 'scan' && <ScanOverlay />}
              {phase === 'study' && overlay === 'clock' && <ClockOverlay />}
              {phase === 'study' && (
                <div style={{ position: 'absolute', right: 8, top: 8, background: 'rgba(0,0,0,0.6)', color: 'white', padding: '2px 6px', borderRadius: 4 }}>
                  {remainingStudy}s
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
              <button onClick={() => setPhase(phase === 'study' ? 'recall' : 'study')}>
                {phase === 'study' ? 'Go to Recall' : 'Back to Study'}
              </button>
              <button disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>Prev</button>
              <button disabled={index >= urls.length - 1} onClick={() => setIndex((i) => Math.min(urls.length - 1, i + 1))}>Next</button>
            </div>
          </div>
          <div>
            {phase === 'recall' && (
              <div style={{ marginTop: 8 }}>
                <div>Recall time: {remainingRecall}s</div>
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {questions.map((q) => (
                    <div key={q.id} style={{ border: '1px solid #ddd', padding: 8, borderRadius: 4 }}>
                      <div style={{ marginBottom: 6, fontWeight: 500 }}>{q.prompt}</div>
                      {q.kind === 'text' && (
                        <textarea
                          value={answers[q.id] || ''}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          rows={3}
                          style={{ width: '100%' }}
                        />
                      )}
                      {q.kind === 'number' && (
                        <input
                          type="number"
                          value={answers[q.id] || ''}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          style={{ width: 160 }}
                        />
                      )}
                      {q.kind === 'choice' && (
                        <select
                          value={answers[q.id] || ''}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          style={{ width: '100%', maxWidth: 320 }}
                        >
                          <option value="">Select…</option>
                          {q.options?.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 8 }}>
                  <button onClick={finishRecall}>Finish Recall</button>
                </div>
              </div>
            )}
            {phase === 'review' && (
              <div style={{ marginTop: 8 }}>
                <div style={{ marginBottom: 8, fontWeight: 600 }}>Review references</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8, maxHeight: 420, overflow: 'auto' }}>
                  {urls.map((u, idx) => (
                    <div key={u + idx} style={{ border: '1px solid #ddd', padding: 4, background: '#000' }}>
                      <img src={u} style={{ width: '100%', height: 120, objectFit: 'contain', background: '#000' }} />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button onClick={() => setPhase('recall')}>Back to Recall</button>
                  {index < urls.length - 1 ? (
                    <button onClick={() => { setIndex((i) => Math.min(urls.length - 1, i + 1)); setPhase('study') }}>Next Image</button>
                  ) : (
                    <button onClick={() => setPhase('setup')}>Finish Session</button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}


