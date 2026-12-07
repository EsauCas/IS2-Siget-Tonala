import { NextResponse } from 'next/server';
import { registrarAccion } from '@/lib/bitacora';
import { enviarCorreo } from '@/lib/correo-smtp';
import { registrarCorreo } from '@/lib/correos';
import { actualizarEstadoEnvio, buscarOficios, type ResultadoEnvioOficio } from '@/lib/oficios';
import { crearTokenAprobacion } from '@/lib/oficios-aprobacion';
import { obtenerUsuario } from '@/lib/session';
import { esquemaEnviarOficios } from '@/lib/validaciones';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const usuario = await obtenerUsuario();
  if (!usuario) return NextResponse.json({ error: 'Inicia sesión para continuar.' }, { status: 401 });
  let cuerpo: unknown;
  try { cuerpo = await request.json(); } catch {
    return NextResponse.json({ error: 'No pudimos leer los datos enviados.' }, { status: 400 });
  }
  const resultado = esquemaEnviarOficios.safeParse(cuerpo);
  if (!resultado.success) {
    return NextResponse.json({ error: resultado.error.issues[0]?.message ?? 'No hay oficios para enviar.' }, { status: 400 });
  }
  try {
    const oficios = await buscarOficios(resultado.data.oficioIds);
    if (!oficios.length) return NextResponse.json({ error: 'No encontramos esos oficios.' }, { status: 404 });
    const resultados: ResultadoEnvioOficio[] = [];
    for (const oficio of oficios) {
      let envio: { ok: boolean; error?: string };
      let cuerpoCorreo = oficio.cuerpo;
      try {
        const { url } = await crearTokenAprobacion(oficio._id.toHexString());
        const aprobar = new URL(url); aprobar.searchParams.set('decision', 'aprobado');
        const denegar = new URL(url); denegar.searchParams.set('decision', 'denegado');
        cuerpoCorreo += [
          '<div style="margin:32px 0 12px;padding:22px;border:1px solid #E4D2C3;border-radius:12px;font-family:Arial,sans-serif;">',
          '<h3 style="margin:0 0 8px;color:#6E4029;">Resolución del oficio</h3>',
          '<p style="margin:0 0 18px;color:#49372D;">Seleccione una opción. Se abrirá una página para confirmar la decisión antes de registrarla.</p>',
          `<a href="${aprobar.toString()}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 22px;background:#285B42;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">Aprobar</a>`,
          `<a href="${denegar.toString()}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 22px;background:#9B2929;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">Denegar</a>`,
          '<p style="margin:16px 0 0;font-size:12px;color:#6B625B;">Los enlaces vencen en 7 días y solo permiten registrar una decisión. Abrir el enlace no cambia el estado hasta confirmar.</p>',
          '</div>',
        ].join('');
        envio = await enviarCorreo(oficio.destinatario, oficio.asunto, cuerpoCorreo);
      } catch (error) {
        envio = { ok: false, error: error instanceof Error ? error.message : 'No fue posible preparar los enlaces de aprobación.' };
      }
      const estado = envio.ok ? 'enviado' : 'error';
      const error = envio.ok ? undefined : (envio.error ?? 'Error desconocido al enviar.');
      try {
        const correoId = await registrarCorreo({
          oficioId: oficio._id.toHexString(), oficioFolio: oficio.folio,
          asunto: oficio.asunto, destinatario: oficio.destinatario,
          cuerpo: cuerpoCorreo, estado, errorMotivo: error ?? '',
        });
        await actualizarEstadoEnvio(oficio._id.toHexString(), estado, correoId, error ?? '');
      } catch (errorGuardado) {
        console.error('Error al registrar el correo:', errorGuardado);
      }
      resultados.push({ folio: oficio.folio, destinatario: oficio.destinatario, estado, error });
    }
    const enviados = resultados.filter((item) => item.estado === 'enviado').length;
    await registrarAccion(
      { id: usuario.id, nombre: usuario.nombre }, 'Envió oficios',
      `${enviados} de ${resultados.length} enviados · ${resultados.map((item) => item.folio).join(', ')}`,
    );
    return NextResponse.json({ ok: true, resultados }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Error al procesar el envío de oficios:', error);
    return NextResponse.json({ error: 'No pudimos procesar el envío. Intenta de nuevo.' }, { status: 503 });
  }
}
