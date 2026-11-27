import { ObjectId, type Filter } from 'mongodb';
import { getDb } from './mongodb';
import { CAMPOS, type Confianzas } from './ocr-parsers';

export const ESTADOS_SOLICITUD = [
  'Recibida',
  'En revisión',
  'Observada',
  'Aprobada',
  'Rechazada',
] as const;
export type EstadoSolicitud = (typeof ESTADOS_SOLICITUD)[number];

export interface DatosSolicitud {
  folio: string;
  nombreEstablecimiento: string;
  giro: string;
  domicilio: string;
  propietario: string;
  fuente: 'ocr' | 'manual';
  confianzas: Confianzas;
  documento: { nombre: string; mime: string; tamano: number };
}

export interface Solicitud extends DatosSolicitud {
  _id: ObjectId;
  estado: EstadoSolicitud;
  creadoEn: string;
  actualizadoEn: string;
}

export interface SolicitudVista extends Omit<DatosSolicitud, 'confianzas'> {
  id: string;
  estado: EstadoSolicitud;
  creadoEn: string;
  camposPorValidar: number;
}

export function esEstadoSolicitud(valor: string | undefined): valor is EstadoSolicitud {
  return ESTADOS_SOLICITUD.some((estado) => estado === valor);
}

/** Evita que la búsqueda del usuario se interprete como expresión regular. */
export function escaparRegex(valor: string): string {
  return valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function aVista(documento: Solicitud): SolicitudVista {
  const camposPorValidar = CAMPOS.filter(
    (campo) => documento.confianzas[campo] < 80 || !documento[campo],
  ).length;
  const { _id, confianzas, ...resto } = documento;
  void confianzas;
  return { ...resto, id: _id.toHexString(), camposPorValidar };
}

export async function listarSolicitudes(
  busqueda?: string,
  estado?: EstadoSolicitud,
): Promise<SolicitudVista[]> {
  const db = await getDb();
  const filtro: Filter<Solicitud> = {};
  if (busqueda) filtro.folio = { $regex: escaparRegex(busqueda), $options: 'i' };
  if (estado) filtro.estado = estado;

  const documentos = await db
    .collection<Solicitud>('solicitudes')
    .find(filtro)
    .sort({ creadoEn: -1 })
    .limit(200)
    .toArray();
  return documentos.map(aVista);
}

export async function actualizarSolicitud(id: string, datos: DatosSolicitud): Promise<void> {
  const db = await getDb();
  await db.collection<Omit<Solicitud, '_id'>>('solicitudes').updateOne(
    { _id: new ObjectId(id) },
    { $set: { ...datos, actualizadoEn: new Date().toISOString() } },
  );
}

export async function crearSolicitud(
  datos: DatosSolicitud,
): Promise<{ id: string; folio: string }> {
  const db = await getDb();
  const coleccion = db.collection<Omit<Solicitud, '_id'>>('solicitudes');
  await coleccion.createIndex({ folio: 1 }, { unique: true });

  const ahora = new Date().toISOString();
  const resultado = await coleccion.insertOne({
    ...datos,
    estado: 'Recibida',
    creadoEn: ahora,
    actualizadoEn: ahora,
  });
  return { id: resultado.insertedId.toHexString(), folio: datos.folio };
}
