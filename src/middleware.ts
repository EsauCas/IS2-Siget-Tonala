import { NextResponse, type NextRequest } from 'next/server';
import { leerSesion } from '@/lib/jwt';
import { SESSION_COOKIE } from '@/lib/session-constants';

// Rutas que se pueden usar sin sesión iniciada
const API_PUBLICAS = ['/api/auth/login', '/api/auth/logout'];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // El login y logout de la API deben llegar siempre a su ruta
  if (API_PUBLICAS.includes(pathname)) {
    return NextResponse.next();
  }

  const usuario = await leerSesion(request.cookies.get(SESSION_COOKIE)?.value);

  // Página de login: si ya hay sesión, manda al inicio
  if (pathname === '/login') {
    return usuario ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }

  if (!usuario) {
    // Las APIs responden JSON, no una redirección HTML
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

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
