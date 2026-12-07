/**
 * Parsers puros del OCR. No tienen efectos secundarios ni acceden al DOM:
 * reciben texto (y opcionalmente palabras con confianza) y devuelven campos.
 * Tolerancia a errores típicos de Tesseract: O/0, I/1, S/5 y espacios dentro de folios.
 */

export const CAMPOS = ['folio', 'nombreEstablecimiento', 'giro', 'domicilio', 'propietario'] as const;
export type CampoSolicitud = (typeof CAMPOS)[number];
export type CamposSolicitud = Record<CampoSolicitud, string>;
export type Confianzas = Record<CampoSolicitud, number>;

export interface PalabraOCR {
  texto: string;
  confianza: number;
}

export interface ResultadoOCR {
  campos: CamposSolicitud;
  confianzas: Confianzas;
  texto: string;
}

export const UMBRAL_CONFIANZA = 80;

export function camposVacios(): CamposSolicitud {
  return {
    folio: '',
    nombreEstablecimiento: '',
    giro: '',
    domicilio: '',
    propietario: '',
  };
}

export function confianzasCero(): Confianzas {
  return {
    folio: 0,
    nombreEstablecimiento: 0,
    giro: 0,
    domicilio: 0,
    propietario: 0,
  };
}

export function quitarAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const PREFIJOS_CONOCIDOS = ['SPL', 'SLP', 'EXP', 'SOL', 'FOL', 'TRM', 'LIC', 'PAD'];

function corregirDigitos(valor: string): string {
  return valor
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/S/g, '5')
    .replace(/B/g, '8')
    .replace(/Z/g, '2');
}

export function normalizarFolio(valor: string): string {
  const limpio = quitarAcentos(valor).toUpperCase().replace(/\s+/g, '');
  const prefijoConocido = PREFIJOS_CONOCIDOS.find((prefijo) => limpio.startsWith(prefijo));
  if (prefijoConocido) {
    return prefijoConocido + corregirDigitos(limpio.slice(prefijoConocido.length));
  }
  const coincidencia = /^([A-Z]+)(.*)$/.exec(limpio);
  if (!coincidencia) return corregirDigitos(limpio);
  return coincidencia[1] + corregirDigitos(coincidencia[2]);
}

export function esBajaConfianza(confianza: number): boolean {
  return !Number.isFinite(confianza) || confianza < UMBRAL_CONFIANZA;
}

function tokenizar(valor: string): string[] {
  return quitarAcentos(valor).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
}

/** Confianza media de las palabras del OCR que coinciden con el valor capturado. */
export function confianzaParaValor(
  valor: string,
  palabras: PalabraOCR[] = [],
  esFolio = false,
): number {
  const tokens = tokenizar(valor).map((token) => (esFolio ? normalizarFolio(token) : token));
  if (tokens.length === 0) return 0;

  const indexadas = palabras
    .map((palabra) => {
      const texto = tokenizar(palabra.texto).join('');
      return {
        texto: esFolio ? normalizarFolio(texto) : texto,
        confianza: Math.max(0, Math.min(100, Math.round(palabra.confianza))),
      };
    })
    .filter((palabra) => palabra.texto.length > 0);

  const usadas = new Set<number>();
  const confianzas: number[] = [];
  for (const token of tokens) {
    const indice = indexadas.findIndex(
      (palabra, i) => !usadas.has(i) && (palabra.texto === token || palabra.texto.includes(token)),
    );
    if (indice >= 0) {
      usadas.add(indice);
      confianzas.push(indexadas[indice].confianza);
    }
  }

  if (confianzas.length === 0) return 0;
  return Math.round(confianzas.reduce((suma, valorActual) => suma + valorActual, 0) / confianzas.length);
}

const ETIQUETAS: Record<CampoSolicitud, string[]> = {
  folio: ['FOLIO', 'NUMERO\\s+DE\\s+FOLIO', 'NO\\.?\\s*DE\\s+FOLIO', 'FOL'],
  nombreEstablecimiento: [
    'NOMBRE\\s+DEL\\s+ESTABLECIMIENTO',
    'NOMBRE\\s+DE\\s+LA\\s+EMPRESA',
    'RAZON\\s+SOCIAL',
    'ESTABLECIMIENTO',
    'NEGOCIO',
  ],
  giro: ['GIRO(\\s+PRINCIPAL)?', 'ACTIVIDAD(\\s+COMERCIAL)?'],
  domicilio: ['DOMICILIO', 'DIRECCION(\\s+DEL\\s+ESTABLECIMIENTO)?'],
  propietario: [
    'NOMBRE\\s+DEL\\s+(?:PROPIETARIO|TITULAR|SOLICITANTE)',
    'PROPIETARIO',
    'TITULAR',
    'RESPONSABLE',
    // Algunos formatos oficiales identifican a la persona únicamente como "NOMBRE".
    // Se excluyen las etiquetas del establecimiento para no confundir ambos datos.
    'NOMBRE(?!\\s+(?:DEL\\s+ESTABLECIMIENTO|DE\\s+LA\\s+EMPRESA))',
  ],
};

function patronDe(etiquetas: string[]): RegExp {
  return new RegExp(`^(?:${etiquetas.join('|')})\\s*[:#\\-.]?\\s*(.*)$`, 'i');
}

/** Busca "ETIQUETA: valor" en la misma línea o, si no hay valor, en la línea siguiente. */
export function extraerCampo(texto: string, etiquetas: string[]): string {
  const originales = texto.split(/\r?\n/);
  const normalizadas = originales.map((linea) => quitarAcentos(linea.toUpperCase()));
  const patron = patronDe(etiquetas);

  for (let i = 0; i < normalizadas.length; i++) {
    const coincidencia = patron.exec(normalizadas[i].trim());
    if (!coincidencia) continue;

    // El último grupo siempre es el valor, aunque una etiqueta tenga grupos opcionales.
    const ultimoGrupo = coincidencia[coincidencia.length - 1] ?? '';
    const valorBuscado = ultimoGrupo.trim();
    if (valorBuscado) {
      // quitarAcentos conserva la longitud, así que el índice coincide en la línea original.
      const inicioValor = coincidencia.index + coincidencia[0].length - ultimoGrupo.length;
      return originales[i].trim().slice(inicioValor).trim();
    }

    for (let j = i + 1; j < originales.length; j++) {
      const candidato = originales[j].trim();
      if (!candidato) continue;
      if (patron.test(quitarAcentos(candidato.toUpperCase()).trim())) break;
      return candidato;
    }
  }
  return '';
}

export function analizarOCR(texto: string, palabras: PalabraOCR[] = []): ResultadoOCR {
  const folioCrudo = extraerCampo(texto, ETIQUETAS.folio);
  const nombre = extraerCampo(texto, ETIQUETAS.nombreEstablecimiento);
  const giro = extraerCampo(texto, ETIQUETAS.giro);
  const domicilio = extraerCampo(texto, ETIQUETAS.domicilio);
  const propietario = extraerCampo(texto, ETIQUETAS.propietario);

  return {
    campos: {
      folio: normalizarFolio(folioCrudo),
      nombreEstablecimiento: nombre,
      giro,
      domicilio,
      propietario,
    },
    confianzas: {
      folio: confianzaParaValor(folioCrudo, palabras, true),
      nombreEstablecimiento: confianzaParaValor(nombre, palabras),
      giro: confianzaParaValor(giro, palabras),
      domicilio: confianzaParaValor(domicilio, palabras),
      propietario: confianzaParaValor(propietario, palabras),
    },
    texto,
  };
}
