import { NextResponse } from 'next/server';
import { registrarAccion } from '@/lib/bitacora';
import { guardarFestivos, obtenerFestivos } from '@/lib/festivos';
import { obtenerUsuario } from '@/lib/session';
import { esquemaFestivo } from '@/lib/validaciones';

export async function POST(request: Request) {
  const usuario = await obtenerUsuario();
  if (!usuario) {
    return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  }
  if (usuario.rol !== 'administrador') {
    return NextResponse.json(
      { error: 'Solo el personal de administración puede editar los festivos.' },
      { status: 403 },
    );
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: 'No pudimos leer los datos enviados.' }, { status: 400 });
  }

  const resultado = esquemaFestivo.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: resultado.error.issues[0]?.message ?? 'Revisa la fecha capturada.' },
      { status: 400 },
    );
  }

  try {
    const actuales = await obtenerFestivos();
    const { fecha, accion } = resultado.data;
    const fechas =
      accion === 'agregar'
        ? [...actuales, fecha]
        : actuales.filter((valor) => valor !== fecha);
    const guardados = await guardarFestivos(fechas);
    await registrarAccion(
      { id: usuario.id, nombre: usuario.nombre },
      accion === 'agregar' ? 'Agregó un festivo' : 'Quitó un festivo',
      `Fecha ${fecha}`,
    );
    return NextResponse.json({ ok: true, fechas: guardados }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Error al guardar los festivos:', error);
    return NextResponse.json(
      { error: 'No pudimos guardar la fecha. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
