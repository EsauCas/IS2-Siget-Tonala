'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const parametros = useSearchParams();
  const [numeroEmpleado, setNumeroEmpleado] = useState('');
  const [clave, setClave] = useState('');
  const [mostrarClave, setMostrarClave] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const aviso = parametros.get('sesion') === 'cerrada' ? 'Tu sesión se cerró correctamente.' : null;

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);

    try {
      const respuesta = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numeroEmpleado, clave }),
      });
      const datos: { error?: string; ok?: boolean } = await respuesta.json();

      if (!respuesta.ok || !datos.ok) {
        setError(datos.error ?? 'No fue posible iniciar sesión. Intenta de nuevo.');
        return;
      }

      const destino = parametros.get('next');
      const seguro = destino && destino.startsWith('/') && !destino.startsWith('//') ? destino : '/';
      router.replace(seguro);
      router.refresh();
    } catch {
      setError('No fue posible conectar con el servidor. Revisa tu conexión.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="tarjeta w-full max-w-xl p-6 sm:p-10">
      <p className="text-sm font-bold uppercase tracking-widest text-barro-600">Acceso interno</p>
      <h1 className="mt-2 font-serif text-3xl font-bold text-barro-900 sm:text-4xl">
        Iniciar sesión
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-tinta-suave">
        Captura tus credenciales institucionales para consultar el sistema.
      </p>

      {aviso && (
        <p
          role="status"
          className="mt-6 rounded-xl border border-emerald-700 bg-emerald-50 px-4 py-3 text-base font-semibold text-emerald-900"
        >
          {aviso}
        </p>
      )}

      <form onSubmit={enviar} className="mt-8 space-y-6" noValidate>
        <div>
          <label htmlFor="numeroEmpleado" className="etiqueta">
            Número de empleado
          </label>
          <input
            id="numeroEmpleado"
            name="numeroEmpleado"
            className="campo"
            autoComplete="username"
            placeholder="Ejemplo: EMP-001"
            value={numeroEmpleado}
            onChange={(evento) => setNumeroEmpleado(evento.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="clave" className="etiqueta">
            Clave de acceso (8 caracteres)
          </label>
          <div className="relative">
            <input
              id="clave"
              name="clave"
              className="campo pr-16"
              type={mostrarClave ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="8 letras o números"
              value={clave}
              onChange={(evento) => setClave(evento.target.value)}
              aria-describedby={error ? 'error-login' : undefined}
              required
            />
            <button
              type="button"
              onClick={() => setMostrarClave((visible) => !visible)}
              className="absolute right-2 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-barro-700 hover:bg-papel-200"
              aria-label={mostrarClave ? 'Ocultar clave' : 'Mostrar clave'}
            >
              {mostrarClave ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
            </button>
          </div>
        </div>

        <div aria-live="polite">
          {error && (
            <p
              id="error-login"
              className="flex items-start gap-2 rounded-xl border border-red-800 bg-red-50 px-4 py-3 text-base font-semibold text-red-900"
            >
              <AlertCircle aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
              {error}
            </p>
          )}
        </div>

        <button type="submit" className="boton-primario w-full" disabled={enviando}>
          {enviando ? (
            <>
              <Loader2 aria-hidden="true" size={20} className="animate-spin" />
              Verificando…
            </>
          ) : (
            'Entrar al sistema'
          )}
        </button>
      </form>

      <p className="mt-8 border-t border-barro-300 pt-6 text-base leading-relaxed text-tinta-suave">
        Si no tienes credenciales, solicítalas a tu responsable de área.
      </p>
    </div>
  );
}
