import { useEffect, useMemo, useState } from 'react'
import AppShell from './components/layout/AppShell.jsx'
import KpiCard from './components/common/KpiCard.jsx'
import ControlPanel from './components/simulator/ControlPanel.jsx'
import GraphPanel from './components/simulator/GraphPanel.jsx'
import ImpactPanel from './components/simulator/ImpactPanel.jsx'
import StatusBanner from './components/simulator/StatusBanner.jsx'
import SpofTable from './components/spof/SpofTable.jsx'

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
  if (!selectedService) {
    return { nodes: [], links: [] }
  }

  const source = { id: selectedService, hop: 0, isRoot: true }
  const nodes = [source]
  const links = []

  blastData.forEach((group) => {
    group.services.forEach((service) => {
      nodes.push({
        id: service.name,
        hop: group.hop_distance,
        criticality: service.criticality,
        ownerTeam: service.on_call_team,
      })
      links.push({ source: selectedService, target: service.name, hop: group.hop_distance })
    })
  })

  return { nodes, links }
}

function getServiceMetaMap(services) {
  return Object.fromEntries(services.map((service) => [service.name, service]))
}

function uniqueCount(values) {
  return new Set(values.filter(Boolean)).size
}

function App() {
  const [services, setServices] = useState([])
  const [selectedService, setSelectedService] = useState('')
  const [blastRadius, setBlastRadius] = useState([])
  const [pageList, setPageList] = useState([])
  const [spof, setSpof] = useState([])
  const [activeView, setActiveView] = useState('simulator')
  const [simulationStatus, setSimulationStatus] = useState('idle')
  const [simulationError, setSimulationError] = useState('')
  const [simulationElapsedMs, setSimulationElapsedMs] = useState(null)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [spofLoading, setSpofLoading] = useState(true)
  const [spofError, setSpofError] = useState('')
  const [spofQuery, setSpofQuery] = useState('')
  const [spofSort, setSpofSort] = useState('risk-desc')
  const [spofRiskFilter, setSpofRiskFilter] = useState('all')

  const refreshServices = async () => {
    try {
      setCatalogLoading(true)
      setCatalogError('')
      const serviceData = await fetchAPI('/api/services')
      setServices(serviceData)

      if (serviceData.length) {
        setSelectedService((currentValue) => currentValue || serviceData[0].name)
      }
    } catch (error) {
      setCatalogError(error.message)
    } finally {
      setCatalogLoading(false)
    }
  }

  const refreshSpof = async () => {
    try {
      setSpofLoading(true)
      setSpofError('')
      const data = await fetchAPI('/api/spof')
      setSpof(data)
    } catch (error) {
      setSpofError(error.message)
    } finally {
      setSpofLoading(false)
    }
  }

  useEffect(() => {
    void refreshServices()
  }, [])

  useEffect(() => {
    void refreshSpof()
  }, [])

  const serviceMetaMap = useMemo(() => getServiceMetaMap(services), [services])

  const graphData = useMemo(() => buildGraph(selectedService, blastRadius), [selectedService, blastRadius])

  const totalImpacted = useMemo(() => {
    return blastRadius.reduce((count, group) => count + group.services.length, 0)
  }, [blastRadius])

  const maxHopDistance = useMemo(() => {
    if (!blastRadius.length) {
      return 0
    }

    return Math.max(...blastRadius.map((group) => group.hop_distance))
  }, [blastRadius])

  const teamsToNotify = useMemo(() => uniqueCount(pageList.map((entry) => entry.team)), [pageList])

  const filteredSpof = useMemo(() => {
    const query = spofQuery.trim().toLowerCase()

    const filteredRows = spof.filter((row) => {
      const serviceMeta = serviceMetaMap[row.service]
      const matchesQuery =
        !query ||
        row.service.toLowerCase().includes(query) ||
        serviceMeta?.on_call_team?.toLowerCase().includes(query) ||
        serviceMeta?.criticality?.toLowerCase().includes(query)

      const matchesRisk = spofRiskFilter === 'all' || row.risk_level === spofRiskFilter

      return matchesQuery && matchesRisk
    })

    const sorters = {
      'risk-desc': (left, right) => right.fragility_score - left.fragility_score || right.dependent_count - left.dependent_count,
      'fanin-desc': (left, right) => right.dependent_count - left.dependent_count || right.fragility_score - left.fragility_score,
      'service-asc': (left, right) => left.service.localeCompare(right.service),
    }

    return [...filteredRows].sort(sorters[spofSort] ?? sorters['risk-desc'])
  }, [spof, spofQuery, spofRiskFilter, spofSort, serviceMetaMap])

  const simulateOutage = async () => {
    if (!selectedService) {
      return
    }

    const startedAt = performance.now()

    try {
      setSimulationError('')
      setSimulationElapsedMs(null)
      setSimulationStatus('fetching-blast')

      const blast = await fetchAPI(`/api/blast-radius?service=${encodeURIComponent(selectedService)}`)
      setBlastRadius(blast)

      setSimulationStatus('resolving-contacts')
      const page = await fetchAPI(`/api/page-list?service=${encodeURIComponent(selectedService)}`)
      setPageList(page)

      setSimulationStatus('completed')
      setSimulationElapsedMs(Math.round(performance.now() - startedAt))
    } catch (error) {
      setSimulationStatus('error')
      setSimulationError(error.message)
      setBlastRadius([])
      setPageList([])
      setSimulationElapsedMs(null)
    }
  }

  const resetSimulation = () => {
    setBlastRadius([])
    setPageList([])
    setSimulationStatus('idle')
    setSimulationError('')
    setSimulationElapsedMs(null)
  }

  const inspectService = (serviceName) => {
    setSelectedService(serviceName)
    setActiveView('simulator')
    resetSimulation()
  }

  const retrySimulation = () => {
    void simulateOutage()
  }

  const rootService = selectedService || 'Select a service'

  return (
    <AppShell activeView={activeView} onViewChange={setActiveView}>
      {(catalogError || spofError) && (
        <div className="mb-6 grid gap-3 lg:grid-cols-2">
          {catalogError && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100">
              <p className="font-semibold">Unable to load services</p>
              <p className="mt-1 text-rose-100/80">{catalogError}</p>
              <button
                type="button"
                onClick={() => void refreshServices()}
                className="mt-3 inline-flex items-center rounded-2xl border border-rose-200/20 bg-rose-200/10 px-4 py-2 text-xs font-semibold text-rose-50 transition hover:bg-rose-200/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200/40"
              >
                Retry services
              </button>
            </div>
          )}
          {spofError && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
              <p className="font-semibold">Unable to load SPOF data</p>
              <p className="mt-1 text-amber-100/80">{spofError}</p>
              <button
                type="button"
                onClick={() => void refreshSpof()}
                className="mt-3 inline-flex items-center rounded-2xl border border-amber-200/20 bg-amber-200/10 px-4 py-2 text-xs font-semibold text-amber-50 transition hover:bg-amber-200/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/40"
              >
                Retry SPOF
              </button>
            </div>
          )}
        </div>
      )}

      {activeView === 'simulator' ? (
        <section className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Root service" value={rootService} hint={simulationStatus === 'completed' ? 'Simulation target' : 'Ready for simulation'} />
            <KpiCard label="Total impacted" value={totalImpacted.toString()} hint="Unique services in the blast radius" />
            <KpiCard label="Max hop distance" value={maxHopDistance.toString()} hint="Deepest dependency hop reached" />
            <KpiCard label="Teams to notify" value={teamsToNotify.toString()} hint="Unique on-call teams from the page list" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <ControlPanel
                services={services}
                selectedService={selectedService}
                onServiceChange={setSelectedService}
                onSimulate={simulateOutage}
                onReset={resetSimulation}
                loading={catalogLoading}
                busy={simulationStatus === 'fetching-blast' || simulationStatus === 'resolving-contacts'}
                disabled={!selectedService || catalogLoading || simulationStatus === 'fetching-blast' || simulationStatus === 'resolving-contacts'}
              />
              <StatusBanner
                status={simulationStatus}
                elapsedMs={simulationElapsedMs}
                error={simulationError}
                selectedService={selectedService}
                onRetry={retrySimulation}
              />
            </div>

            <GraphPanel
              graphData={graphData}
              selectedService={selectedService}
              status={simulationStatus}
              error={simulationError}
              onRetry={retrySimulation}
            />

            <ImpactPanel
              blastRadius={blastRadius}
              pageList={pageList}
              status={simulationStatus}
            />
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <div className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.45)] backdrop-blur">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl space-y-2">
                <p className="text-sm font-medium uppercase tracking-[0.28em] text-cyan-300/80">SPOF Dashboard</p>
                <h2 className="text-2xl font-semibold text-slate-50">Prioritize fragile services before they become incidents.</h2>
                <p className="text-sm text-slate-400">
                  Rank fan-in, fragility, and ownership to decide what needs engineering attention first.
                </p>
              </div>
            </div>

            <SpofTable
              rows={filteredSpof}
              loading={spofLoading}
              error={spofError}
              query={spofQuery}
              sort={spofSort}
              riskFilter={spofRiskFilter}
              serviceMetaMap={serviceMetaMap}
              onQueryChange={setSpofQuery}
              onSortChange={setSpofSort}
              onRiskFilterChange={setSpofRiskFilter}
              onInspect={inspectService}
              onRetry={refreshSpof}
            />
          </div>
        </section>
      )}
    </AppShell>
  )
}

export default App
