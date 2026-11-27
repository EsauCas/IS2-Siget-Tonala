import nodemailer from 'nodemailer';

export interface ResultadoEnvio {
  ok: boolean;
  error?: string;
}

/** Envía un oficio por Gmail SMTP. Nunca lanza: la interfaz decide qué mostrar con `ok`. */
export async function enviarCorreo(
  destinatario: string,
  asunto: string,
  cuerpo: string,
): Promise<ResultadoEnvio> {
  const usuario = process.env.GMAIL_USER;
  const contrasena = process.env.GMAIL_APP_PASSWORD;

  if (!usuario || !contrasena) {
    return {
      ok: false,
      error: 'Correo no configurado: faltan GMAIL_USER o GMAIL_APP_PASSWORD en .env.local.',
    };
  }

  try {
    const transportista = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: usuario, pass: contrasena },
    });

    await transportista.sendMail({
      from: `"Semáforo PL · Padrón y Licencias" <${usuario}>`,
      to: destinatario,
      subject: asunto,
      html: cuerpo,
    });

    return { ok: true };
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error('Error al enviar correo por SMTP:', mensaje);
    return { ok: false, error: `No se pudo enviar el correo: ${mensaje}` };
  }
}
