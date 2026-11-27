import type { Metadata } from 'next';
import DependenciasManager from '@/components/DependenciasManager';
import { listarDependencias } from '@/lib/dependencias';
import { obtenerUsuario } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Dependencias' };

export default async function PaginaDependencias() {
  const [dependencias, usuario] = await Promise.all([listarDependencias(), obtenerUsuario()]);
  const esAdmin = usuario?.rol === 'administrador';

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Configuración</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
          Dependencias
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
          Aquí se registran las áreas que reciben los oficios. Las siglas se usan para formar el
          folio consecutivo de cada oficio.
        </p>
      </section>

      {!esAdmin && (
        <p className="rounded-xl border border-barro-300 bg-papel-200 px-4 py-3 text-base font-semibold text-tinta">
          Vista de solo lectura. Solo administración puede agregar o editar dependencias.
        </p>
      )}

      <DependenciasManager dependencias={dependencias} esAdmin={esAdmin} />
    </div>
  );
}
