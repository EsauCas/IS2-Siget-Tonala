import type { ObjectId } from 'mongodb';

export const ESTATUS = ['En recepción', 'En revisión', 'Observado', 'Aprobado', 'Rechazado'] as const;
export type EstatusTramite = (typeof ESTATUS)[number];

export interface CredencialesUsuario {
  _id: ObjectId;
  numeroEmpleado: string;
  nombre: string;
  rol: 'administrador' | 'capturista';
  passwordHash: string;
  creadoEn: string;
}

export interface Tramite {
  _id: ObjectId;
  folio: string;
  nombreSolicitante: string;
  tipoTramite: string;
  dependencia: string;
  estatus: EstatusTramite;
  fechaRegistro: string;
  ultimaActualizacion: string;
  observaciones: string;
}

/** Objeto plano y serializable para pasar de Server Components a Client Components. */
export interface TramiteVista {
  id: string;
  folio: string;
  nombreSolicitante: string;
  tipoTramite: string;
  dependencia: string;
  estatus: EstatusTramite;
  fechaRegistro: string;
  ultimaActualizacion: string;
  observaciones: string;
}

export interface Resumen {
  total: number;
  porEstatus: Record<EstatusTramite, number>;
  recientes: TramiteVista[];
}
