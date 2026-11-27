'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ClipboardList,
  FileText,
  Gauge,
  HelpCircle,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import type { SessionUser } from '@/lib/jwt';

type Icono = typeof LayoutDashboard;
type Enlace = { href: string; texto: string; icono: Icono };

const enlacesPrincipales: Enlace[] = [
  { href: '/', texto: 'Inicio', icono: LayoutDashboard },
  { href: '/solicitudes', texto: 'Solicitudes', icono: FileText },
  { href: '/seguimiento', texto: 'Seguimiento', icono: Gauge },
  { href: '/correos', texto: 'Correos enviados', icono: Mail },
];

const enlacesMas: Enlace[] = [
  { href: '/dependencias', texto: 'Dependencias', icono: Building2 },
  { href: '/tramites', texto: 'Trámites', icono: ClipboardList },
  { href: '/bitacora', texto: 'Bitácora', icono: History },
  { href: '/ayuda', texto: 'Ayuda', icono: HelpCircle },
];

const gruposMovil: { titulo: string; enlaces: Enlace[] }[] = [
  { titulo: 'Principal', enlaces: enlacesPrincipales },
  { titulo: 'Gestión', enlaces: enlacesMas.slice(0, 2) },
  { titulo: 'Sistema', enlaces: enlacesMas.slice(2) },
];

function inicialesDe(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return partes.slice(0, 2).map((parte) => parte.charAt(0).toUpperCase()).join('') || 'US';
}

function rolLegible(rol: SessionUser['rol']): string {
  return rol === 'administrador' ? 'Administración' : 'Captura';
}

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl pr-1"
      aria-label="Semáforo PL, ir al inicio"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-barro-700 text-white xl:h-11 xl:w-11">
        <Landmark aria-hidden="true" size={24} />
      </span>
      <span className="flex flex-col">
        <span className="font-serif text-lg font-bold leading-tight text-barro-900 xl:text-xl">
          Semáforo PL
        </span>
        <span className="hidden text-xs font-semibold uppercase tracking-wide text-tinta-suave xl:block">
          Padrón y Licencias · Tonalá
        </span>
      </span>
    </Link>
  );
}

/** Mantiene exactamente la acción de cierre de sesión que ya existía en la barra. */
function CerrarSesion({ claseBoton }: { claseBoton: string }) {
  return (
    <form action="/api/auth/logout" method="post">
      <button type="submit" className={claseBoton}>
        <LogOut aria-hidden="true" size={19} />
        Cerrar sesión
      </button>
    </form>
  );
}

export default function Navbar({ usuario }: { usuario: SessionUser }) {
  const ruta = usePathname();
  const [menuAbierto, setMenuAbierto] = useState<'mas' | 'usuario' | null>(null);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [conSombra, setConSombra] = useState(false);

  const areaMenusRef = useRef<HTMLDivElement>(null);
  const botonMasRef = useRef<HTMLButtonElement>(null);
  const botonUsuarioRef = useRef<HTMLButtonElement>(null);
  const botonMovilRef = useRef<HTMLButtonElement>(null);
  const botonCerrarRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const iniciales = inicialesDe(usuario.nombre);
  const rol = rolLegible(usuario.rol);

  function esActivo(href: string): boolean {
    return href === '/' ? ruta === '/' : ruta.startsWith(href);
  }

  function alternarMenu(cual: 'mas' | 'usuario'): void {
    setPanelAbierto(false);
    setMenuAbierto((actual) => (actual === cual ? null : cual));
  }

  useEffect(() => {
    const actualizar = () => setConSombra(window.scrollY > 4);
    actualizar();
    window.addEventListener('scroll', actualizar, { passive: true });
    return () => window.removeEventListener('scroll', actualizar);
  }, []);

  useEffect(() => {
    if (!menuAbierto) return;
    function alHacerClicFuera(evento: PointerEvent) {
      if (!areaMenusRef.current?.contains(evento.target as Node)) setMenuAbierto(null);
    }
    document.addEventListener('pointerdown', alHacerClicFuera);
    return () => document.removeEventListener('pointerdown', alHacerClicFuera);
  }, [menuAbierto]);

  useEffect(() => {
    function alPresionarEscape(evento: KeyboardEvent) {
      if (evento.key !== 'Escape') return;
      if (panelAbierto) {
        setPanelAbierto(false);
        botonMovilRef.current?.focus();
      } else if (menuAbierto) {
        const disparador = menuAbierto === 'mas' ? botonMasRef.current : botonUsuarioRef.current;
        setMenuAbierto(null);
        disparador?.focus();
      }
    }
    document.addEventListener('keydown', alPresionarEscape);
    return () => document.removeEventListener('keydown', alPresionarEscape);
  }, [menuAbierto, panelAbierto]);

  useEffect(() => {
    setMenuAbierto(null);
    setPanelAbierto(false);
  }, [ruta]);

  useEffect(() => {
    if (!panelAbierto) return;
    const desbordamientoAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    botonCerrarRef.current?.focus();

    function mantenerFocoEnPanel(evento: KeyboardEvent) {
      if (evento.key !== 'Tab') return;
      const enfoques = panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!enfoques || enfoques.length === 0) return;
      const primero = enfoques[0];
      const ultimo = enfoques[enfoques.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener('keydown', mantenerFocoEnPanel);
    return () => {
      document.removeEventListener('keydown', mantenerFocoEnPanel);
      document.body.style.overflow = desbordamientoAnterior;
    };
  }, [panelAbierto]);

  const claseEnlaceEscritorio = (activo: boolean) =>
    `inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2.5 text-sm font-semibold transition-colors xl:min-h-[52px] xl:px-3.5 xl:text-base ${
      activo ? 'bg-papel-200 text-barro-900' : 'text-tinta-suave hover:bg-papel-200 hover:text-barro-900'
    }`;

  const claseEnlaceMovil = (activo: boolean) =>
    `flex min-h-[52px] items-center gap-3 rounded-xl px-4 text-lg font-semibold transition-colors ${
      activo ? 'bg-papel-200 text-barro-900' : 'text-tinta-suave hover:bg-papel-200 hover:text-barro-900'
    }`;

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b border-barro-300 bg-white transition-shadow ${
          conSombra ? 'shadow-[0_6px_18px_rgba(63,35,24,0.10)]' : ''
        }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-2 px-4 sm:px-6 xl:gap-4 xl:px-8">
          <Logo />

          <nav aria-label="Navegación principal" className="hidden min-w-0 flex-1 justify-center lg:flex">
            <ul className="flex items-center gap-0.5 xl:gap-1">
              {enlacesPrincipales.map(({ href, texto, icono: Icono }) => {
                const activo = esActivo(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={activo ? 'page' : undefined}
                      className={claseEnlaceEscritorio(activo)}
                    >
                      <Icono aria-hidden="true" size={18} className="hidden 2xl:block" />
                      {texto}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div ref={areaMenusRef} className="ml-auto hidden shrink-0 items-center gap-1 lg:flex xl:gap-2">
            <Link
              href="/solicitudes/nueva"
              className="boton-primario min-h-[44px] px-3 text-sm xl:min-h-[52px] xl:px-5 xl:text-base"
            >
              <Plus aria-hidden="true" size={19} />
              <span className="xl:hidden">Nueva</span>
              <span className="hidden xl:inline">Nueva solicitud</span>
            </Link>

            <div className="relative">
              <button
                ref={botonMasRef}
                type="button"
                aria-haspopup="true"
                aria-expanded={menuAbierto === 'mas'}
                aria-controls="menu-mas"
                onClick={() => alternarMenu('mas')}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 text-sm font-semibold text-barro-800 transition-colors hover:bg-papel-200 xl:min-h-[52px] xl:px-3 xl:text-base"
              >
                Más
                <ChevronDown aria-hidden="true" size={16} />
              </button>
              <div
                id="menu-mas"
                hidden={menuAbierto !== 'mas'}
                className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-barro-300 bg-white p-2 shadow-tarjeta"
              >
                <ul>
                  {enlacesMas.map(({ href, texto, icono: Icono }) => {
                    const activo = esActivo(href);
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={activo ? 'page' : undefined}
                          className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors xl:text-base ${
                            activo
                              ? 'bg-papel-200 text-barro-900'
                              : 'text-tinta-suave hover:bg-papel-200 hover:text-barro-900'
                          }`}
                        >
                          <Icono aria-hidden="true" size={19} className="shrink-0 text-barro-700" />
                          {texto}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="relative">
              <button
                ref={botonUsuarioRef}
                type="button"
                aria-label={`Menú de usuario de ${usuario.nombre}`}
                aria-haspopup="true"
                aria-expanded={menuAbierto === 'usuario'}
                aria-controls="menu-usuario"
                onClick={() => alternarMenu('usuario')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-barro-700 text-sm font-bold text-white transition-colors hover:bg-barro-800 xl:h-[52px] xl:w-[52px] xl:text-base"
              >
                {iniciales}
              </button>
              <div
                id="menu-usuario"
                hidden={menuAbierto !== 'usuario'}
                className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-barro-300 bg-white shadow-tarjeta"
              >
                <div className="border-b border-barro-300 px-4 py-3">
                  <p className="text-base font-bold text-barro-900">{usuario.nombre}</p>
                  <p className="mt-1 text-sm text-tinta-suave">{rol}</p>
                </div>
                <div className="p-2">
                  <CerrarSesion
                    claseBoton="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-base font-semibold text-barro-800 transition-colors hover:bg-papel-200"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            ref={botonMovilRef}
            type="button"
            aria-label="Abrir menú de navegación"
            aria-haspopup="true"
            aria-expanded={panelAbierto}
            aria-controls={panelAbierto ? 'panel-movil' : undefined}
            onClick={() => {
              setMenuAbierto(null);
              setPanelAbierto(true);
            }}
            className="ml-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-barro-400 text-barro-800 transition-colors hover:bg-papel-200 lg:hidden"
          >
            <Menu aria-hidden="true" size={24} />
          </button>
        </div>
      </header>

      {panelAbierto && (
        <div
          ref={panelRef}
          id="panel-movil"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white lg:hidden"
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-barro-300 px-4 sm:px-6">
            <Logo onClick={() => setPanelAbierto(false)} />
            <button
              ref={botonCerrarRef}
              type="button"
              aria-label="Cerrar menú de navegación"
              onClick={() => {
                setPanelAbierto(false);
                botonMovilRef.current?.focus();
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-barro-400 text-barro-800 transition-colors hover:bg-papel-200"
            >
              <X aria-hidden="true" size={24} />
            </button>
          </div>

          <nav aria-label="Navegación móvil" className="flex-1 px-4 py-6 sm:px-6">
            <Link
              href="/solicitudes/nueva"
              className="boton-primario w-full"
              onClick={() => setPanelAbierto(false)}
            >
              <Plus aria-hidden="true" size={20} />
              Nueva solicitud
            </Link>

            {gruposMovil.map(({ titulo, enlaces }) => (
              <section key={titulo} className="mt-8">
                <h2 className="text-sm font-bold uppercase tracking-widest text-barro-700">{titulo}</h2>
                <ul className="mt-3 space-y-1">
                  {enlaces.map(({ href, texto, icono: Icono }) => {
                    const activo = esActivo(href);
                    return (
                      <li key={href}>
                        <Link
                          href={href}
                          aria-current={activo ? 'page' : undefined}
                          onClick={() => setPanelAbierto(false)}
                          className={claseEnlaceMovil(activo)}
                        >
                          <Icono aria-hidden="true" size={20} className="shrink-0 text-barro-700" />
                          {texto}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </nav>

          <div className="border-t border-barro-300 px-4 py-6 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-barro-700 text-base font-bold text-white">
                {iniciales}
              </span>
              <span>
                <span className="block text-lg font-bold text-barro-900">{usuario.nombre}</span>
                <span className="block text-base text-tinta-suave">{rol}</span>
              </span>
            </div>
            <div className="mt-5">
              <CerrarSesion claseBoton="boton-secundario w-full" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
