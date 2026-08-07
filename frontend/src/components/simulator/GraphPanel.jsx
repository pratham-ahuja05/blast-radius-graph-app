import { useEffect, useMemo, useRef } from 'react'
import { ForceGraph2D } from 'react-force-graph'

const HOP_COLORS = ['#38bdf8', '#22d3ee', '#facc15', '#fb923c', '#f97316', '#ef4444', '#b91c1c']

function GraphPanel({ graphData, selectedService, status, error, onRetry }) {
  const graphRef = useRef(null)

  const hasGraph = graphData.nodes.length > 1

  useEffect(() => {
    if (status !== 'completed' || !hasGraph) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      graphRef.current?.zoomToFit?.(450, 48)
    }, 75)

    return () => window.clearTimeout(timeoutId)
  }, [hasGraph, status, graphData])

  const legendItems = useMemo(
    () => [
      { label: 'Root service', color: '#f8fafc' },
      { label: 'Hop 1', color: HOP_COLORS[0] },
      { label: 'Hop 2', color: HOP_COLORS[1] },
      { label: 'Hop 3+', color: HOP_COLORS[2] },
      { label: 'Critical', color: HOP_COLORS[4] },
    ],
    [],
  )

  const fitGraph = () => {
    graphRef.current?.zoomToFit?.(450, 48)
  }

  const resetGraph = () => {
    graphRef.current?.zoom?.(1, 350)
    graphRef.current?.centerAt?.(0, 0, 350)
    graphRef.current?.zoomToFit?.(450, 48)
  }

  const nodeCanvasObject = (node, ctx, globalScale) => {
    const hopIndex = Math.min(node.hop || 0, HOP_COLORS.length - 1)
    const radius = node.isRoot ? 9 : 6
    const color = node.isRoot ? '#f8fafc' : HOP_COLORS[hopIndex]
    const textColor = node.isRoot ? '#f8fafc' : '#cbd5e1'

    ctx.beginPath()
    ctx.arc(node.x, node.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()

    if (node.isRoot) {
      ctx.lineWidth = 2.5 / globalScale
      ctx.strokeStyle = '#38bdf8'
      ctx.stroke()
    }

    const shouldLabel = node.isRoot || globalScale > 1.7
    if (!shouldLabel) {
      return
    }

    const fontSize = Math.max(11 / globalScale, 4)
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)'
    ctx.fillText(node.id, node.x, node.y - radius - 10 / globalScale)
    ctx.fillStyle = textColor
    ctx.fillText(node.id, node.x, node.y - radius - 10 / globalScale)
  }

  const viewport =
    status === 'idle'
      ? 'No simulation has been run yet.'
      : status === 'error'
        ? 'Simulation failed before the graph could be rendered.'
        : hasGraph
          ? 'Pan, zoom, or fit the graph to inspect dependency hops.'
          : 'Simulation completed but no downstream services were returned.'

  return (
    <section className="rounded-3xl border border-slate-800/80 bg-slate-900/75 p-5 shadow-[0_18px_50px_rgba(2,6,23,0.35)] backdrop-blur-sm xl:min-h-[720px]">
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/70">Graph viewport</p>
          <h2 className="text-lg font-semibold text-slate-50">Dependency blast radius for {selectedService || 'the selected service'}</h2>
          <p className="text-sm leading-6 text-slate-400">{viewport}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fitGraph}
            disabled={!hasGraph}
            className="rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Fit graph
          </button>
          <button
            type="button"
            onClick={resetGraph}
            disabled={!hasGraph}
            className="rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset view
          </button>
        </div>
      </div>

      <div className="relative mt-5 h-[clamp(520px,60vh,640px)] overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-950/90">
        {status === 'error' ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="max-w-md space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-rose-300/80">Graph error</p>
              <h3 className="text-xl font-semibold text-slate-50">We could not render the blast radius.</h3>
              <p className="text-sm leading-6 text-slate-400">{error || 'Try a different service or rerun the simulation.'}</p>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80"
              >
                Retry simulation
              </button>
            </div>
          </div>
        ) : status === 'idle' ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="max-w-md space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/80">Ready when you are</p>
              <h3 className="text-xl font-semibold text-slate-50">No graph is shown until a simulation runs.</h3>
              <p className="text-sm leading-6 text-slate-400">
                Choose a service in the controls, simulate its blast radius, and the graph will snap into view here.
              </p>
            </div>
          </div>
        ) : !hasGraph ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="max-w-md space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300/80">Completed</p>
              <h3 className="text-xl font-semibold text-slate-50">The selected service did not return downstream dependencies.</h3>
              <p className="text-sm leading-6 text-slate-400">Try another service or inspect the SPOF dashboard for a different risk profile.</p>
            </div>
          </div>
        ) : (
          <ForceGraph2D
            ref={graphRef}
            graphData={graphData}
            nodeLabel={(node) => `${node.id}${node.hop ? ` · hop ${node.hop}` : ' · root service'}`}
            nodeColor={(node) => (node.isRoot ? '#f8fafc' : HOP_COLORS[Math.min(node.hop || 0, HOP_COLORS.length - 1)])}
            linkColor={(link) => HOP_COLORS[Math.min(link.hop || 0, HOP_COLORS.length - 1)]}
            nodeRelSize={6}
            linkDirectionalArrowLength={4}
            linkDirectionalArrowRelPos={1}
            linkOpacity={0.75}
            backgroundColor="#020617"
            nodeCanvasObject={nodeCanvasObject}
            nodeCanvasObjectMode={() => 'after'}
          />
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-[0.24em] text-slate-500">Legend</span>
        {legendItems.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
    </section>
  )
}

export default GraphPanel