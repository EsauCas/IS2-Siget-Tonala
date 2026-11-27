import { getDb } from './mongodb';

type ConfiguracionFestivos = { _id: string; fechas: string[] };

const CLAVE = 'festivos';

export async function obtenerFestivos(): Promise<string[]> {
  const db = await getDb();
  const documento = await db.collection<ConfiguracionFestivos>('configuracion').findOne({ _id: CLAVE });
  return documento?.fechas ?? [];
}

export async function guardarFestivos(fechas: string[]): Promise<string[]> {
  const db = await getDb();
  const unicos = [...new Set(fechas)].sort();
  await db
    .collection<ConfiguracionFestivos>('configuracion')
    .updateOne({ _id: CLAVE }, { $set: { fechas: unicos } }, { upsert: true });
  return unicos;
}
