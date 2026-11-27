import type { ObjectId } from 'mongodb';
import { getDb } from './mongodb';

export interface EntradaBitacora {
  _id: ObjectId;
  actorId: string;
  actorNombre: string;
  accion: string;
  detalles: string;
  creadoEn: string;
}

export interface EntradaVista {
  id: string;
  actorNombre: string;
  accion: string;
  detalles: string;
  creadoEn: string;
}

export async function registrarAccion(
  actor: { id: string; nombre: string },
  accion: string,
  detalles: string,
): Promise<void> {
  const db = await getDb();
  await db.collection<Omit<EntradaBitacora, '_id'>>('bitacora').insertOne({
    actorId: actor.id,
    actorNombre: actor.nombre,
    accion,
    detalles,
    creadoEn: new Date().toISOString(),
  });
}

export async function listarBitacora(limite = 100): Promise<EntradaVista[]> {
  const db = await getDb();
  const entradas = await db
    .collection<EntradaBitacora>('bitacora')
    .find()
    .sort({ creadoEn: -1 })
    .limit(limite)
    .toArray();
  return entradas.map((entrada) => ({
    id: entrada._id.toHexString(),
    actorNombre: entrada.actorNombre,
    accion: entrada.accion,
    detalles: entrada.detalles,
    creadoEn: entrada.creadoEn,
  }));
}
