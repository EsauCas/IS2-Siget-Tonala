import type { ObjectId } from 'mongodb';
import { getDb } from './mongodb';

export type EstadoCorreo = 'enviado' | 'error';
export interface Correo {
  _id: ObjectId;
  oficioId: string;
  oficioFolio: string;
  asunto: string;
  destinatario: string;
  cuerpo: string;
  fecha: string;
  estado: EstadoCorreo;
  errorMotivo: string;
  decision?: 'aprobado' | 'denegado';
  decisionAt?: string;
  decisionReference?: string;
  observaciones?: string;
}
export interface CorreoVista extends Omit<Correo, '_id'> { id: string; }
export interface DatosCorreo {
  oficioId: string; oficioFolio: string; asunto: string; destinatario: string;
  cuerpo: string; estado: EstadoCorreo; errorMotivo: string;
}

export async function registrarCorreo(datos: DatosCorreo): Promise<string> {
  const db = await getDb();
  const resultado = await db.collection<Omit<Correo, '_id'>>('correos').insertOne({
    ...datos, fecha: new Date().toISOString(),
  });
  return resultado.insertedId.toHexString();
}

export async function registrarDecisionCorreo(oficioId: string, decision: 'aprobado' | 'denegado', decisionAt: string, observaciones = '', decisionReference = ''): Promise<void> {
  const db = await getDb();
  await db.collection<Correo>('correos').updateMany({ oficioId }, { $set: { decision, decisionAt, decisionReference, observaciones } });
}

export async function listarCorreos(limite = 100): Promise<CorreoVista[]> {
  const db = await getDb();
  const correos = await db.collection<Correo>('correos').find().sort({ fecha: -1 }).limit(limite).toArray();
  return correos.map(({ _id, ...resto }) => ({ ...resto, id: _id.toHexString() }));
}
