function groupByHop(blastRadius) {
  return blastRadius.map((group) => ({
    hopDistance: group.hop_distance,
    services: group.services,
  }))
}

function ImpactPanel({ blastRadius, pageList, status }) {
  const hopGroups = groupByHop(blastRadius)
  const teams = Array.from(new Set(pageList.map((entry) => entry.team).filter(Boolean)))

  return (
    <aside className="rounded-3xl border border-slate-800/80 bg-slate-900/75 p-5 shadow-[0_18px_50px_rgba(2,6,23,0.35)] backdrop-blur-sm">
      <div className="space-y-2 border-b border-slate-800/80 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300/70">Impact insights</p>
        <h2 className="text-lg font-semibold text-slate-50">Who and what gets affected</h2>
        <p className="text-sm leading-6 text-slate-400">The blast radius groups services by hop distance and expands them into teams and people to page.</p>
      </div>

      <div className="mt-5 space-y-5">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">Impacted services</h3>
            <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-xs text-slate-300">{hopGroups.length} hop groups</span>
          </div>

          {status === 'idle' ? (
            <div className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4 text-sm leading-6 text-slate-400">
              Run a simulation to see which services are impacted and how far the blast radius reaches.
            </div>
          ) : hopGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4 text-sm leading-6 text-slate-400">
              No downstream services were returned for this target.
            </div>
          ) : (
            <div className="space-y-3">
              {hopGroups.map((group) => (
                <article key={group.hopDistance} className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-100">Hop {group.hopDistance}</p>
                    <span className="rounded-full bg-slate-800/90 px-2.5 py-1 text-xs text-slate-300">{group.services.length} services</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {group.services.map((service) => (
                      <span
                        key={service.name}
                        className="inline-flex items-center rounded-full border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200"
                      >
                        {service.name}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">Teams to notify</h3>
          {teams.length ? (
            <div className="flex flex-wrap gap-2">
              {teams.map((team) => (
                <span key={team} className="inline-flex items-center rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-medium text-cyan-100">
                  {team}
                </span>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4 text-sm leading-6 text-slate-400">
              Teams will appear here after the contact lookup completes.
            </p>
          )}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">People to page</h3>

          {pageList.length ? (
            <div className="space-y-3">
              {pageList.map((entry) => (
                <article key={`${entry.service}-${entry.team}-${entry.person}`} className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-800/90 px-2.5 py-1 text-xs text-slate-300">{entry.service}</span>
                    <span className="rounded-full bg-cyan-400/10 px-2.5 py-1 text-xs text-cyan-100">{entry.team || 'Unknown team'}</span>
                    {entry.role ? <span className="rounded-full bg-slate-800/90 px-2.5 py-1 text-xs text-slate-300">{entry.role}</span> : null}
                  </div>

                  <div className="mt-3 space-y-1 text-sm text-slate-300">
                    <p className="font-medium text-slate-100">{entry.person || 'No on-call contact found'}</p>
                    <p>{entry.email || 'No email listed'}</p>
                    <p>{entry.slack_channel ? `Slack: ${entry.slack_channel}` : 'Slack channel unavailable'}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/70 p-4 text-sm leading-6 text-slate-400">
              No on-call contacts yet. Run the simulation to resolve people, emails, and channel details.
            </p>
          )}
        </section>
      </div>
    </aside>
  )
}

export default ImpactPanel