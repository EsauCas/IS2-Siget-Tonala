import { createHash, randomBytes } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { registrarDecisionCorreo } from './correos';
import { getDb } from './mongodb';

export type DecisionOficio = 'aprobado' | 'denegado';
interface OficioAprobacion {
  _id: ObjectId; folio: string; dependenciaNombre: string; estado: string;
  approvalTokenHash?: string; approvalExpiresAt?: string;
  decision?: DecisionOficio; decisionAt?: string; decisionReference?: string; observaciones?: string;
}
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function crearTokenAprobacion(oficioId: string): Promise<{ url: string }> {
  const baseUrl = process.env.APP_URL?.trim().replace(/\/$/, '');
  if (!baseUrl) throw new Error('Falta configurar APP_URL para generar enlaces de aprobación.');
  let parsed: URL;
  try { parsed = new URL(baseUrl); } catch { throw new Error('APP_URL no es una URL válida.'); }
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') throw new Error('APP_URL debe utilizar HTTPS.');
  if (!ObjectId.isValid(oficioId)) throw new Error('Identificador de oficio no válido.');
  const token = randomBytes(32).toString('hex');
  const expira = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const db = await getDb();
  const resultado = await db.collection<OficioAprobacion>('oficios').updateOne(
    { _id: new ObjectId(oficioId), estado: { $in: ['pendiente', 'error', 'enviado'] } },
    { $set: { approvalTokenHash: hashToken(token), approvalExpiresAt: expira }, $unset: { decision: '', decisionAt: '', observaciones: '' } },
  );
  if (!resultado.matchedCount) throw new Error('El oficio ya no está disponible para envío.');
  const url = new URL('/respuesta-oficio', parsed);
  url.searchParams.set('token', token);
  return { url: url.toString() };
}

export async function consultarTokenAprobacion(token: string) {
  if (!/^[a-f0-9]{64}$/i.test(token)) return null;
  const db = await getDb();
  const oficio = await db.collection<OficioAprobacion>('oficios').findOne({
    approvalTokenHash: hashToken(token), approvalExpiresAt: { $gt: new Date().toISOString() }, estado: 'enviado',
  });
  return oficio ? { folio: oficio.folio, dependencia: oficio.dependenciaNombre } : null;
}

export async function registrarDecision(token: string, decision: DecisionOficio, observaciones = '') {
  if (!/^[a-f0-9]{64}$/i.test(token)) return { ok: false as const };
  const db = await getDb();
  const ahora = new Date().toISOString();
  const decisionReference = `SIGET-${new Date(ahora).getFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const resultado = await db.collection<OficioAprobacion>('oficios').findOneAndUpdate(
    { approvalTokenHash: hashToken(token), approvalExpiresAt: { $gt: ahora }, estado: 'enviado', decision: { $exists: false } },
    { $set: { estado: decision, decision, decisionAt: ahora, decisionReference, respondidoEn: ahora, observaciones }, $unset: { approvalTokenHash: '', approvalExpiresAt: '' } },
    { returnDocument: 'after' },
  );
  if (!resultado) return { ok: false as const };

  // La decisión principal ya quedó confirmada atómicamente. Un fallo secundario
  // en bitácora/historial no debe hacer que el receptor piense que no se registró.
  try {
    await Promise.all([
      db.collection('bitacora').insertOne({
        actorId: 'externo', actorNombre: resultado.dependenciaNombre || 'Dependencia externa',
        accion: decision === 'aprobado' ? 'Aprobó un oficio' : 'Denegó un oficio',
        detalles: `Oficio ${resultado.folio} · ${decisionReference} · decisión registrada desde enlace de correo${observaciones ? ` · Observaciones: ${observaciones}` : ''}`, creadoEn: ahora,
      }),
      registrarDecisionCorreo(resultado._id.toHexString(), decision, ahora, observaciones, decisionReference),
    ]);
  } catch (error) {
    console.error('La decisión quedó guardada, pero falló la actualización de bitácora/historial:', error);
  }
  return { ok: true as const, folio: resultado.folio, decisionReference };
}
