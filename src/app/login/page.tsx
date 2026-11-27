import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ClipboardList, Eye, Landmark, ShieldCheck } from 'lucide-react';
import LoginForm from './LoginForm';

export const metadata: Metadata = { title: 'Iniciar sesión' };

const puntos = [
  { icono: ClipboardList, texto: 'Consulta el estado de los trámites en un solo lugar.' },
  { icono: Eye, texto: 'Identifica de un vistazo lo que requiere atención.' },
  { icono: ShieldCheck, texto: 'Acceso reservado al personal de la Dirección.' },
];

export default function PaginaLogin() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-barro-800 px-10 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full border-[36px] border-barro-700/60"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full border-[28px] border-barro-600/40"
        />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-barro-800">
            <Landmark aria-hidden="true" size={26} />
          </span>
          <div>
            <p className="font-serif text-2xl font-bold">Semáforo PL</p>
            <p className="text-sm uppercase tracking-widest text-barro-300">Tonalá, Jalisco</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-sm font-bold uppercase tracking-widest text-barro-300">
            Dirección de Padrón y Licencias
          </p>
          <h2 className="mt-4 font-serif text-4xl font-bold leading-tight xl:text-5xl">
            Seguimiento claro para una atención puntual.
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-barro-200">
            Una herramienta de trabajo para dar continuidad a cada trámite y mantener informada a la
            ciudadanía.
          </p>
          <ul className="mt-10 space-y-4">
            {puntos.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-start gap-3 text-lg leading-relaxed">
                <Icono aria-hidden="true" size={24} className="mt-0.5 shrink-0 text-barro-300" />
                {texto}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-sm text-barro-300">
          Uso interno · Gobierno Municipal de Tonalá
        </p>
      </section>

      <section className="flex items-center justify-center bg-papel-100 px-4 py-10 sm:px-8">
        <Suspense
          fallback={
            <div className="tarjeta w-full max-w-xl p-10 text-lg text-tinta-suave" role="status">
              Preparando el formulario…
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
