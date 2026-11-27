'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { CLASES_SEMAFORO } from '@/lib/colores-semaforo';
import type { ColorSemaforo } from '@/lib/semaforo';

export interface FilaSeguimiento {
  id: string;
  folio: string;
  solicitudFolio: string;
  dependencia: string;
  dias: number;
  color: ColorSemaforo;
  etiqueta: string;
}

export default function SeguimientoTable({ filas }: { filas: FilaSeguimiento[] }) {
  const router = useRouter();
  const [respondiendo, setRespondiendo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  async function responder(fila: FilaSeguimiento) {
    setRespondiendo(fila.id);
    setError(null);
    setAviso(null);
    try {
      const respuesta = await fetch('/api/oficios/responder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oficioId: fila.id }),
      });
      const datos: { error?: string; ok?: boolean; respondido?: boolean } = await respuesta.json();
      if (!respuesta.ok || !datos.ok) {
        setError(datos.error ?? 'No pudimos registrar la respuesta. Intenta de nuevo.');
        return;
      }
      setAviso(`El oficio ${fila.folio} se marcó como respondido y salió del semáforo.`);
      router.refresh();
    } catch {
      setError('No pudimos conectar con el servidor. Intenta de nuevo.');
    } finally {
      setRespondiendo(null);
    }
  }

  return (
    <div>
      <div aria-live="polite">
        {error && (
          <p
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
          >
            <AlertCircle aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}
        {aviso && (
          <p className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-800 bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-900">
            <CheckCircle2 aria-hidden="true" size={20} />
            {aviso}
          </p>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-barro-300">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <caption className="sr-only">
            Oficios pendientes con sus días hábiles transcurridos y estado del semáforo
          </caption>
          <thead className="bg-papel-200">
            <tr>
              <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Oficio</th>
              <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Folio de solicitud</th>
              <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Dependencia</th>
              <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Días hábiles</th>
              <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Estado</th>
              <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-barro-300 bg-white">
            {filas.map((fila) => (
              <tr key={fila.id}>
                <th scope="row" className="whitespace-nowrap px-4 py-3 text-sm font-bold text-barro-900">
                  {fila.folio}
                </th>
                <td className="whitespace-nowrap px-4 py-3 text-sm text-tinta">{fila.solicitudFolio}</td>
                <td className="px-4 py-3 text-sm text-tinta">{fila.dependencia}</td>
                <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold tabular-nums text-tinta">
                  {fila.dias}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-sm font-bold ${CLASES_SEMAFORO[fila.color]}`}
                  >
                    {fila.etiqueta}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void responder(fila)}
                    disabled={respondiendo !== null}
                    className="inline-flex min-h-[44px] items-center rounded-lg border border-barro-400 px-3 text-sm font-semibold text-barro-800 hover:bg-papel-200 disabled:opacity-60"
                  >
                    {respondiendo === fila.id ? 'Registrando…' : 'Simular respuesta'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
