import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/lib/session-constants';

export async function POST(request: Request) {
  const almacen = await cookies();
  almacen.delete(SESSION_COOKIE);

  const destino = new URL('/login', request.url);
  destino.searchParams.set('sesion', 'cerrada');
  return NextResponse.redirect(destino, { status: 303 });
}
