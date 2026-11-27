import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Ayuda' };

const pasos = [
  ['Iniciar sesión', 'Captura tu número de empleado y tu clave de 8 caracteres.'],
  ['Revisar el panel', 'En Inicio verás el total de trámites y los más recientes.'],
  ['Consultar un expediente', 'En Trámites elige un estado y abre el folio que necesitas.'],
  ['Cerrar sesión', 'Usa el botón Cerrar sesión al terminar, especialmente en equipos compartidos.'],
];

export default function PaginaAyuda() {
  return (
    <div className="max-w-3xl space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Guía rápida</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">Ayuda</h1>
        <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
          Estas instrucciones describen el uso de la herramienta. No sustituyen disposiciones
          oficiales ni definen requisitos de los trámites.
        </p>
      </section>

      <section className="tarjeta p-6 sm:p-10" aria-labelledby="pasos">
        <h2 id="pasos" className="font-serif text-2xl font-bold text-barro-900">
          Cómo usar Semáforo PL
        </h2>
        <ol className="mt-6 space-y-6">
          {pasos.map(([titulo, descripcion], indice) => (
            <li key={titulo} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-barro-700 font-bold text-white"
              >
                {indice + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold text-tinta">{titulo}</h3>
                <p className="mt-1 text-base leading-relaxed text-tinta-suave">{descripcion}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="tarjeta p-6 sm:p-10">
        <h2 className="font-serif text-2xl font-bold text-barro-900">Estado de los trámites</h2>
        <p className="mt-3 text-base leading-relaxed text-tinta-suave">
          Cada etiqueta incluye texto, no solo color, para que puedas identificarla aunque no se
          distingan los tonos. Si un expediente marca «Observado», revisa el apartado de
          observaciones en su detalle.
        </p>
      </section>
    </div>
  );
}
