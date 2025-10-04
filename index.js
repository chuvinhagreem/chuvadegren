import { useEffect, useRef, useState } from 'react'

const formatDate = (d) => d.toISOString().slice(0, 10)
const addDays = (d, days) => { const nd = new Date(d); nd.setDate(nd.getDate() + days); return nd; }

export default function Home() {
  const [provider, setProvider] = useState('api-football')
  const [pollInterval, setPollInterval] = useState(60)
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [autoStart, setAutoStart] = useState(false)
  const intervalRef = useRef(null)

  const today = formatDate(new Date())
  const tomorrow = formatDate(addDays(new Date(), 1))

  useEffect(() => {
    if (autoStart) startLive()
    return stopLive
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, pollInterval, autoStart])

  function stopLive() {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setAutoStart(false)
  }

  function startLive() {
    stopLive()
    fetchAll()
    intervalRef.current = setInterval(fetchAll, Math.max(10, pollInterval) * 1000)
    setAutoStart(true)
  }

  async function fetchAll() {
    setLoading(true)
    setError(null)
    try {
      const dates = [today, tomorrow]
      let fixtures = []
      for (const d of dates) {
        const res = await fetch(`/api/fixtures?provider=${encodeURIComponent(provider)}&date=${encodeURIComponent(d)}`)
        if (!res.ok) throw new Error('fixtures fetch failed')
        const json = await res.json()
        fixtures = fixtures.concat(json || [])
      }

      // fetch stats for each fixture (in parallel)
      const withStats = await Promise.all(fixtures.map(async (f) => {
        let stats = {}
        try {
          const r = await fetch(`/api/stats?provider=${encodeURIComponent(provider)}&fixtureId=${encodeURIComponent(f.id)}`)
          if (r.ok) stats = await r.json()
        } catch (e) {}
        const heuristic = computeHeuristic(stats)
        return { ...f, stats, heuristic }
      }))

      withStats.sort((a,b)=> (b.heuristic.score - a.heuristic.score))
      setMatches(withStats)
    } catch (e) {
      console.error(e)
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  function computeHeuristic(stats) {
    const liveCorners = Number(stats.liveCorners || 0)
    const estimatedCorners = Number(stats.estimatedCorners || 0)
    const liveCards = Number(stats.liveCards || 0)
    const estimatedCards = Number(stats.estimatedCards || 0)

    const score = (liveCorners * 2) + estimatedCorners + (liveCards * 1.5) + estimatedCards
    return {
      score,
      highCorners: (liveCorners >= 8) || (estimatedCorners >= 10),
      highCards: (liveCards >= 3) || (estimatedCards >= 4),
      liveCorners,
      estimatedCorners,
      liveCards,
      estimatedCards
    }
  }

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between py-4">
          <h1 className="text-2xl font-bold">chuvadegren — Live corners & cards</h1>
          <div className="text-sm text-slate-600">Private live analyzer</div>
        </header>

        <section className="bg-white p-4 rounded-md shadow mb-4">
          <h2 className="font-semibold">Settings</h2>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs">Provider</label>
              <select className="w-full border p-2 rounded" value={provider} onChange={e=>setProvider(e.target.value)}>
                <option value="api-football">API-Football (detailed stats)</option>
                <option value="football-data">football-data.org (fixtures)</option>
                <option value="thesportsdb">TheSportsDB (free)</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs">Poll interval (seconds)</label>
              <input type="number" min={10} className="w-40 border p-2 rounded" value={pollInterval} onChange={e=>setPollInterval(Number(e.target.value))} />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <button className="px-3 py-1 bg-blue-600 text-white rounded" onClick={()=>{ autoStart ? stopLive() : startLive() }}>{autoStart ? 'Stop live' : 'Start live'}</button>
            <button className="px-3 py-1 bg-gray-200 rounded" onClick={fetchAll}>Refresh now</button>
            <div className="text-xs text-slate-600">Note: API keys are stored on the serverless functions (set via environment variables).</div>
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Matches (today & tomorrow)</h2>
            <div className="text-sm text-slate-500">Status: {loading ? 'loading...' : 'idle'} {error && <span className="text-red-600">{error}</span>}</div>
          </div>

          <div className="grid gap-3">
            {matches.length === 0 && (
              <div className="p-4 bg-white rounded shadow text-center text-slate-500">No matches loaded yet. Click "Start live" or "Refresh now".</div>
            )}

            {matches.map(m => (
              <div key={m.id} className="p-3 bg-white rounded shadow flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-500">{new Date(m.date).toLocaleString()}</div>
                  <div className="text-lg font-medium">{m.home} <span className="text-slate-400">vs</span> {m.away}</div>
                  <div className="text-sm text-slate-500">{m.league} — {m.status}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm">Corners est: <strong>{m.heuristic.estimatedCorners}</strong> — live: <strong>{m.heuristic.liveCorners}</strong></div>
                  <div className="text-sm">Cards est: <strong>{m.heuristic.estimatedCards}</strong> — live: <strong>{m.heuristic.liveCards}</strong></div>
                  <div className="mt-2 flex gap-2 justify-end">
                    {m.heuristic.highCorners && <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded">High corners</span>}
                    {m.heuristic.highCards && <span className="px-2 py-1 bg-rose-100 text-rose-800 rounded">High cards</span>}
                    <button className="px-2 py-1 border rounded text-xs" onClick={async ()=>{ alert(JSON.stringify(m.stats || {}, null, 2))}}>View raw stats</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-6 text-xs text-slate-500">
          Built for private use. To go production: use a paid low-latency provider and keep keys secret in server env.
        </footer>
      </div>
    </div>
  )
}
