// One big number with a title and an optional note (e.g. "Only In use").
export function StatCard({ title, value, unit, note }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-sm font-medium text-slate-600">{title}</h2>
      <p className="mt-2 text-4xl font-semibold tabular-nums text-slate-900">
        {value}
        {unit && <span className="ml-1 text-lg font-normal text-slate-500">{unit}</span>}
      </p>
      {note && <p className="mt-2 text-xs text-slate-500">{note}</p>}
    </section>
  )
}
