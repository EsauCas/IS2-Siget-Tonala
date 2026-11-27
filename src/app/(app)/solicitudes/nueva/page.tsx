import type { Metadata } from 'next';
import SolicitudWizard from '@/components/SolicitudWizard';
import { listarDependencias } from '@/lib/dependencias';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Nueva solicitud' };

export default async function PaginaNuevaSolicitud() {
  const dependencias = await listarDependencias();

  return (
    <div className="max-w-4xl space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Solicitudes</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
          Nueva solicitud
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
          Sube el documento, revisa lo que leyó el OCR, elige las dependencias y envía los oficios
          después de revisarlos. Puedes capturar todo a mano si lo prefieres.
        </p>
      </section>
      <SolicitudWizard dependencias={dependencias} />
    </div>
  );
}
