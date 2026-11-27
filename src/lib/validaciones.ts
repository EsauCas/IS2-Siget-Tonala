import { z } from 'zod';

const esquemaConfianzas = z.object({
  folio: z.number().min(0).max(100),
  nombreEstablecimiento: z.number().min(0).max(100),
  giro: z.number().min(0).max(100),
  domicilio: z.number().min(0).max(100),
  propietario: z.number().min(0).max(100),
});

export const esquemaSolicitud = z.object({
  folio: z
    .string()
    .trim()
    .min(3, 'Escribe el folio (al menos 3 caracteres).')
    .max(40, 'El folio es demasiado largo.')
    .regex(/^[A-Za-z0-9\-\s_]+$/, 'El folio solo puede tener letras, números, guiones y espacios.'),
  nombreEstablecimiento: z.string().trim().min(2, 'Escribe el nombre del establecimiento.').max(120),
  giro: z.string().trim().min(2, 'Escribe el giro.').max(80),
  domicilio: z.string().trim().min(4, 'Escribe el domicilio.').max(160),
  propietario: z.string().trim().min(3, 'Escribe el nombre del propietario.').max(100),
  fuente: z.enum(['ocr', 'manual']),
  confianzas: esquemaConfianzas,
  documento: z.object({
    nombre: z.string().max(200),
    mime: z.string().max(100),
    tamano: z.number().int().nonnegative(),
  }),
});

export const esquemaDependencia = z.object({
  nombre: z.string().trim().min(2, 'Escribe el nombre de la dependencia.').max(100),
  siglas: z
    .string()
    .trim()
    .min(2, 'Las siglas deben tener al menos 2 caracteres.')
    .max(6, 'Las siglas son demasiado largas.')
    .regex(/^[A-Za-z0-9]+$/, 'Las siglas solo pueden tener letras y números.'),
  correo: z.string().trim().email('Escribe un correo electrónico válido.'),
});

export const esquemaDependenciaForm = esquemaDependencia.extend({
  id: z.string().optional(),
});

export const esquemaFestivo = z.object({
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD.')
    .refine((valor) => !Number.isNaN(Date.parse(`${valor}T00:00:00Z`)), 'La fecha no es válida.'),
  accion: z.enum(['agregar', 'quitar']),
});

export const esquemaGenerarOficios = esquemaSolicitud.extend({
  dependenciaIds: z.array(z.string().min(1)).min(1, 'Elige al menos una dependencia.'),
  solicitudId: z.string().optional(),
});

export const esquemaEnviarOficios = z.object({
  oficioIds: z.array(z.string().min(1)).min(1, 'No hay oficios para enviar.'),
});

export const esquemaResponderOficio = z.object({
  oficioId: z.string().min(1, 'Falta el oficio.'),
});

export const esquemaLogin = z.object({
  numeroEmpleado: z
    .string()
    .trim()
    .min(3, 'Escribe tu número de empleado.')
    .max(24, 'El número de empleado es demasiado largo.')
    .regex(/^[A-Za-z0-9-]+$/, 'Usa solo letras, números y guiones.'),
  clave: z
    .string()
    .regex(/^[A-Za-z0-9]{8}$/, 'La clave debe tener exactamente 8 letras o números.'),
});
