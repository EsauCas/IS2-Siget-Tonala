'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertCircle, Check, Pencil } from 'lucide-react';
import type { DependenciaVista } from '@/lib/dependencias';

interface Props {
  dependencias: DependenciaVista[];
  esAdmin: boolean;
}

export default function DependenciasManager({ dependencias, esAdmin }: Props) {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [siglas, setSiglas] = useState('');
  const [correo, setCorreo] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  function seleccionar(dependencia: DependenciaVista) {
    setEditandoId(dependencia.id);
    setNombre(dependencia.nombre);
    setSiglas(dependencia.siglas);
    setCorreo(dependencia.correo);
    setError(null);
    setAviso(null);
  }

  function limpiar() {
    setEditandoId(null);
    setNombre('');
    setSiglas('');
    setCorreo('');
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardando(true);
    setError(null);
    setAviso(null);

    try {
      const respuesta = await fetch('/api/dependencias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, siglas, correo, id: editandoId ?? undefined }),
      });
      const datos: { error?: string; ok?: boolean } = await respuesta.json();
      if (!respuesta.ok || !datos.ok) {
        setError(datos.error ?? 'No pudimos guardar la dependencia. Intenta de nuevo.');
        return;
      }
      setAviso(editandoId ? 'Dependencia actualizada.' : 'Dependencia agregada.');
      limpiar();
      router.refresh();
    } catch {
      setError('No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="tarjeta p-6 sm:p-8" aria-labelledby="lista-dependencias">
        <h2 id="lista-dependencias" className="font-serif text-2xl font-bold text-barro-900">
          Dependencias registradas
        </h2>
        <p className="mt-2 text-base text-tinta-suave" role="status">
          {dependencias.length === 0
            ? 'Todavía no hay dependencias registradas.'
            : `${dependencias.length} ${dependencias.length === 1 ? 'dependencia disponible' : 'dependencias disponibles'}.`}
        </p>

        {dependencias.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-barro-400 bg-papel-100 px-6 py-10 text-center">
            <p className="text-lg font-semibold text-tinta">La lista está vacía.</p>
            <p className="mt-2 text-base text-tinta-suave">
              {esAdmin
                ? 'Usa el formulario de la derecha para agregar la primera.'
                : 'Pide a administración que agregue las dependencias.'}
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {dependencias.map((dependencia) => (
              <li
                key={dependencia.id}
                className="rounded-xl border border-barro-300 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-barro-900">
                      {dependencia.nombre}
                    </p>
                    <p className="mt-1 text-base text-tinta-suave">
                      Siglas: <strong className="text-tinta">{dependencia.siglas}</strong>
                    </p>
                    <p className="mt-1 break-all text-base text-tinta-suave">
                      Correo: <strong className="text-tinta">{dependencia.correo}</strong>
                    </p>
                  </div>
                  {esAdmin && (
                    <button
                      type="button"
                      onClick={() => seleccionar(dependencia)}
                      className="boton-secundario !min-h-[44px] !px-4 !text-sm"
                    >
                      <Pencil aria-hidden="true" size={17} />
                      Editar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {esAdmin && (
        <section className="tarjeta h-fit p-6 sm:p-8" aria-labelledby="form-dependencia">
          <h2 id="form-dependencia" className="font-serif text-2xl font-bold text-barro-900">
            {editandoId ? 'Editar dependencia' : 'Agregar dependencia'}
          </h2>
          <p className="mt-2 text-base text-tinta-suave">
            Estos datos se usan al generar y enviar los oficios.
          </p>

          <form onSubmit={(evento) => void guardar(evento)} className="mt-6 space-y-5" noValidate>
            <div>
              <label htmlFor="dep-nombre" className="etiqueta">
                Nombre
              </label>
              <input
                id="dep-nombre"
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                className="campo"
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="dep-siglas" className="etiqueta">
                Siglas (para el folio)
              </label>
              <input
                id="dep-siglas"
                value={siglas}
                onChange={(evento) => setSiglas(evento.target.value.toUpperCase())}
                className="campo uppercase"
                placeholder="ECO"
                maxLength={6}
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="dep-correo" className="etiqueta">
                Correo electrónico
              </label>
              <input
                id="dep-correo"
                type="email"
                value={correo}
                onChange={(evento) => setCorreo(evento.target.value)}
                className="campo"
                autoComplete="off"
              />
            </div>

            <div aria-live="polite">
              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
                >
                  <AlertCircle aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
                  {error}
                </p>
              )}
              {aviso && (
                <p className="flex items-center gap-2 rounded-xl border border-emerald-800 bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-900">
                  <Check aria-hidden="true" size={20} />
                  {aviso}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="submit" className="boton-primario" disabled={guardando}>
                {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Agregar dependencia'}
              </button>
              {editandoId && (
                <button type="button" onClick={limpiar} className="boton-secundario">
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
