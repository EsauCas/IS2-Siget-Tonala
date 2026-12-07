'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle, AlertCircle, ShieldCheck, MessageSquareText } from 'lucide-react';

interface Props {
  token: string;
  oficio: { folio: string; dependencia: string } | null;
  decisionInicial: 'aprobado' | 'denegado' | null;
}

export default function RespuestaOficio({ token, oficio, decisionInicial }: Props) {
  const [decision, setDecision] = useState<'aprobado' | 'denegado' | null>(decisionInicial);
  const [observaciones, setObservaciones] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirmar() {
    if (!decision || !token || enviando) return;
    setEnviando(true); setError(null);
    try {
      const response = await fetch('/api/oficios/decision', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, decision, observaciones: observaciones.trim() }),
      });
      const data = await response.json() as { ok?: boolean; error?: string; folio?: string };
      if (!response.ok || !data.ok) { setError(data.error ?? 'No se pudo registrar la decisión.'); return; }
      setResultado(`La decisión para el oficio ${data.folio} quedó registrada correctamente.`);
    } catch {
      setError('No fue posible conectar con el sistema. Intenta nuevamente.');
    } finally { setEnviando(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-papel-100 px-4 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-barro-300 bg-white p-7 shadow-sm sm:p-10">
        <div className="flex items-center gap-3 text-barro-800"><ShieldCheck size={30} aria-hidden="true" /><p className="text-sm font-bold uppercase tracking-widest">Semáforo PL · Tonalá</p></div>
        <h1 className="mt-6 font-serif text-3xl font-bold text-barro-900">Revisión de oficio</h1>
        {resultado ? (
          <p role="status" className="mt-6 rounded-xl border border-emerald-800 bg-emerald-50 p-4 text-emerald-900">{resultado}</p>
        ) : !oficio ? (
          <div className="mt-6 flex gap-3 rounded-xl border border-amber-800 bg-amber-50 p-4 text-amber-950"><AlertCircle className="shrink-0" aria-hidden="true" /><p>El enlace no es válido, ya fue utilizado o venció. Si necesitas revisar el oficio, contacta a la Dirección de Padrón y Licencias.</p></div>
        ) : (
          <>
            <p className="mt-3 text-tinta-suave">Confirma la resolución del oficio que se muestra a continuación.</p>
            <dl className="mt-5 space-y-3 rounded-xl bg-papel-100 p-5">
              <div><dt className="text-sm text-tinta-suave">Folio</dt><dd className="font-bold text-barro-900">{oficio.folio}</dd></div>
              <div><dt className="text-sm text-tinta-suave">Dependencia destinataria</dt><dd className="font-semibold text-tinta">{oficio.dependencia}</dd></div>
            </dl>
            <fieldset className="mt-6 space-y-3">
              <legend className="font-semibold text-tinta">Decisión seleccionada</legend>
              <button type="button" onClick={() => setDecision('aprobado')} aria-pressed={decision === 'aprobado'} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 text-left font-bold ${decision === 'aprobado' ? 'border-emerald-800 bg-emerald-50 text-emerald-900' : 'border-barro-300 text-tinta'}`}><CheckCircle2 aria-hidden="true" /> Aprobar oficio</button>
              <button type="button" onClick={() => setDecision('denegado')} aria-pressed={decision === 'denegado'} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 text-left font-bold ${decision === 'denegado' ? 'border-red-800 bg-red-50 text-red-900' : 'border-barro-300 text-tinta'}`}><XCircle aria-hidden="true" /> Denegar oficio</button>
            </fieldset>
            <div className="mt-6">
              <label htmlFor="observaciones" className="mb-2 flex items-center gap-2 font-semibold text-tinta"><MessageSquareText size={18} aria-hidden="true" /> Observaciones (opcional)</label>
              <textarea id="observaciones" value={observaciones} onChange={(event) => setObservaciones(event.target.value)} maxLength={2000} rows={4} placeholder="Agrega comentarios, aclaraciones o motivos de la decisión…" className="campo min-h-28 resize-y py-3 text-base" />
              <p className="mt-1 text-right text-xs text-tinta-suave">{observaciones.length}/2000 caracteres</p>
            </div>
            {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-900">{error}</p>}
            <button type="button" disabled={!decision || enviando} onClick={() => void confirmar()} className="boton-primario mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50">{enviando ? 'Registrando decisión…' : 'Confirmar decisión'}</button>
            <p className="mt-4 text-xs leading-relaxed text-tinta-suave">La decisión y las observaciones se registran una sola vez. Abrir el enlace no modifica el oficio; el cambio ocurre únicamente al confirmar.</p>
          </>
        )}
      </section>
    </main>
  );
}
