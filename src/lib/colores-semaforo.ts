import type { ColorSemaforo } from './semaforo';

/** Clases literales para los cuatro colores pedidos: verde, amarillo, rojo y morado. */
export const CLASES_SEMAFORO: Record<ColorSemaforo, string> = {
  verde: 'border-green-800 bg-green-50 text-green-900',
  amarillo: 'border-yellow-800 bg-yellow-50 text-yellow-900',
  rojo: 'border-red-800 bg-red-50 text-red-900',
  morado: 'border-purple-800 bg-purple-50 text-purple-900',
};
