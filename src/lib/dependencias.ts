import { ObjectId, type Filter } from 'mongodb';
import { getDb } from './mongodb';

export interface Dependencia {
  _id: ObjectId;
  nombre: string;
  siglas: string;
  correo: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface DependenciaVista {
  id: string;
  nombre: string;
  siglas: string;
  correo: string;
}

export interface DatosDependencia {
  nombre: string;
  siglas: string;
  correo: string;
}

function aVista(documento: Dependencia): DependenciaVista {
  return {
    id: documento._id.toHexString(),
    nombre: documento.nombre,
    siglas: documento.siglas,
    correo: documento.correo,
  };
}

export async function listarDependencias(): Promise<DependenciaVista[]> {
  const db = await getDb();
  const documentos = await db
    .collection<Dependencia>('dependencias')
    .find()
    .sort({ nombre: 1 })
    .toArray();
  return documentos.map(aVista);
}

export async function guardarDependencia(
  datos: DatosDependencia,
  id?: string,
): Promise<DependenciaVista> {
  const db = await getDb();
  const coleccion = db.collection<Dependencia>('dependencias');
  await coleccion.createIndex({ siglas: 1 }, { unique: true });
  const ahora = new Date().toISOString();
  const siglas = datos.siglas.trim().toUpperCase();

  if (id) {
    const filtro: Filter<Dependencia> = { _id: new ObjectId(id) };
    await coleccion.updateOne(filtro, {
      $set: { ...datos, siglas, actualizadoEn: ahora },
    });
    const actualizada = await coleccion.findOne(filtro);
    if (!actualizada) throw new Error('Dependencia no encontrada.');
    return aVista(actualizada);
  }

  const resultado = await db
    .collection<Omit<Dependencia, '_id'>>('dependencias')
    .insertOne({
      ...datos,
      siglas,
      creadoEn: ahora,
      actualizadoEn: ahora,
    });
  return { id: resultado.insertedId.toHexString(), ...datos, siglas };
}
