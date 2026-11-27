import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardList, Clock3, Eye } from 'lucide-react';
import EtiquetaEstatus from '@/components/EtiquetaEstatus';
import { formatearFecha } from '@/lib/formato';
import { obtenerUsuario } from '@/lib/session';
import { resumenTramites } from '@/lib/tramites';
import type { EstatusTramite } from '@/lib/types';

export const dynamic = 'force-dynamic';

const tarjetas: {
  estatus: EstatusTramite | 'total';
  titulo: string;
  icono: typeof ClipboardList;
  color: string;
}[] = [
  { estatus: 'total', titulo: 'Trámites registrados', icono: ClipboardList, color: 'text-barro-700' },
  { estatus: 'En revisión', titulo: 'En revisión', icono: Clock3, color: 'text-amber-900' },
  { estatus: 'Observado', titulo: 'Con observaciones', icono: Eye, color: 'text-orange-900' },
  { estatus: 'Aprobado', titulo: 'Aprobados', icono: CheckCircle2, color: 'text-emerald-900' },
];

export default async function PaginaInicio() {
  const [usuario, resumen] = await Promise.all([obtenerUsuario(), resumenTramites()]);
  const nombre = usuario?.nombre ?? 'personal';

  return (
    <div className="space-y-10">
      <section className="tarjeta overflow-hidden">
        <div className="border-b border-barro-300 bg-papel-200 px-6 py-8 sm:px-10">
          <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Panel de trabajo</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
            Hola, {nombre}
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
            Aquí puedes ver cómo van los trámites. Las cifras se actualizan cada vez que abres esta
            página.
          </p>
        </div>

        <div className="grid gap-3 p-6 sm:grid-cols-2 sm:gap-4 sm:p-10 lg:grid-cols-4">
          {tarjetas.map(({ estatus, titulo, icono: Icono, color }) => {
            const valor = estatus === 'total' ? resumen.total : resumen.porEstatus[estatus];
            const href = estatus === 'total' ? '/tramites' : `/tramites?estatus=${encodeURIComponent(estatus)}`;
            return (
              <Link
                key={estatus}
                href={href}
                className="group rounded-xl border border-barro-300 bg-white p-5 transition-colors hover:border-barro-600 hover:bg-papel-100"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-semibold ${color}`}>{titulo}</span>
                  <Icono aria-hidden="true" size={22} className={color} />
                </div>
                <p className="mt-3 font-serif text-4xl font-bold tabular-nums text-barro-900">{valor}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-barro-700 group-hover:underline">
                  Ver listado <ArrowRight aria-hidden="true" size={16} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="recientes" className="tarjeta p-6 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="recientes" className="font-serif text-2xl font-bold text-barro-900 sm:text-3xl">
              Trámites recientes
            </h2>
            <p className="mt-2 text-base text-tinta-suave">Los últimos movimientos registrados.</p>
          </div>
          <Link href="/tramites" className="boton-secundario !min-h-[44px] !px-4 !text-sm">
            Ver todos
          </Link>
        </div>

        {resumen.recientes.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-barro-400 bg-papel-100 px-6 py-10 text-center">
            <p className="text-lg font-semibold text-tinta">Todavía no hay trámites registrados.</p>
            <p className="mt-2 text-base text-tinta-suave">
              Cuando se capture uno, aparecerá en esta lista.
            </p>
          </div>
        ) : (
          <ul className="mt-8 divide-y divide-barro-300">
            {resumen.recientes.map((tramite) => (
              <li key={tramite.id}>
                <Link
                  href={`/tramites/${encodeURIComponent(tramite.folio)}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-4 transition-colors hover:bg-papel-100"
                >
                  <span>
                    <span className="block text-lg font-semibold text-barro-900">
                      {tramite.nombreSolicitante}
                    </span>
                    <span className="mt-1 block text-sm text-tinta-suave">
                      {tramite.folio} · {formatearFecha(tramite.fechaRegistro)}
                    </span>
                  </span>
                  <EtiquetaEstatus estatus={tramite.estatus} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
