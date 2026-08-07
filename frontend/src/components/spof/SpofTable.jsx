function getCriticalityTone(criticality) {
  const tones = {
    critical: 'border-rose-400/20 bg-rose-400/10 text-rose-100',
    high: 'border-orange-400/20 bg-orange-400/10 text-orange-100',
    medium: 'border-amber-400/20 bg-amber-400/10 text-amber-100',
    low: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
  }

  return tones[criticality?.toLowerCase()] ?? 'border-slate-700 bg-slate-800/70 text-slate-200'
}

function getRiskTone(riskLevel) {
  const tones = {
    critical: 'border-rose-400/20 bg-rose-400/10 text-rose-100',
    high: 'border-orange-400/20 bg-orange-400/10 text-orange-100',
    medium: 'border-amber-400/20 bg-amber-400/10 text-amber-100',
    low: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
  }

  return tones[riskLevel?.toLowerCase()] ?? 'border-slate-700 bg-slate-800/70 text-slate-200'
}

function SpofTable({ rows, loading, error, query, sort, riskFilter, serviceMetaMap, onQueryChange, onSortChange, onRiskFilterChange, onInspect, onRetry }) {
  return (
    <div className="mt-6 space-y-5">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(220px,0.45fr)_minmax(220px,0.45fr)]">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-200">Search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Filter by service, team, or criticality"
            className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-200">Sort by</span>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
            className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
          >
            <option value="risk-desc">Risk score</option>
            <option value="fanin-desc">Dependency fan-in</option>
            <option value="service-asc">Service name</option>
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-200">Risk filter</span>
          <select
            value={riskFilter}
            onChange={(event) => onRiskFilterChange(event.target.value)}
            className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
          >
            <option value="all">All levels</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading SPOF results">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="animate-pulse rounded-3xl border border-slate-800/80 bg-slate-950/70 p-4">
              <div className="h-4 w-1/3 rounded bg-slate-800" />
              <div className="mt-3 grid gap-3 md:grid-cols-5">
                <div className="h-8 rounded bg-slate-800" />
                <div className="h-8 rounded bg-slate-800" />
                <div className="h-8 rounded bg-slate-800" />
                <div className="h-8 rounded bg-slate-800" />
                <div className="h-8 rounded bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-100">
          <p className="font-semibold">Unable to load SPOF data.</p>
          <p className="mt-1 text-rose-100/80">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center rounded-2xl border border-rose-200/20 bg-rose-200/10 px-4 py-2 text-sm font-semibold text-rose-50 transition hover:bg-rose-200/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200/40"
          >
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-700/80 bg-slate-950/70 p-6 text-sm leading-6 text-slate-400">
          <p className="font-medium text-slate-200">No services match the current filters.</p>
          <p className="mt-2">Clear the search term or switch to another sort to reveal a different slice of the risk landscape.</p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-950/70 lg:block">
            <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr className="bg-slate-900/90 text-slate-300">
                  <th className="px-4 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Risk score / rank</th>
                  <th className="px-4 py-3 font-semibold">Dependency fan-in</th>
                  <th className="px-4 py-3 font-semibold">Criticality</th>
                  <th className="px-4 py-3 font-semibold">Owner team</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const serviceMeta = serviceMetaMap[row.service]

                  return (
                    <tr key={row.service} className="border-t border-slate-800/80 hover:bg-slate-900/60">
                      <td className="px-4 py-4">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-50">{row.service}</p>
                          <p className="text-xs text-slate-400">Rank #{index + 1}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <span className={`rounded-full border px-3 py-1 text-xs font-medium ${getRiskTone(row.risk_level)}`}>
                            {row.fragility_score.toFixed ? row.fragility_score.toFixed(2) : row.fragility_score}
                          </span>
                          <span className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-200">{row.risk_level}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-200">{row.dependent_count}</td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${getCriticalityTone(serviceMeta?.criticality)}`}>
                          {serviceMeta?.criticality || 'unknown'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-300">{serviceMeta?.on_call_team || 'unassigned'}</td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => onInspect(row.service)}
                          className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80"
                        >
                          Inspect in simulator
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {rows.map((row, index) => {
              const serviceMeta = serviceMetaMap[row.service]

              return (
                <article key={row.service} className="rounded-3xl border border-slate-800/80 bg-slate-950/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-slate-50">{row.service}</p>
                      <p className="text-xs text-slate-400">Rank #{index + 1}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspect(row.service)}
                      className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80"
                    >
                      Inspect
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Risk</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className={`rounded-full border px-3 py-1 text-xs font-medium ${getRiskTone(row.risk_level)}`}>
                          {row.fragility_score.toFixed ? row.fragility_score.toFixed(2) : row.fragility_score}
                        </span>
                        <span className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-200">{row.risk_level}</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Fan-in</p>
                      <p className="mt-2 text-lg font-semibold text-slate-50">{row.dependent_count}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className={`rounded-full border px-3 py-1 font-medium capitalize ${getCriticalityTone(serviceMeta?.criticality)}`}>
                      {serviceMeta?.criticality || 'unknown'}
                    </span>
                    <span className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-slate-200">{serviceMeta?.on_call_team || 'unassigned'}</span>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

export default SpofTable