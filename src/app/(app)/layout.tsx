import { redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { obtenerUsuario } from '@/lib/session';

export default async function AreaLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect('/login');

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="sr-only rounded-lg bg-barro-800 px-4 py-3 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50"
      >
        Saltar al contenido principal
      </a>
      <SiteHeader usuario={usuario} />
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        {children}
      </main>
      <footer className="border-t border-barro-300 bg-white px-4 py-6 text-center text-sm text-tinta-suave">
        Dirección de Padrón y Licencias · Gobierno Municipal de Tonalá, Jalisco
      </footer>
    </div>
  );
}
