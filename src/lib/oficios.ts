import { ObjectId, type Filter } from 'mongodb';
import type { DependenciaVista } from './dependencias';
import { escaparHtml } from './html';
import { getDb } from './mongodb';
import {
  actualizarSolicitud,
  crearSolicitud,
  type DatosSolicitud,
} from './solicitudes';

export type EstadoOficio = 'pendiente' | 'enviado' | 'error' | 'respondido';

export interface Oficio {
  _id: ObjectId;
  folio: string;
  solicitudId: string;
  solicitudFolio: string;
  dependenciaId: string;
  dependenciaNombre: string;
  siglas: string;
  destinatario: string;
  asunto: string;
  cuerpo: string;
  estado: EstadoOficio;
  creadoEn: string;
  enviadoAt: string | null;
  respondidoEn: string | null;
  correoId: string | null;
  errorMotivo: string;
}

export interface OficioVista extends Omit<Oficio, '_id'> {
  id: string;
}

export interface ResultadoEnvioOficio {
  folio: string;
  destinatario: string;
  estado: 'enviado' | 'error';
  error?: string;
}

interface Contador {
  _id: string;
  valor: number;
  creadoEn?: string;
}

function aVista(documento: Oficio): OficioVista {
  const { _id, ...resto } = documento;
  return { ...resto, id: _id.toHexString() };
}

export function cuerpoOficioHtml(
  datos: DatosSolicitud,
  dependencia: DependenciaVista,
  folio: string,
): string {
  const fila = (etiqueta: string, valor: string) =>
    `<tr><td style="padding:8px 12px;border:1px solid #E4D2C3;font-weight:600;">${etiqueta}</td>` +
    `<td style="padding:8px 12px;border:1px solid #E4D2C3;">${escaparHtml(valor)}</td></tr>`;

  return [
    '<div style="font-family:Georgia,serif;color:#2B1B12;font-size:16px;line-height:1.6;">',
    '<p style="color:#6E4029;font-weight:bold;">Dirección de Padrón y Licencias · Tonalá, Jalisco</p>',
    `<h2 style="color:#6E4029;">Oficio ${escaparHtml(folio)}</h2>`,
    `<p>Estimado personal de <strong>${escaparHtml(dependencia.nombre)}</strong>:</p>`,
    '<p>Se remite la siguiente solicitud para su revisión y atención:</p>',
    '<table style="border-collapse:collapse;width:100%;max-width:680px;font-family:Arial,sans-serif;font-size:15px;">',
    fila('Folio de la solicitud', datos.folio),
    fila('Establecimiento', datos.nombreEstablecimiento),
    fila('Giro', datos.giro),
    fila('Domicilio', datos.domicilio),
    fila('Propietario', datos.propietario),
    '</table>',
    '<p style="margin-top:24px;">Atentamente,<br/><strong>Sistema Semáforo PL</strong></p>',
    '</div>',
  ].join('');
}

async function siguienteFolio(siglas: string): Promise<string> {
  const db = await getDb();
  const anio = new Date().getFullYear();
  const documento = await db.collection<Contador>('contadores').findOneAndUpdate(
    { _id: `oficio:${siglas}:${anio}` },
    { $inc: { valor: 1 }, $setOnInsert: { creadoEn: new Date().toISOString() } },
    { upsert: true, returnDocument: 'after' },
  );
  return `${siglas}-${anio}-${documento?.valor ?? 1}`;
}

export async function generarOficios(
  datos: DatosSolicitud,
  dependencias: DependenciaVista[],
  solicitudId?: string,
): Promise<{ solicitudId: string; solicitudFolio: string; oficios: OficioVista[] }> {
  const db = await getDb();
  const coleccion = db.collection<Oficio>('oficios');

  let solicitudFolio: string;
  let idSolicitud: string;
  const pendientes: Oficio[] = [];
  if (solicitudId && ObjectId.isValid(solicitudId)) {
    await actualizarSolicitud(solicitudId, datos);
    idSolicitud = solicitudId;
    solicitudFolio = datos.folio;
    pendientes.push(...(await coleccion.find({ solicitudId, estado: 'pendiente' }).toArray()));
  } else {
    const guardada = await crearSolicitud(datos);
    idSolicitud = guardada.id;
    solicitudFolio = guardada.folio;
  }

  const porDependencia = new Map(pendientes.map((oficio) => [oficio.dependenciaId, oficio]));
  const seleccionadas = new Set(dependencias.map((dependencia) => dependencia.id));
  const creados: Oficio[] = [];

  for (const dependencia of dependencias) {
    const asuntoPorFolio = (folio: string) =>
      `Oficio ${folio} · Solicitud ${solicitudFolio} — ${datos.nombreEstablecimiento}`;
    const existente = porDependencia.get(dependencia.id);

    if (existente) {
      const actualizado: Oficio = {
        ...existente,
        solicitudFolio,
        dependenciaNombre: dependencia.nombre,
        siglas: dependencia.siglas.toUpperCase(),
        destinatario: dependencia.correo,
        asunto: asuntoPorFolio(existente.folio),
        cuerpo: cuerpoOficioHtml(datos, dependencia, existente.folio),
      };
      await coleccion.replaceOne({ _id: existente._id }, actualizado);
      creados.push(actualizado);
      continue;
    }

    const folio = await siguienteFolio(dependencia.siglas.toUpperCase());
    const documento: Omit<Oficio, '_id'> = {
      folio,
      solicitudId: idSolicitud,
      solicitudFolio,
      dependenciaId: dependencia.id,
      dependenciaNombre: dependencia.nombre,
      siglas: dependencia.siglas.toUpperCase(),
      destinatario: dependencia.correo,
      asunto: asuntoPorFolio(folio),
      cuerpo: cuerpoOficioHtml(datos, dependencia, folio),
      estado: 'pendiente',
      creadoEn: new Date().toISOString(),
      enviadoAt: null,
      respondidoEn: null,
      correoId: null,
      errorMotivo: '',
    };
    const resultado = await db
      .collection<Omit<Oficio, '_id'>>('oficios')
      .insertOne(documento);
    creados.push({ ...documento, _id: resultado.insertedId });
  }

  const sobrantes = pendientes
    .filter((oficio) => !seleccionadas.has(oficio.dependenciaId))
    .map((oficio) => oficio._id);
  if (sobrantes.length > 0) {
    await coleccion.deleteMany({ _id: { $in: sobrantes } });
  }

  return {
    solicitudId: idSolicitud,
    solicitudFolio,
    oficios: creados.map(aVista),
  };
}

export async function listarOficios(incluirRespondidos = false): Promise<OficioVista[]> {
  const db = await getDb();
  const filtro: Filter<Oficio> = incluirRespondidos ? {} : { estado: { $ne: 'respondido' } };
  const documentos = await db.collection<Oficio>('oficios').find(filtro).sort({ creadoEn: -1 }).toArray();
  return documentos.map(aVista);
}

export async function buscarOficios(ids: string[]): Promise<Oficio[]> {
  const db = await getDb();
  const objetos = ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  if (objetos.length === 0) return [];
  return db.collection<Oficio>('oficios').find({ _id: { $in: objetos } }).toArray();
}

export async function actualizarEstadoEnvio(
  id: string,
  estado: 'enviado' | 'error',
  correoId: string,
  errorMotivo: string,
): Promise<void> {
  const db = await getDb();
  await db.collection<Oficio>('oficios').updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        estado,
        correoId,
        errorMotivo,
        enviadoAt: estado === 'enviado' ? new Date().toISOString() : null,
      },
    },
  );
}

export async function marcarRespondido(id: string): Promise<boolean> {
  const db = await getDb();
  const resultado = await db.collection<Oficio>('oficios').updateOne(
    { _id: new ObjectId(id), estado: { $ne: 'respondido' } },
    { $set: { estado: 'respondido', respondidoEn: new Date().toISOString() } },
  );
  return resultado.modifiedCount > 0;
}
