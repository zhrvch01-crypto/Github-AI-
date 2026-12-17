// A small two-column table: label and value.
// rows: [{ label, value }]; formatValue turns a value into display text.
export function TableCard({ title, note, labelHeader, valueHeader, rows, formatValue = String, emptyText = 'No data yet.' }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-sm font-medium text-slate-600">{title}</h2>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="pb-2 font-medium">{labelHeader}</th>
              <th className="pb-2 text-right font-medium">{valueHeader}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="py-2 text-slate-900">{row.label}</td>
                <td className="py-2 text-right font-medium tabular-nums text-slate-900">{formatValue(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
