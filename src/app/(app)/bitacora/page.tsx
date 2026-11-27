import type { Metadata } from 'next';
import { History } from 'lucide-react';
import { listarBitacora } from '@/lib/bitacora';
import { formatearFechaHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Bitácora' };

export default async function PaginaBitacora() {
  const entradas = await listarBitacora();

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Bitácora</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
          Registro de actividades
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
          Aquí se anota quién hizo qué y cuándo: altas y cambios de dependencias, festivos,
          generación y envío de oficios, y respuestas simuladas.
        </p>
      </section>

      <section className="tarjeta p-6 sm:p-8" aria-labelledby="lista-bitacora">
        <h2 id="lista-bitacora" className="font-serif text-2xl font-bold text-barro-900">
          Últimos movimientos
        </h2>
        <p className="mt-2 text-base text-tinta-suave" role="status">
          {entradas.length === 0
            ? 'Todavía no hay movimientos registrados.'
            : `Se muestran los últimos ${entradas.length} movimientos.`}
        </p>

        {entradas.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-barro-400 bg-papel-100 px-6 py-12 text-center">
            <History aria-hidden="true" size={36} className="mx-auto text-barro-700" />
            <p className="mt-4 text-lg font-semibold text-tinta">La bitácora está vacía.</p>
            <p className="mt-2 text-base text-tinta-suave">
              Las acciones que realices en el sistema aparecerán aquí.
            </p>
          </div>
        ) : (
          <ol className="mt-6 space-y-3">
            {entradas.map((entrada) => (
              <li
                key={entrada.id}
                className="rounded-xl border border-barro-300 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="text-lg font-bold text-barro-900">{entrada.accion}</p>
                  <p className="text-sm font-semibold text-tinta-suave">
                    {formatearFechaHora(entrada.creadoEn)}
                  </p>
                </div>
                <p className="mt-2 text-base text-tinta">
                  <strong>{entrada.actorNombre}</strong>
                </p>
                <p className="mt-1 break-words text-base text-tinta-suave">{entrada.detalles}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
