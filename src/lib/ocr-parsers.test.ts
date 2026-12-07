import { describe, expect, it } from 'vitest';
import {
  analizarOCR,
  confianzaParaValor,
  esBajaConfianza,
  extraerCampo,
  normalizarFolio,
  type PalabraOCR,
} from './ocr-parsers';

const textoMuestra = `RECEPCION DE DOCUMENTOS
FOLIO: SPL 2O26 OO1
NOMBRE DEL ESTABLECIMIENTO: TAQUERIA LA ESQUINA
GIRO: VENTA DE ALIMENTOS
DOMICILIO:
Av. Juárez 123, Col. Centro
PROPIETARIO: JUAN PEREZ LOPEZ`;

const palabras: PalabraOCR[] = [
  { texto: 'SPL', confianza: 96 },
  { texto: '2O26', confianza: 93 },
  { texto: 'OO1', confianza: 61 },
  { texto: 'TAQUERIA', confianza: 91 },
  { texto: 'LA', confianza: 88 },
  { texto: 'ESQUINA', confianza: 84 },
  { texto: 'VENTA', confianza: 55 },
  { texto: 'ALIMENTOS', confianza: 90 },
  { texto: 'Av.', confianza: 94 },
  { texto: 'Juarez', confianza: 92 },
  { texto: '123,', confianza: 89 },
  { texto: 'Col.', confianza: 86 },
  { texto: 'Centro', confianza: 95 },
  { texto: 'JUAN', confianza: 97 },
  { texto: 'PEREZ', confianza: 94 },
  { texto: 'LOPEZ', confianza: 93 },
];

describe('normalizarFolio', () => {
  it('corrige O/0, I/1, S/5 y espacios internos', () => {
    expect(normalizarFolio('SPL 2O26 OO1')).toBe('SPL2026001');
    expect(normalizarFolio('SLP I234 5')).toBe('SLP12345');
  });

  it('conserva el prefijo de letras y los guiones', () => {
    expect(normalizarFolio('EXP-2026-001')).toBe('EXP-2026-001');
  });
});

describe('extraerCampo', () => {
  it('lee el valor en la misma línea y conserva los acentos', () => {
    expect(extraerCampo(textoMuestra, ['GIRO(\\s+PRINCIPAL)?'])).toBe('VENTA DE ALIMENTOS');
    expect(extraerCampo(textoMuestra, ['PROPIETARIO'])).toBe('JUAN PEREZ LOPEZ');
  });

  it('lee la línea siguiente cuando la etiqueta no trae valor', () => {
    expect(extraerCampo(textoMuestra, ['DOMICILIO'])).toBe('Av. Juárez 123, Col. Centro');
  });

  it('asigna la etiqueta exacta NOMBRE al propietario', () => {
    const texto = `NOMBRE DEL ESTABLECIMIENTO: TORTILLERIA LA ESPERANZA
NOMBRE:
MARIA FERNANDA LOPEZ`;
    const resultado = analizarOCR(texto);
    expect(resultado.campos.nombreEstablecimiento).toBe('TORTILLERIA LA ESPERANZA');
    expect(resultado.campos.propietario).toBe('MARIA FERNANDA LOPEZ');
  });

  it('no confunde NOMBRE DEL ESTABLECIMIENTO con el nombre del propietario', () => {
    const resultado = analizarOCR('NOMBRE DEL ESTABLECIMIENTO: ABARROTES EL SOL');
    expect(resultado.campos.nombreEstablecimiento).toBe('ABARROTES EL SOL');
    expect(resultado.campos.propietario).toBe('');
  });

  it('devuelve cadena vacía si no reconoce el formato', () => {
    expect(extraerCampo('documento sin etiquetas', ['FOLIO'])).toBe('');
  });
});

describe('confianzaParaValor', () => {
  it('promedia la confianza de las palabras encontradas', () => {
    expect(confianzaParaValor('TAQUERIA LA ESQUINA', palabras)).toBe(88);
    expect(confianzaParaValor('VENTA DE ALIMENTOS', palabras)).toBe(73);
  });

  it('aplica la corrección de dígitos al comparar folios', () => {
    expect(confianzaParaValor('SPL 2O26 OO1', palabras, true)).toBe(83);
  });

  it('devuelve 0 si no hay texto o no hay coincidencias', () => {
    expect(confianzaParaValor('', palabras)).toBe(0);
    expect(confianzaParaValor('CAMPO NO DETECTADO', [])).toBe(0);
  });
});

describe('analizarOCR', () => {
  it('precarga los cinco campos y marca los de baja confianza', () => {
    const resultado = analizarOCR(textoMuestra, palabras);
    expect(resultado.campos).toEqual({
      folio: 'SPL2026001',
      nombreEstablecimiento: 'TAQUERIA LA ESQUINA',
      giro: 'VENTA DE ALIMENTOS',
      domicilio: 'Av. Juárez 123, Col. Centro',
      propietario: 'JUAN PEREZ LOPEZ',
    });
    expect(esBajaConfianza(resultado.confianzas.giro)).toBe(true);
    expect(esBajaConfianza(resultado.confianzas.nombreEstablecimiento)).toBe(false);
  });

  it('no bloquea el flujo cuando el OCR no detecta nada', () => {
    const resultado = analizarOCR('texto ilegible', []);
    expect(Object.values(resultado.campos).every((valor) => valor === '')).toBe(true);
    expect(Object.values(resultado.confianzas).every(esBajaConfianza)).toBe(true);
  });
});
