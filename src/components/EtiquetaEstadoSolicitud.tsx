import { AlertCircle, CheckCircle2, Clock3, Eye, FileText, XCircle } from 'lucide-react';
import type { EstadoSolicitud } from '@/lib/solicitudes';

const estilos: Record<EstadoSolicitud, { fondo: string; texto: string; icono: typeof Clock3 }> = {
  Recibida: { fondo: 'bg-papel-200', texto: 'text-tinta', icono: FileText },
  'En revisión': { fondo: 'bg-amber-50', texto: 'text-amber-900', icono: Clock3 },
  Observada: { fondo: 'bg-orange-50', texto: 'text-orange-900', icono: Eye },
  Aprobada: { fondo: 'bg-emerald-50', texto: 'text-emerald-900', icono: CheckCircle2 },
  Rechazada: { fondo: 'bg-red-50', texto: 'text-red-900', icono: XCircle },
};

export default function EtiquetaEstadoSolicitud({ estado }: { estado: EstadoSolicitud }) {
  const { fondo, texto, icono: Icono } = estilos[estado] ?? {
    fondo: 'bg-papel-200',
    texto: 'text-tinta',
    icono: AlertCircle,
  };

  return (
    <span className={`inline-flex min-h-[36px] items-center gap-2 rounded-full px-3 text-sm font-semibold ${fondo} ${texto}`}>
      <Icono aria-hidden="true" size={16} />
      {estado}
    </span>
  );
}
