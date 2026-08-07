function AppShell({ activeView, onViewChange, children }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.12),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.12),_transparent_30%),linear-gradient(180deg,#020617_0%,#0f172a_60%,#020617_100%)] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300/70">BlastRadius</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-50">Service dependency visibility for incident response</h1>
            <p className="max-w-3xl text-sm leading-6 text-slate-400">
              Simulate blast radius, see who gets paged, and spot single points of failure in a single operational dashboard.
            </p>
          </div>

          <nav aria-label="Dashboard sections" className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onViewChange('simulator')}
              aria-pressed={activeView === 'simulator'}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 ${
                activeView === 'simulator'
                  ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-100 shadow-[0_0_0_1px_rgba(103,232,249,0.15)]'
                  : 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800/80'
              }`}
            >
              Outage Simulator
            </button>
            <button
              type="button"
              onClick={() => onViewChange('spof')}
              aria-pressed={activeView === 'spof'}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80 ${
                activeView === 'spof'
                  ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-100 shadow-[0_0_0_1px_rgba(103,232,249,0.15)]'
                  : 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800/80'
              }`}
            >
              SPOF Dashboard
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  )
}

export default AppShell