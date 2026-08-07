function KpiCard({ label, value, hint }) {
  return (
    <article className="rounded-3xl border border-slate-800/80 bg-slate-900/75 p-5 shadow-[0_18px_50px_rgba(2,6,23,0.35)] backdrop-blur-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className="mt-3 break-words text-2xl font-semibold tracking-tight text-slate-50">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{hint}</p>
    </article>
  )
}

export default KpiCard