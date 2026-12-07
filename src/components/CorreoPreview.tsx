'use client';

import { useRef } from 'react';
import { Printer } from 'lucide-react';

interface Props {
  html: string;
  folio: string;
  decision?: 'aprobado' | 'denegado';
  decisionFecha?: string;
  decisionReference?: string;
  observaciones?: string;
}

export default function CorreoPreview({ html, folio, decision, decisionFecha, decisionReference, observaciones }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const escapar = (valor: string) => valor.replace(/[&<>\"']/g, (caracter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' })[caracter] ?? caracter);
  const constancia = decision ? `<section style="page-break-inside:avoid;margin-top:36px;padding:22px;border:2px solid ${decision === 'aprobado' ? '#285B42' : '#9B2929'};border-radius:10px;font-family:Arial,sans-serif;color:#211810"><h2 style="margin:0 0 14px;font-size:18px">CONSTANCIA DE RESOLUCIÓN</h2><p style="font-size:16px;font-weight:bold;color:${decision === 'aprobado' ? '#285B42' : '#9B2929'}">OFICIO ${decision === 'aprobado' ? 'APROBADO' : 'DENEGADO'}</p><p><strong>Folio:</strong> ${escapar(folio)}</p><p><strong>Identificador de resolución:</strong> ${escapar(decisionReference ?? 'No disponible')}</p><p><strong>Fecha de resolución:</strong> ${escapar(decisionFecha ?? 'No disponible')}</p>${observaciones ? `<p><strong>Observaciones de la dependencia:</strong><br><span style="white-space:pre-wrap">${escapar(observaciones)}</span></p>` : '<p><strong>Observaciones:</strong> Sin observaciones.</p>'}<p style="margin-top:18px;font-size:11px;color:#62574f">Constancia generada por el Sistema Semáforo PL. Se incorpora al ejemplar de consulta e impresión; el correo original enviado se conserva sin alteraciones.</p></section>` : '';
  const documento = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Oficio ${escapar(folio)}</title><style>html,body{background:#fff;color:#211810;margin:0;padding:0}body{font-family:Georgia,serif;font-size:12pt;line-height:1.55;padding:24px}@page{size:A4;margin:18mm}@media print{body{padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>${html}${constancia}</body></html>`;

  return (
    <div className="mt-3">
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => iframeRef.current?.contentWindow?.print()} className="boton-secundario min-h-11 text-sm">
          <Printer size={17} aria-hidden="true" /> Imprimir / Guardar como PDF
        </button>
      </div>
      <iframe ref={iframeRef} srcDoc={documento} title={`Vista previa del oficio ${folio}`} sandbox="allow-same-origin allow-modals" className="h-[26rem] w-full rounded-lg border border-barro-300 bg-white" />
    </div>
  );
}
