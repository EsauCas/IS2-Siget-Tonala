import { NextResponse } from 'next/server';

// La simulación por ID quedó deshabilitada: las respuestas solo se registran
// mediante el enlace de autorización de un solo uso enviado a la dependencia.
export async function POST() {
  return NextResponse.json(
    { error: 'La respuesta simulada fue deshabilitada. La dependencia debe decidir desde el enlace de su correo.' },
    { status: 410 },
  );
}
