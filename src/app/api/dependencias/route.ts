import { NextResponse } from 'next/server';
import { registrarAccion } from '@/lib/bitacora';
import { guardarDependencia } from '@/lib/dependencias';
import { obtenerUsuario } from '@/lib/session';
import { esquemaDependenciaForm } from '@/lib/validaciones';

export async function POST(request: Request) {
  const usuario = await obtenerUsuario();
  if (!usuario) {
    return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  }
  if (usuario.rol !== 'administrador') {
    return NextResponse.json(
      { error: 'Solo el personal de administración puede editar dependencias.' },
      { status: 403 },
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: 'No pudimos leer los datos enviados.' }, { status: 400 });
  }

  const resultado = esquemaDependenciaForm.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: resultado.error.issues[0]?.message ?? 'Revisa los datos capturados.' },
      { status: 400 },
    );
  }

  try {
    const dependencia = await guardarDependencia(resultado.data, resultado.data.id);
    await registrarAccion(
      { id: usuario.id, nombre: usuario.nombre },
      resultado.data.id ? 'Editó una dependencia' : 'Creó una dependencia',
      `${dependencia.siglas} · ${dependencia.nombre} · ${dependencia.correo}`,
    );
    return NextResponse.json({ ok: true, dependencia }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return NextResponse.json(
        { error: 'Ya existe una dependencia con esas siglas. Usa otras siglas.' },
        { status: 409 },
      );
    }
    console.error('Error al guardar la dependencia:', error);
    return NextResponse.json(
      { error: 'No pudimos guardar la dependencia. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
