import type { Metadata } from 'next';
import FestivosEditor from '@/components/FestivosEditor';
import SeguimientoTable, { type FilaSeguimiento } from '@/components/SeguimientoTable';
import { CLASES_SEMAFORO } from '@/lib/colores-semaforo';
import { obtenerFestivos } from '@/lib/festivos';
import { formatearFecha } from '@/lib/formato';
import { listarOficios } from '@/lib/oficios';
import { calcularDiasHabiles, colorSemaforo, RANGOS_SEMAFORO } from '@/lib/semaforo';
import { obtenerUsuario } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Seguimiento' };

export default async function PaginaSeguimiento() {
  const [oficios, festivos, usuario] = await Promise.all([
    listarOficios(),
    obtenerFestivos(),
    obtenerUsuario(),
  ]);
  const ahora = new Date().toISOString();

  const filas: FilaSeguimiento[] = oficios.map((oficio) => {
    // Si el correo falló o está pendiente, se cuenta desde la creación del oficio.
    const dias = calcularDiasHabiles(oficio.enviadoAt ?? oficio.creadoEn, ahora, festivos);
    const color = colorSemaforo(dias);
    return {
      id: oficio.id,
      folio: oficio.folio,
      solicitudFolio: oficio.solicitudFolio,
      dependencia: oficio.dependenciaNombre,
      dias,
      color,
      etiqueta: RANGOS_SEMAFORO.find((rango) => rango.color === color)?.etiqueta ?? 'En tiempo',
    };
  });

  filas.sort((a, b) => b.dias - a.dias);

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-bold uppercase tracking-widest text-barro-700">Seguimiento</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
          Semáforo de oficios
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-tinta-suave">
          El tiempo se mide en días hábiles desde el envío del oficio. Se excluyen sábados, domingos y
          los festivos capturados abajo. Los oficios respondidos ya no aparecen aquí.
        </p>
      </section>

      <section className="tarjeta p-6 sm:p-8" aria-labelledby="leyendas">
        <h2 id="leyendas" className="font-serif text-2xl font-bold text-barro-900">
          Leyendas del semáforo
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RANGOS_SEMAFORO.map(({ color, etiqueta, rango }) => (
            <li key={color}>
              <span
                className={`flex min-h-[52px] flex-col justify-center rounded-xl border-2 px-4 py-2 ${CLASES_SEMAFORO[color]}`}
              >
                <span className="text-base font-bold">{etiqueta}</span>
                <span className="text-sm font-semibold">{rango}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="tarjeta p-6 sm:p-8" aria-labelledby="tabla-seguimiento">
        <h2 id="tabla-seguimiento" className="font-serif text-2xl font-bold text-barro-900">
          Oficios en seguimiento
        </h2>
        <p className="mt-2 text-base text-tinta-suave" role="status">
          {filas.length === 0
            ? 'No hay oficios pendientes de respuesta.'
            : `${filas.length} ${filas.length === 1 ? 'oficio pendiente' : 'oficios pendientes'}.`}
        </p>

        {filas.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-barro-400 bg-papel-100 px-6 py-12 text-center">
            <p className="text-lg font-semibold text-tinta">El semáforo está al día.</p>
            <p className="mt-2 text-base text-tinta-suave">
              Cuando se envíe un oficio aparecerá en esta tabla.
            </p>
          </div>
        ) : (
          <div className="mt-6">
            <SeguimientoTable filas={filas} />
          </div>
        )}
      </section>

      <FestivosEditor fechas={festivos} esAdmin={usuario?.rol === 'administrador'} />

      <p className="text-sm text-tinta-suave">
        Fecha de consulta: {formatearFecha(ahora)}. Los días se cuentan después de la fecha de envío,
        inclusive hasta hoy.
      </p>
    </div>
  );
}
