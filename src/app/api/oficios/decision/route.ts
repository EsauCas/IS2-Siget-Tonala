import { NextResponse } from 'next/server';
import { registrarDecision } from '@/lib/oficios-aprobacion';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }
  if (typeof body !== 'object' || body === null) {
    return NextResponse.json({ error: 'Faltan los datos de la decisión.' }, { status: 400 });
  }
  const data = body as Record<string, unknown>;
  if (typeof data.token !== 'string' || (data.decision !== 'aprobado' && data.decision !== 'denegado')) {
    return NextResponse.json({ error: 'El enlace o la decisión no son válidos.' }, { status: 400 });
  }
  if (data.observaciones !== undefined && typeof data.observaciones !== 'string') {
    return NextResponse.json({ error: 'Las observaciones no tienen un formato válido.' }, { status: 400 });
  }
  const observaciones = typeof data.observaciones === 'string' ? data.observaciones.trim() : '';
  if (observaciones.length > 2000) {
    return NextResponse.json({ error: 'Las observaciones no pueden superar los 2000 caracteres.' }, { status: 400 });
  }
  try {
    const resultado = await registrarDecision(data.token, data.decision, observaciones);
    if (!resultado.ok) {
      return NextResponse.json(
        { error: 'Este enlace ya fue utilizado, venció o el oficio ya recibió una decisión.' },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true, folio: resultado.folio, decision: data.decision }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Error al registrar decisión de oficio:', error);
    return NextResponse.json({ error: 'No fue posible registrar la decisión. Intenta más tarde.' }, { status: 503 });
  }
}
