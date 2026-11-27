import { cookies } from 'next/headers';
import { leerSesion, type SessionUser } from './jwt';
import { SESSION_COOKIE } from './session-constants';

/** Segunda capa de protección además del middleware; útil en Server Components. */
export async function obtenerUsuario(): Promise<SessionUser | null> {
  const almacen = await cookies();
  return leerSesion(almacen.get(SESSION_COOKIE)?.value);
}
