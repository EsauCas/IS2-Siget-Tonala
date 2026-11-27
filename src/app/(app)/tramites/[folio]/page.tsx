import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import EtiquetaEstatus from '@/components/EtiquetaEstatus';
import { formatearFecha } from '@/lib/formato';
import { obtenerTramite } from '@/lib/tramites';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ folio: string }> };

export default async function PaginaDetalle({ params }: Params) {
  const { folio } = await params;
  const tramite = await obtenerTramite(folio);
  if (!tramite) notFound();

  const campos = [
    ['Folio', tramite.folio],
    ['Persona solicitante', tramite.nombreSolicitante],
    ['Tipo de trámite', tramite.tipoTramite],
    ['Dependencia', tramite.dependencia],
    ['Fecha de registro', formatearFecha(tramite.fechaRegistro)],
    ['Última actualización', formatearFecha(tramite.ultimaActualizacion)],
  ];

  return (
    <div className="space-y-8">
      <Link href="/tramites" className="inline-flex min-h-[44px] items-center gap-2 text-base font-semibold text-barro-700 hover:underline">
        <ArrowLeft aria-hidden="true" size={19} />
        Volver al listado
      </Link>

      <section className="tarjeta p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Expediente</p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
              {tramite.nombreSolicitante}
            </h1>
          </div>
          <EtiquetaEstatus estatus={tramite.estatus} />
        </div>

        <dl className="mt-8 grid gap-x-8 gap-y-6 border-t border-barro-300 pt-8 sm:grid-cols-2">
          {campos.map(([etiqueta, valor]) => (
            <div key={etiqueta}>
              <dt className="text-sm font-semibold uppercase tracking-wide text-tinta-suave">
                {etiqueta}
              </dt>
              <dd className="mt-1 text-lg font-semibold text-tinta">{valor}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 rounded-xl bg-papel-200 p-5">
          <h2 className="font-serif text-xl font-bold text-barro-900">Observaciones</h2>
          <p className="mt-2 text-lg leading-relaxed text-tinta">
            {tramite.observaciones || 'No hay observaciones registradas.'}
          </p>
        </div>
      </section>
    </div>
  );
}
