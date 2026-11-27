import Link from 'next/link';
import { AlertCircle, Search } from 'lucide-react';
import EtiquetaEstadoSolicitud from '@/components/EtiquetaEstadoSolicitud';
import { formatearFecha } from '@/lib/formato';
import {
  ESTADOS_SOLICITUD,
  esEstadoSolicitud,
  listarSolicitudes,
  type EstadoSolicitud,
} from '@/lib/solicitudes';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Solicitudes' };

type Params = {
  searchParams: Promise<{ q?: string | string[]; estado?: string | string[] }>;
};

export default async function PaginaSolicitudes({ searchParams }: Params) {
  const parametros = await searchParams;
  const q = Array.isArray(parametros.q) ? parametros.q[0] : parametros.q;
  const estadoParametro = Array.isArray(parametros.estado)
    ? parametros.estado[0]
    : parametros.estado;
  const estado: EstadoSolicitud | undefined = esEstadoSolicitud(estadoParametro)
    ? estadoParametro
    : undefined;

  const solicitudes = await listarSolicitudes(q?.trim() || undefined, estado);
  const hayFiltros = Boolean(q?.trim() || estado);

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Solicitudes</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
            Lista de solicitudes
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
            Busca por folio o filtra por estado para dar seguimiento a cada solicitud.
          </p>
        </div>
        <Link href="/solicitudes/nueva" className="boton-primario">
          Nueva solicitud
        </Link>
      </section>

      <form method="get" action="/solicitudes" className="tarjeta grid gap-4 p-6 sm:grid-cols-[1fr_220px_auto_auto] sm:items-end sm:p-8">
        <div>
          <label htmlFor="folio" className="etiqueta">
            Buscar por folio
          </label>
          <input
            id="folio"
            name="q"
            type="search"
            defaultValue={q ?? ''}
            placeholder="Ej. SPL-2026-001"
            className="campo"
          />
        </div>
        <div>
          <label htmlFor="estado" className="etiqueta">
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={estado ?? ''} className="campo">
            <option value="">Todos</option>
            {ESTADOS_SOLICITUD.map((valor) => (
              <option key={valor} value={valor}>
                {valor}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="boton-primario">
          <Search aria-hidden="true" size={20} />
          Buscar
        </button>
        {hayFiltros && (
          <Link href="/solicitudes" className="boton-secundario">
            Limpiar filtros
          </Link>
        )}
      </form>

      <section aria-label="Resultados" className="tarjeta p-6 sm:p-10">
        <p className="mb-6 text-base font-semibold text-tinta-suave" role="status">
          {solicitudes.length === 0
            ? 'No hay solicitudes con esos filtros.'
            : `${solicitudes.length} ${solicitudes.length === 1 ? 'solicitud encontrada' : 'solicitudes encontradas'}.`}
        </p>

        {solicitudes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-barro-400 bg-papel-100 px-6 py-12 text-center">
            <p className="text-lg font-semibold text-tinta">No encontramos solicitudes.</p>
            <p className="mt-2 text-base text-tinta-suave">
              Cambia los filtros o captura una solicitud nueva.
            </p>
            <Link href="/solicitudes/nueva" className="boton-primario mt-6">
              Nueva solicitud
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {solicitudes.map((solicitud) => (
              <li
                key={solicitud.id}
                className="rounded-xl border border-barro-300 bg-white p-5 transition-colors hover:border-barro-600"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-barro-900">{solicitud.folio}</p>
                    <p className="mt-1 text-base text-tinta-suave">
                      {solicitud.nombreEstablecimiento} · {formatearFecha(solicitud.creadoEn)}
                    </p>
                  </div>
                  <EtiquetaEstadoSolicitud estado={solicitud.estado} />
                </div>
                <dl className="mt-4 grid gap-3 border-t border-barro-200 pt-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">Giro</dt>
                    <dd className="text-base font-semibold text-tinta">{solicitud.giro}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">Propietario</dt>
                    <dd className="text-base font-semibold text-tinta">{solicitud.propietario}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">Domicilio</dt>
                    <dd className="text-base font-semibold text-tinta">{solicitud.domicilio}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-sm text-tinta-suave">
                  Origen: {solicitud.fuente === 'ocr' ? 'OCR revisado' : 'captura manual'}
                </p>
                {solicitud.camposPorValidar > 0 && (
                  <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <AlertCircle aria-hidden="true" size={17} />
                    {solicitud.camposPorValidar} campo(s) requirieron validación
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
