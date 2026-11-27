export type ColorSemaforo = 'verde' | 'amarillo' | 'rojo' | 'morado';

export const RANGOS_SEMAFORO: { color: ColorSemaforo; etiqueta: string; rango: string }[] = [
  { color: 'verde', etiqueta: 'En tiempo', rango: 'hasta 20 días hábiles' },
  { color: 'amarillo', etiqueta: 'Por vencer', rango: '21 a 29 días hábiles' },
  { color: 'rojo', etiqueta: 'Vencido', rango: '30 a 37 días hábiles' },
  { color: 'morado', etiqueta: 'Crítico', rango: '38 días hábiles o más' },
];

/** Clave YYYY-MM-DD en hora de Tonalá (America/Mexico_City), sin depender del formato de Intl. */
function claveDia(valor: string | Date): string {
  const fecha = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .formatToParts(fecha)
    .filter((parte) => parte.type !== 'literal');
  const mapa = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  const anio = mapa.year;
  const mes = mapa.month;
  const dia = mapa.day;
  if (!anio || !mes || !dia) return '';
  return `${anio}-${mes}-${dia}`;
}

/**
 * Días hábiles transcurridos desde `desde` (excluido) hasta `hasta` (incluido).
 * Excluye sábados, domingos y las fechas YYYY-MM-DD de `festivos`.
 */
export function calcularDiasHabiles(
  desde: string | Date,
  hasta: string | Date,
  festivos: string[] = [],
): number {
  const inicioClave = claveDia(desde);
  const finClave = claveDia(hasta);
  if (!inicioClave || !finClave) return 0;

  const inicio = Date.parse(`${inicioClave}T00:00:00Z`);
  const fin = Date.parse(`${finClave}T00:00:00Z`);
  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin <= inicio) return 0;

  const diasFestivos = new Set(festivos);
  let actual = inicio;
  let total = 0;
  while (actual < fin) {
    actual += 86_400_000;
    const fecha = new Date(actual);
    const diaSemana = fecha.getUTCDay();
    const clave = fecha.toISOString().slice(0, 10);
    if (diaSemana !== 0 && diaSemana !== 6 && !diasFestivos.has(clave)) total += 1;
  }
  return total;
}

export function colorSemaforo(diasHabiles: number): ColorSemaforo {
  const dias = Number.isFinite(diasHabiles) ? Math.max(0, Math.trunc(diasHabiles)) : 0;
  if (dias <= 20) return 'verde';
  if (dias <= 29) return 'amarillo';
  if (dias <= 37) return 'rojo';
  return 'morado';
}
