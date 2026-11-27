import { NextResponse } from 'next/server';
import { registrarAccion } from '@/lib/bitacora';
import { marcarRespondido } from '@/lib/oficios';
import { obtenerUsuario } from '@/lib/session';
import { esquemaResponderOficio } from '@/lib/validaciones';

export async function POST(request: Request) {
  const usuario = await obtenerUsuario();
  if (!usuario) {
    return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: 'No pudimos leer los datos enviados.' }, { status: 400 });
  }

  const resultado = esquemaResponderOficio.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: 'No pudimos identificar el oficio.' },
      { status: 400 },
    );
  }

  try {
    const respondido = await marcarRespondido(resultado.data.oficioId);
    if (respondido) {
      await registrarAccion(
        { id: usuario.id, nombre: usuario.nombre },
        'Simuló una respuesta',
        `Oficio ${resultado.data.oficioId} marcado como respondido`,
      );
    }
    return NextResponse.json(
      { ok: true, respondido },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Error al simular la respuesta:', error);
    return NextResponse.json(
      { error: 'No pudimos registrar la respuesta. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
