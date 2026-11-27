import { NextResponse } from 'next/server';
import { registrarAccion } from '@/lib/bitacora';
import { listarDependencias } from '@/lib/dependencias';
import { generarOficios } from '@/lib/oficios';
import { obtenerUsuario } from '@/lib/session';
import { esquemaGenerarOficios } from '@/lib/validaciones';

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

  const resultado = esquemaGenerarOficios.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: resultado.error.issues[0]?.message ?? 'Revisa los datos capturados.' },
      { status: 400 },
    );
  }

  try {
    const { dependenciaIds, solicitudId, ...datos } = resultado.data;
    const disponibles = await listarDependencias();
    const seleccionadas = disponibles.filter((dependencia) => dependenciaIds.includes(dependencia.id));
    if (seleccionadas.length !== dependenciaIds.length) {
      return NextResponse.json(
        { error: 'Una de las dependencias elegidas ya no está disponible. Actualiza la página.' },
        { status: 400 },
      );
    }

    const generados = await generarOficios(datos, seleccionadas, solicitudId);
    await registrarAccion(
      { id: usuario.id, nombre: usuario.nombre },
      'Generó oficios',
      `Solicitud ${generados.solicitudFolio} · ${generados.oficios.map((oficio) => oficio.folio).join(', ')}`,
    );
    return NextResponse.json(
      { ok: true, ...generados },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return NextResponse.json(
        { error: 'Ese folio de solicitud ya está registrado. Captura otro folio.' },
        { status: 409 },
      );
    }
    console.error('Error al generar oficios:', error);
    return NextResponse.json(
      { error: 'No pudimos generar los oficios. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
