import type { Metadata } from 'next';
import RespuestaOficio from '@/components/RespuestaOficio';
import { consultarTokenAprobacion } from '@/lib/oficios-aprobacion';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Revisión de oficio' };

export default async function PaginaRespuestaOficio({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; decision?: string }>;
}) {
  const { token, decision } = await searchParams;
  const oficio = token ? await consultarTokenAprobacion(token) : null;
  const decisionInicial = decision === 'aprobado' || decision === 'denegado' ? decision : null;
  return <RespuestaOficio token={token ?? ''} oficio={oficio} decisionInicial={decisionInicial} />;
}
