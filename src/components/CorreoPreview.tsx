'use client';

import { useRef } from 'react';
import { Printer } from 'lucide-react';

interface Props {
  html: string;
  folio: string;
}

export default function CorreoPreview({ html, folio }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const documento = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Oficio ${folio}</title><style>html,body{background:#fff;color:#211810;margin:0;padding:0}body{font-family:Georgia,serif;font-size:12pt;line-height:1.55;padding:24px}@page{size:A4;margin:18mm}@media print{body{padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>${html}</body></html>`;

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
