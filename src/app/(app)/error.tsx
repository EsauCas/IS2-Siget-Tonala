'use client';

import Link from 'next/link';
import { AlertCircle, RotateCcw } from 'lucide-react';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="tarjeta mx-auto max-w-2xl p-6 sm:p-10" role="alert" aria-live="assertive">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-900">
        <AlertCircle aria-hidden="true" size={32} />
      </span>
      <h1 className="mt-5 font-serif text-3xl font-bold text-barro-900">
        No pudimos cargar esta información
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
        Puede ser una falla temporal de conexión. Lo que ya guardaste no se perdió. Intenta de nuevo;
        si el problema continúa, avisa a tu responsable de área.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="boton-primario">
          <RotateCcw aria-hidden="true" size={20} />
          Intentar de nuevo
        </button>
        <Link href="/" className="boton-secundario">
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
