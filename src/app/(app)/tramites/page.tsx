import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import EtiquetaEstatus from '@/components/EtiquetaEstatus';
import { formatearFecha } from '@/lib/formato';
import { esEstatus, listarTramites } from '@/lib/tramites';
import { ESTATUS } from '@/lib/types';
import type { EstatusTramite } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Trámites' };

type Params = { searchParams: Promise<{ estatus?: string | string[] }> };

export default async function PaginaTramites({ searchParams }: Params) {
  const { estatus: parametro } = await searchParams;
  const valor = Array.isArray(parametro) ? parametro[0] : parametro;
  const filtro: EstatusTramite | undefined = esEstatus(valor) ? valor : undefined;
  const tramites = await listarTramites(filtro);

  const filtros: { texto: string; href: string; activo: boolean }[] = [
    { texto: 'Todos', href: '/tramites', activo: !filtro },
    ...ESTATUS.map((estatus) => ({
      texto: estatus,
      href: `/tramites?estatus=${encodeURIComponent(estatus)}`,
      activo: filtro === estatus,
    })),
  ];

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Consultas</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">Trámites</h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
          Selecciona un estado para revisar los expedientes. Puedes abrir cualquiera para ver sus
          detalles.
        </p>
      </section>

      <nav aria-label="Filtrar por estado">
        <ul className="flex flex-wrap gap-2">
          {filtros.map(({ texto, href, activo }) => (
            <li key={texto}>
              <Link
                href={href}
                aria-current={activo ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-xl border px-4 text-base font-semibold transition-colors ${
                  activo
                    ? 'border-barro-700 bg-barro-700 text-white'
                    : 'border-barro-400 bg-white text-barro-800 hover:bg-papel-200'
                }`}
              >
                {texto}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-label="Listado de trámites" className="tarjeta p-6 sm:p-10">
        <p className="mb-6 text-base font-semibold text-tinta-suave" role="status">
          {tramites.length === 0
            ? 'No hay trámites con este estado.'
            : `${tramites.length} ${tramites.length === 1 ? 'trámite encontrado' : 'trámites encontrados'}.`}
        </p>

        {tramites.length === 0 ? (
          <div className="rounded-xl border border-dashed border-barro-400 bg-papel-100 px-6 py-12 text-center">
            <p className="text-lg font-semibold text-tinta">No encontramos trámites aquí.</p>
            <p className="mt-2 text-base text-tinta-suave">
              Prueba con otro estado o consulta el listado completo.
            </p>
            <Link href="/tramites" className="boton-secundario mt-6">
              Ver todos los trámites
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-barro-300">
            {tramites.map((tramite) => (
              <li key={tramite.id}>
                <Link
                  href={`/tramites/${encodeURIComponent(tramite.folio)}`}
                  className="group flex flex-wrap items-center justify-between gap-4 rounded-lg px-2 py-5 transition-colors hover:bg-papel-100"
                >
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-barro-900">{tramite.nombreSolicitante}</p>
                    <p className="mt-1 text-sm text-tinta-suave">
                      <span className="font-semibold text-tinta">{tramite.folio}</span> ·{' '}
                      {tramite.tipoTramite} · {formatearFecha(tramite.fechaRegistro)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <EtiquetaEstatus estatus={tramite.estatus} />
                    <ChevronRight aria-hidden="true" size={20} className="text-barro-700" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
