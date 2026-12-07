'use client';

import { CLASES_SEMAFORO } from '@/lib/colores-semaforo';
import type { ColorSemaforo } from '@/lib/semaforo';

export interface FilaSeguimiento {
  id: string; folio: string; solicitudFolio: string; dependencia: string;
  dias: number; color: ColorSemaforo; etiqueta: string;
}

export default function SeguimientoTable({ filas }: { filas: FilaSeguimiento[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-barro-300">
      <table className="w-full min-w-[660px] border-collapse text-left">
        <caption className="sr-only">Oficios pendientes con sus días hábiles transcurridos y estado del semáforo</caption>
        <thead className="bg-papel-200"><tr>
          <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Oficio</th>
          <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Folio de solicitud</th>
          <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Dependencia</th>
          <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Días hábiles</th>
          <th scope="col" className="px-4 py-3 text-sm font-bold text-tinta">Estado</th>
        </tr></thead>
        <tbody className="divide-y divide-barro-300 bg-white">
          {filas.map((fila) => <tr key={fila.id}>
            <th scope="row" className="whitespace-nowrap px-4 py-3 text-sm font-bold text-barro-900">{fila.folio}</th>
            <td className="whitespace-nowrap px-4 py-3 text-sm text-tinta">{fila.solicitudFolio}</td>
            <td className="px-4 py-3 text-sm text-tinta">{fila.dependencia}</td>
            <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold tabular-nums text-tinta">{fila.dias}</td>
            <td className="px-4 py-3"><span className={`inline-flex min-h-[36px] items-center rounded-full border px-3 text-sm font-bold ${CLASES_SEMAFORO[fila.color]}`}>{fila.etiqueta}</span></td>
          </tr>)}
        </tbody>
      </table>
    </div>
  );
}
