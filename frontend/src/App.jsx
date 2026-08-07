import { useEffect, useMemo, useState } from 'react'
import { ForceGraph2D } from 'react-force-graph'

// Use a relative API base by default so dev server proxy handles requests.
// Set `VITE_API_BASE_URL` to an absolute URL for other deployments if needed.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''
const HOP_COLORS = ['#22c55e', '#facc15', '#fb923c', '#f97316', '#ef4444', '#b91c1c']

async function fetchAPI(path) {
  const response = await fetch(`${API_BASE}${path}`)
  const payload = await response.json().catch(() => ({}))

  if (!response.ok || !payload.success) {
    throw new Error(payload.detail || payload.error || 'Request failed')
  }

  return payload.data
}

function buildGraph(selectedService, blastData) {
  const source = { id: selectedService, hop: 0 }
  const nodes = [source]
  const links = []

  blastData.forEach((group) => {
    group.services.forEach((service) => {
      nodes.push({ id: service.name, hop: group.hop_distance, criticality: service.criticality })
      links.push({ source: selectedService, target: service.name, hop: group.hop_distance })
    })
  })

  return { nodes, links }
}

function App() {
  const [services, setServices] = useState([])
  const [selectedService, setSelectedService] = useState('')
  const [blastRadius, setBlastRadius] = useState([])
  const [pageList, setPageList] = useState([])
  const [spof, setSpof] = useState([])
  const [loading, setLoading] = useState(false)
  const [spofLoading, setSpofLoading] = useState(false)
  const [error, setError] = useState('')
  const [view, setView] = useState('simulator')

  useEffect(() => {
    const loadServices = async () => {
      try {
        setError('')
        const serviceData = await fetchAPI('/api/services')
        setServices(serviceData)
        if (serviceData.length) {
          setSelectedService(serviceData[0].name)
        }
      } catch (err) {
        setError(err.message)
      }
    }

    loadServices()
  }, [])

  useEffect(() => {
    const loadSpof = async () => {
      try {
        setSpofLoading(true)
        const data = await fetchAPI('/api/spof')
        setSpof(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setSpofLoading(false)
      }
    }

    loadSpof()
  }, [])

  const simulateOutage = async () => {
    if (!selectedService) return
    try {
      setLoading(true)
      setError('')
      const [blast, page] = await Promise.all([
        fetchAPI(`/api/blast-radius?service=${encodeURIComponent(selectedService)}`),
        fetchAPI(`/api/page-list?service=${encodeURIComponent(selectedService)}`),
      ])
      setBlastRadius(blast)
      setPageList(page)
    } catch (err) {
      setError(err.message)
      setBlastRadius([])
      setPageList([])
    } finally {
      setLoading(false)
    }
  }

  const graphData = useMemo(() => buildGraph(selectedService, blastRadius), [selectedService, blastRadius])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 backdrop-blur">
        <h1 className="text-2xl font-semibold">BlastRadius</h1>
        <p className="text-sm text-slate-400">Service Dependency & Incident Blast-Radius Mapper</p>
      </header>

      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <div className="mb-4 flex gap-2">
          <button
            type="button"
            onClick={() => setView('simulator')}
            className={`rounded px-3 py-2 text-sm ${view === 'simulator' ? 'bg-indigo-600' : 'bg-slate-800'}`}
          >
            Outage Simulator
          </button>
          <button
            type="button"
            onClick={() => setView('spof')}
            className={`rounded px-3 py-2 text-sm ${view === 'spof' ? 'bg-indigo-600' : 'bg-slate-800'}`}
          >
            SPOF Dashboard
          </button>
        </div>

        {error && <div className="mb-4 rounded border border-rose-500 bg-rose-900/30 p-3 text-sm">{error}</div>}

        {view === 'simulator' ? (
          <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="mb-3 flex flex-col gap-2 sm:flex-row">
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                >
                  {services.map((service) => (
                    <option key={service.name} value={service.name}>
                      {service.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={simulateOutage}
                  disabled={loading || !selectedService}
                  className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium disabled:opacity-50"
                >
                  {loading ? 'Simulating...' : 'Simulate Outage'}
                </button>
              </div>

              {!blastRadius.length && !loading ? (
                <div className="grid h-[420px] place-items-center text-sm text-slate-400">
                  Select a service and run simulation to view blast radius.
                </div>
              ) : (
                <div className="h-[420px] rounded border border-slate-800 bg-slate-950">
                  <ForceGraph2D
                    graphData={graphData}
                    nodeLabel={(node) => `${node.id} (hop ${node.hop || 0})`}
                    nodeColor={(node) => HOP_COLORS[Math.min(node.hop || 0, HOP_COLORS.length - 1)]}
                    linkColor={(link) => HOP_COLORS[Math.min(link.hop || 0, HOP_COLORS.length - 1)]}
                    linkDirectionalArrowLength={4}
                    linkDirectionalArrowRelPos={1}
                    nodeRelSize={6}
                    backgroundColor="#020617"
                  />
                </div>
              )}
            </div>

            <aside className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="mb-3 text-lg font-semibold">Who do I page?</h2>
              {!pageList.length ? (
                <p className="text-sm text-slate-400">No impacted teams yet.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {pageList.map((entry) => (
                    <li key={`${entry.service}-${entry.team}-${entry.person}`} className="rounded border border-slate-800 p-2">
                      <p className="font-medium text-slate-100">{entry.service}</p>
                      <p className="text-slate-300">Team: {entry.team || 'Unknown'} ({entry.slack_channel || 'n/a'})</p>
                      <p className="text-slate-400">On-call: {entry.person || 'n/a'} {entry.email ? `• ${entry.email}` : ''}</p>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </section>
        ) : (
          <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="mb-3 text-lg font-semibold">Single Points of Failure</h2>
            {spofLoading ? (
              <p className="text-sm text-slate-400">Loading SPOF analysis...</p>
            ) : !spof.length ? (
              <p className="text-sm text-slate-400">No data available.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-slate-300">
                    <tr>
                      <th className="px-2 py-2">Service</th>
                      <th className="px-2 py-2">Dependents</th>
                      <th className="px-2 py-2">No Alt Paths</th>
                      <th className="px-2 py-2">Fragility</th>
                      <th className="px-2 py-2">Risk</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spof.map((row) => (
                      <tr key={row.service} className="border-t border-slate-800">
                        <td className="px-2 py-2">{row.service}</td>
                        <td className="px-2 py-2">{row.dependent_count}</td>
                        <td className="px-2 py-2">{row.no_alternative_count}</td>
                        <td className="px-2 py-2">{row.fragility_score}</td>
                        <td className="px-2 py-2 uppercase">{row.risk_level}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
