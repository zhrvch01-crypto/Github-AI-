export function FullPageLoader() {
  return (
    <div className="flex flex-1 items-center justify-center" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-slate-800" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}
