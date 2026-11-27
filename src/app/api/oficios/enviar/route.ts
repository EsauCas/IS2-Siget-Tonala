import { NextResponse } from 'next/server';
import { registrarAccion } from '@/lib/bitacora';
import { enviarCorreo } from '@/lib/correo-smtp';
import { registrarCorreo } from '@/lib/correos';
import {
  actualizarEstadoEnvio,
  buscarOficios,
  type ResultadoEnvioOficio,
} from '@/lib/oficios';
import { obtenerUsuario } from '@/lib/session';
import { esquemaEnviarOficios } from '@/lib/validaciones';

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

  const resultado = esquemaEnviarOficios.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json(
      { error: resultado.error.issues[0]?.message ?? 'No hay oficios para enviar.' },
      { status: 400 },
    );
  }

  try {
    const oficios = await buscarOficios(resultado.data.oficioIds);
    if (oficios.length === 0) {
      return NextResponse.json({ error: 'No encontramos esos oficios.' }, { status: 404 });
    }

    const resultados: ResultadoEnvioOficio[] = [];
    for (const oficio of oficios) {
      const envio = await enviarCorreo(oficio.destinatario, oficio.asunto, oficio.cuerpo);
      const estado = envio.ok ? 'enviado' : 'error';
      const error = envio.ok ? undefined : (envio.error ?? 'Error desconocido al enviar.');

      try {
        const correoId = await registrarCorreo({
          oficioId: oficio._id.toHexString(),
          oficioFolio: oficio.folio,
          asunto: oficio.asunto,
          destinatario: oficio.destinatario,
          cuerpo: oficio.cuerpo,
          estado,
          errorMotivo: error ?? '',
        });
        await actualizarEstadoEnvio(
          oficio._id.toHexString(),
          estado,
          correoId,
          error ?? '',
        );
      } catch (errorGuardado) {
        console.error('Error al registrar el correo:', errorGuardado);
      }

      resultados.push({
        folio: oficio.folio,
        destinatario: oficio.destinatario,
        estado,
        error,
      });
    }

    const enviados = resultados.filter((item) => item.estado === 'enviado').length;
    await registrarAccion(
      { id: usuario.id, nombre: usuario.nombre },
      'Envió oficios',
      `${enviados} de ${resultados.length} enviados · ${resultados.map((item) => item.folio).join(', ')}`,
    );

    return NextResponse.json(
      { ok: true, resultados },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    console.error('Error al procesar el envío de oficios:', error);
    return NextResponse.json(
      { error: 'No pudimos procesar el envío. Intenta de nuevo.' },
      { status: 503 },
    );
  }
}
