import { NextResponse, type NextRequest } from 'next/server';
import { leerSesion } from '@/lib/jwt';
import { SESSION_COOKIE } from '@/lib/session-constants';

const RUTAS_PUBLICAS = ['/api/auth/login', '/api/auth/logout', '/api/oficios/decision'];
const PAGINAS_PUBLICAS = ['/login', '/respuesta-oficio'];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (RUTAS_PUBLICAS.includes(pathname)) return NextResponse.next();

  const usuario = await leerSesion(request.cookies.get(SESSION_COOKIE)?.value);
  if (PAGINAS_PUBLICAS.includes(pathname)) {
    if (pathname === '/login' && usuario) return NextResponse.redirect(new URL('/', request.url));
    return NextResponse.next();
  }
  if (!usuario) {
    if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    const destino = new URL('/login', request.url);
    destino.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(destino);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|tesseract/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|js|wasm|traineddata|gz)$).*)',
  ],
};
