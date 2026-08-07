function StatusBanner({ status, elapsedMs, error, selectedService, onRetry }) {
  const states = {
    idle: {
      title: 'Idle',
      message: selectedService
        ? 'Ready to simulate. Use the control panel to generate a dependency blast radius and notification list.'
        : 'Select a service to get started.',
      tone: 'border-slate-800/80 bg-slate-900/75 text-slate-100',
    },
    'fetching-blast': {
      title: 'Fetching blast radius',
      message: 'Traversing service dependencies and grouping impacted services by hop distance.',
      tone: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-50',
    },
    'resolving-contacts': {
      title: 'Resolving on-call contacts',
      message: 'Expanding the impact set into teams, roles, and page targets.',
      tone: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-50',
    },
    completed: {
      title: 'Completed',
      message: elapsedMs ? `Simulation finished in ${elapsedMs} ms.` : 'Simulation finished successfully.',
      tone: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-50',
    },
    error: {
      title: 'Simulation error',
      message: error || 'The blast radius request failed. Try again or choose another service.',
      tone: 'border-rose-400/20 bg-rose-400/10 text-rose-50',
    },
  }

  const state = states[status] ?? states.idle

  return (
    <section className={`rounded-3xl border p-5 shadow-[0_18px_50px_rgba(2,6,23,0.35)] backdrop-blur-sm ${state.tone}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-current/70">Simulation status</p>
          <h2 className="text-lg font-semibold text-current">{state.title}</h2>
          <p className="text-sm leading-6 text-current/80">{state.message}</p>
        </div>

        {status === 'fetching-blast' || status === 'resolving-contacts' ? (
          <div aria-hidden="true" className="mt-1 h-3 w-3 animate-pulse rounded-full bg-current" />
        ) : null}
      </div>

      {status === 'error' ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center rounded-2xl border border-current/30 bg-current/10 px-4 py-2 text-sm font-semibold text-current transition hover:bg-current/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/40"
        >
          Retry simulation
        </button>
      ) : null}
    </section>
  )
}

export default StatusBanner