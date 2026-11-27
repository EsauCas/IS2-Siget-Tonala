import Link from 'next/link';

export default function NoEncontrado() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-papel-100 px-4">
      <section className="tarjeta max-w-xl p-8 text-center sm:p-12">
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Página no encontrada</p>
        <h1 className="mt-3 font-serif text-3xl font-bold text-barro-900">
          No encontramos lo que buscas
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
          Es posible que el enlace haya cambiado o que el folio no exista.
        </p>
        <Link href="/" className="boton-primario mt-8">
          Ir al inicio
        </Link>
      </section>
    </main>
  );
}
