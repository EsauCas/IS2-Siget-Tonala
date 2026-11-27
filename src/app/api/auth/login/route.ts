import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { compare } from 'bcryptjs';
import { getDb } from '@/lib/mongodb';
import { firmarSesion } from '@/lib/jwt';
import { SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/session-constants';
import { esquemaLogin } from '@/lib/validaciones';
import type { CredencialesUsuario } from '@/lib/types';

const MENSAJE_GENERICO = 'Número de empleado o clave incorrectos.';

export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: 'Revisa los datos capturados.' }, { status: 400 });
  }

  const resultado = esquemaLogin.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: resultado.error.issues[0]?.message ?? 'Revisa los datos capturados.' },
      { status: 400 },
    );
  }

  try {
    const db = await getDb();
    const numeroEmpleado = resultado.data.numeroEmpleado.toUpperCase();
    const usuario = await db
      .collection<CredencialesUsuario>('usuarios')
      .findOne({ numeroEmpleado });

    // Comparamos siempre para no revelar si el usuario existe (tiempo de respuesta similar).
    const hash = usuario?.passwordHash ?? '$2a$12$C6UzMDM.H6dfI/f/IKcEe.6yJd8nM7n3Jj3Y8KZ2lNLOqV0W5uK3i';
    const coincide = await compare(resultado.data.clave, hash);
    if (!usuario || !coincide) {
      return NextResponse.json({ error: MENSAJE_GENERICO }, { status: 401 });
    }

    const token = await firmarSesion({
      id: usuario._id.toHexString(),
      numeroEmpleado: usuario.numeroEmpleado,
      nombre: usuario.nombre,
      rol: usuario.rol,
    });

    const almacen = await cookies();
    almacen.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    });

    return NextResponse.json(
      { ok: true },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return NextResponse.json(
      { error: 'No fue posible conectar con la base de datos. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
