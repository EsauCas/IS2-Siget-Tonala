import { NextResponse } from 'next/server';
import { crearSolicitud } from '@/lib/solicitudes';
import { esquemaSolicitud } from '@/lib/validaciones';

export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: 'No pudimos leer los datos enviados.' }, { status: 400 });
  }

  const resultado = esquemaSolicitud.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: resultado.error.issues[0]?.message ?? 'Revisa los datos capturados.' },
      { status: 400 },
    );
  }

  try {
    const guardada = await crearSolicitud(resultado.data);
    return NextResponse.json(
      { ok: true, ...guardada },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { error: 'Ese folio ya está registrado. Revisa el número o captura uno nuevo.' },
        { status: 409 },
      );
    }
    console.error('Error al guardar la solicitud:', error);
    return NextResponse.json(
      { error: 'No pudimos guardar la solicitud. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
