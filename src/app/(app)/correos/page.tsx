import type { Metadata } from 'next';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';
import { listarCorreos } from '@/lib/correos';
import { formatearFechaHora } from '@/lib/formato';
import CorreoPreview from '@/components/CorreoPreview';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Correos enviados' };

function quitarAccionesDeRespuesta(html: string): string {
  // Los enlaces de aprobación permanecen en el correo real; se ocultan en el archivo de consulta/impresión.
  return html
    .replace(/<div[^>]*>\s*<h3[^>]*>\s*Resolución del oficio[\s\S]*?<\/div>\s*$/i, '')
    .replace(/<div[^>]*>\s*<h3[^>]*>\s*Resoluci[oó]n del oficio[\s\S]*?<\/div>\s*$/i, '');
}

export default async function PaginaCorreos() {
  const correos = await listarCorreos();
  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Bitácoras</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">Correos enviados</h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">Registro de oficios enviados y de las decisiones y observaciones recibidas de cada dependencia.</p>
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
                {correo.decision && <div className="space-y-1"><p className={`text-sm font-bold ${correo.decision === 'aprobado' ? 'text-emerald-800' : 'text-red-800'}`}>{correo.decision === 'aprobado' ? 'Aprobado' : 'Denegado'} · {correo.decisionAt ? formatearFechaHora(correo.decisionAt) : ''}</p>{correo.decisionReference && <p className="text-xs font-semibold text-tinta-suave">ID: {correo.decisionReference}</p>}</div>}
              </div>
            </div>
            {correo.errorMotivo && <p className="mt-3 rounded-lg border border-red-800 bg-red-50 px-3 py-2 text-base font-semibold text-red-900">{correo.errorMotivo}</p>}
            {correo.observaciones && <div className="mt-3 rounded-lg border border-barro-300 bg-papel-100 p-3"><p className="text-sm font-bold text-barro-800">Observaciones de la dependencia</p><p className="mt-1 whitespace-pre-wrap text-sm text-tinta">{correo.observaciones}</p></div>}
            <details className="group mt-4">
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-2 rounded-lg border border-barro-300 bg-papel-100 px-4 text-base font-semibold text-barro-800 hover:bg-papel-200">
                <ChevronDown aria-hidden="true" size={20} className="transition-transform group-open:rotate-180" /> Ver correo enviado
              </summary>
              <CorreoPreview html={quitarAccionesDeRespuesta(correo.cuerpo)} folio={correo.oficioFolio} decision={correo.decision} decisionFecha={correo.decisionAt ? formatearFechaHora(correo.decisionAt) : undefined} decisionReference={correo.decisionReference} observaciones={correo.observaciones} />
            </details>
          </li>)}
        </ul>}
      </section>
    </div>
  );
}
