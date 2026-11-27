'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertCircle, CalendarPlus, Check, Trash2 } from 'lucide-react';

interface Props {
  fechas: string[];
  esAdmin: boolean;
}

export default function FestivosEditor({ fechas, esAdmin }: Props) {
  const router = useRouter();
  const [fecha, setFecha] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  async function cambiar(accion: 'agregar' | 'quitar', valor: string) {
    setGuardando(true);
    setError(null);
    setAviso(null);
    try {
      const respuesta = await fetch('/api/festivos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: valor, accion }),
      });
      const datos: { error?: string; ok?: boolean } = await respuesta.json();
      if (!respuesta.ok || !datos.ok) {
        setError(datos.error ?? 'No pudimos guardar la fecha. Intenta de nuevo.');
        return;
      }
      setAviso(accion === 'agregar' ? 'Fecha agregada.' : 'Fecha quitada.');
      if (accion === 'agregar') setFecha('');
      router.refresh();
    } catch {
      setError('No pudimos conectar con el servidor. Intenta de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  function agregar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (fecha) void cambiar('agregar', fecha);
  }

  return (
    <section className="tarjeta p-6 sm:p-8" aria-labelledby="festivos">
      <h2 id="festivos" className="font-serif text-2xl font-bold text-barro-900">
        Días festivos
      </h2>
      <p className="mt-2 text-base leading-relaxed text-tinta-suave">
        Estas fechas no se cuentan como días hábiles en el semáforo. Solo aparecen sábados y domingos
        si se capturan aquí, pero el cálculo ya los excluye siempre.
      </p>

      {esAdmin && (
        <form onSubmit={agregar} className="mt-6 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="fecha-festivo" className="etiqueta">
              Fecha (AAAA-MM-DD)
            </label>
            <input
              id="fecha-festivo"
              type="date"
              value={fecha}
              onChange={(evento) => setFecha(evento.target.value)}
              className="campo"
              required
            />
          </div>
          <button type="submit" className="boton-primario" disabled={guardando || !fecha}>
            <CalendarPlus aria-hidden="true" size={20} />
            Agregar
          </button>
        </form>
      )}

      <div aria-live="polite">
        {error && (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
          >
            <AlertCircle aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}
        {aviso && (
          <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-800 bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-900">
            <Check aria-hidden="true" size={20} />
            {aviso}
          </p>
        )}
      </div>

      {fechas.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-barro-400 bg-papel-100 px-4 py-8 text-center text-base text-tinta-suave">
          No hay fechas festivas capturadas.
        </p>
      ) : (
        <ul className="mt-6 flex flex-wrap gap-3">
          {fechas.map((valor) => (
            <li
              key={valor}
              className="flex min-h-[52px] items-center gap-3 rounded-xl border border-barro-300 bg-white px-4"
            >
              <span className="text-base font-semibold text-tinta">{valor}</span>
              {esAdmin && (
                <button
                  type="button"
                  onClick={() => void cambiar('quitar', valor)}
                  disabled={guardando}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-sm font-semibold text-red-900 hover:bg-red-50"
                  aria-label={`Quitar festivo ${valor}`}
                >
                  <Trash2 aria-hidden="true" size={17} />
                  Quitar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
