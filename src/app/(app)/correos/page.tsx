import type { Metadata } from 'next';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';
import { listarCorreos } from '@/lib/correos';
import { formatearFechaHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Correos enviados' };

export default async function PaginaCorreos() {
  const correos = await listarCorreos();
  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Bitácoras</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">Correos enviados</h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">Registro de oficios enviados y de las decisiones recibidas de cada dependencia.</p>
      </section>
      <section className="tarjeta p-6 sm:p-8" aria-labelledby="lista-correos">
        <h2 id="lista-correos" className="font-serif text-2xl font-bold text-barro-900">Registro de envíos</h2>
        <p className="mt-2 text-base text-tinta-suave" role="status">{correos.length === 0 ? 'Todavía no hay correos registrados.' : `${correos.length} correo(s) registrado(s).`}</p>
        {correos.length > 0 && <ul className="mt-6 space-y-4">
          {correos.map((correo) => <li key={correo.id} className="rounded-xl border border-barro-300 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-barro-900">{correo.oficioFolio}</p>
                <p className="mt-1 break-words text-base font-semibold text-tinta">{correo.asunto}</p>
                <p className="mt-1 break-all text-base text-tinta-suave">Para: {correo.destinatario}</p>
                <p className="mt-1 text-base text-tinta-suave">Fecha: {formatearFechaHora(correo.fecha)}</p>
              </div>
              <div className="space-y-2 text-right">
                <span className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 text-sm font-bold ${correo.estado === 'enviado' ? 'border-emerald-800 bg-emerald-50 text-emerald-900' : 'border-red-800 bg-red-50 text-red-900'}`}>
                  {correo.estado === 'enviado' ? <CheckCircle2 size={17} aria-hidden="true" /> : <AlertCircle size={17} aria-hidden="true" />}
                  {correo.estado === 'enviado' ? 'Enviado' : 'Error'}
                </span>
                {correo.decision && <p className={`text-sm font-bold ${correo.decision === 'aprobado' ? 'text-emerald-800' : 'text-red-800'}`}>{correo.decision === 'aprobado' ? 'Aprobado' : 'Denegado'} · {correo.decisionAt ? formatearFechaHora(correo.decisionAt) : ''}</p>}
              </div>
            </div>
            {correo.errorMotivo && <p className="mt-3 rounded-lg border border-red-800 bg-red-50 px-3 py-2 text-base font-semibold text-red-900">{correo.errorMotivo}</p>}
            <details className="group mt-4">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-2 rounded-lg border border-barro-300 bg-papel-100 px-4 text-base font-semibold text-barro-800 hover:bg-papel-200">
                <ChevronDown aria-hidden="true" size={20} className="transition-transform group-open:rotate-180" /> Ver vista previa del correo
              </summary>
              <iframe srcDoc={correo.cuerpo} title={`Vista previa del oficio ${correo.oficioFolio}`} sandbox="" className="mt-3 h-[26rem] w-full rounded-lg border border-barro-300 bg-white" />
            </details>
          </li>)}
        </ul>}
      </section>
    </div>
  );
}
