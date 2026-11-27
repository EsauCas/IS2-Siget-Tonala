export default function Cargando() {
  return (
    <div className="space-y-6" role="status" aria-live="polite" aria-busy="true">
      <p className="text-lg font-semibold text-barro-800">Cargando información…</p>
      <p className="sr-only">Espera un momento mientras se consultan los datos.</p>
      <div aria-hidden="true" className="h-40 animate-pulse rounded-2xl border border-barro-300 bg-papel-200" />
      <div aria-hidden="true" className="h-64 animate-pulse rounded-2xl border border-barro-300 bg-papel-200" />
    </div>
  );
}
