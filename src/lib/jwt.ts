import { SignJWT } from 'jose/jwt/sign';
import { jwtVerify } from 'jose/jwt/verify';
import { SESSION_MAX_AGE } from './session-constants';

export type Rol = 'administrador' | 'capturista';

export interface SessionUser {
  id: string;
  numeroEmpleado: string;
  nombre: string;
  rol: Rol;
}

function claveSecreta(): Uint8Array {
  const secreto = process.env.SESSION_SECRET;
  if (!secreto || secreto.length < 32) {
    throw new Error('SESSION_SECRET debe estar definida y tener al menos 32 caracteres.');
  }
  return new TextEncoder().encode(secreto);
}

export async function firmarSesion(usuario: SessionUser): Promise<string> {
  return new SignJWT({
    numeroEmpleado: usuario.numeroEmpleado,
    nombre: usuario.nombre,
    rol: usuario.rol,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(usuario.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(claveSecreta());
}

interface PayloadSesion {
  sub: string;
  numeroEmpleado: string;
  nombre: string;
  rol: Rol;
}

function esPayloadSesion(valor: unknown): valor is PayloadSesion {
  if (typeof valor !== 'object' || valor === null) return false;
  const dato = valor as Record<string, unknown>;
  return (
    typeof dato.sub === 'string' &&
    typeof dato.numeroEmpleado === 'string' &&
    typeof dato.nombre === 'string' &&
    (dato.rol === 'administrador' || dato.rol === 'capturista')
  );
}

/** Verifica firma, expiración y forma del payload. Compatible con Edge Runtime. */
export async function leerSesion(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, claveSecreta(), { algorithms: ['HS256'] });
    if (!esPayloadSesion(payload)) return null;
    return {
      id: payload.sub,
      numeroEmpleado: payload.numeroEmpleado,
      nombre: payload.nombre,
      rol: payload.rol,
    };
  } catch {
    return null;
  }
}
