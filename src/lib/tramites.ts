import { getDb } from './mongodb';
import { ESTATUS, type EstatusTramite, type Resumen, type Tramite, type TramiteVista } from './types';

function aVista(doc: Tramite): TramiteVista {
  return {
    id: doc._id.toHexString(),
    folio: doc.folio,
    nombreSolicitante: doc.nombreSolicitante,
    tipoTramite: doc.tipoTramite,
    dependencia: doc.dependencia,
    estatus: doc.estatus,
    fechaRegistro: doc.fechaRegistro,
    ultimaActualizacion: doc.ultimaActualizacion,
    observaciones: doc.observaciones,
  };
}

export function esEstatus(valor: string | undefined): valor is EstatusTramite {
  return ESTATUS.some((estatus) => estatus === valor);
}

export async function listarTramites(estatus?: EstatusTramite): Promise<TramiteVista[]> {
  const db = await getDb();
  const docs = await db
    .collection<Tramite>('tramites')
    .find(estatus ? { estatus } : {})
    .sort({ fechaRegistro: -1 })
    .limit(100)
    .toArray();
  return docs.map(aVista);
}

export async function obtenerTramite(folio: string): Promise<TramiteVista | null> {
  const db = await getDb();
  const doc = await db.collection<Tramite>('tramites').findOne({ folio });
  return doc ? aVista(doc) : null;
}

export async function resumenTramites(): Promise<Resumen> {
  const db = await getDb();
  const coleccion = db.collection<Tramite>('tramites');
  const [total, agrupados, recientes] = await Promise.all([
    coleccion.countDocuments(),
    coleccion
      .aggregate<{ _id: EstatusTramite; total: number }>([
        { $group: { _id: '$estatus', total: { $sum: 1 } } },
      ])
      .toArray(),
    coleccion.find().sort({ fechaRegistro: -1 }).limit(5).toArray(),
  ]);

  const porEstatus = Object.fromEntries(ESTATUS.map((estatus) => [estatus, 0])) as Record<
    EstatusTramite,
    number
  >;
  for (const fila of agrupados) {
    if (esEstatus(fila._id)) porEstatus[fila._id] = fila.total;
  }

  return { total, porEstatus, recientes: recientes.map(aVista) };
}
