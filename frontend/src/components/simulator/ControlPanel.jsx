function ControlPanel({ services, selectedService, onServiceChange, onSimulate, onReset, loading, busy, disabled }) {
  return (
    <section className="rounded-3xl border border-slate-800/80 bg-slate-900/75 p-5 shadow-[0_18px_50px_rgba(2,6,23,0.35)] backdrop-blur-sm">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/70">Controls</p>
        <h2 className="text-lg font-semibold text-slate-50">Run an outage simulation</h2>
        <p className="text-sm leading-6 text-slate-400">Choose a service, trigger the blast-radius lookup, and inspect the impact path.</p>
      </div>

      <div className="mt-5 space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-200">Service</span>
          <select
            value={selectedService}
            onChange={(event) => onServiceChange(event.target.value)}
            disabled={loading || !services.length}
            className="w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 shadow-inner shadow-slate-950/40 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Select a service to simulate"
          >
            {services.length === 0 ? (
              <option value="">Loading services...</option>
            ) : (
              services.map((service) => (
                <option key={service.name} value={service.name}>
                  {service.name}
                </option>
              ))
            )}
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <button
            type="button"
            onClick={onSimulate}
            disabled={disabled}
            className="inline-flex items-center justify-center rounded-2xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
          >
            {busy ? 'Simulating...' : 'Simulate outage'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80"
          >
            Reset
          </button>
        </div>
      </div>
    </section>
  )
}

export default ControlPanel