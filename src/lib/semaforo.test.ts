import { describe, expect, it } from 'vitest';
import { calcularDiasHabiles, colorSemaforo } from './semaforo';

describe('calcularDiasHabiles', () => {
  it('no cuenta sábado ni domingo', () => {
    // viernes -> lunes: solo el lunes es hábil
    expect(calcularDiasHabiles('2026-01-02T12:00:00Z', '2026-01-05T12:00:00Z')).toBe(1);
    // lunes -> lunes siguiente: cinco días hábiles
    expect(calcularDiasHabiles('2026-01-05T12:00:00Z', '2026-01-12T12:00:00Z')).toBe(5);
  });

  it('excluye los festivos proporcionados', () => {
    expect(calcularDiasHabiles('2026-01-05T12:00:00Z', '2026-01-12T12:00:00Z', ['2026-01-07'])).toBe(4);
  });

  it('devuelve 0 el mismo día y con fechas inválidas', () => {
    expect(calcularDiasHabiles('2026-01-05T12:00:00Z', '2026-01-05T20:00:00Z')).toBe(0);
    expect(calcularDiasHabiles('no-fecha', '2026-01-05')).toBe(0);
  });
});

describe('colorSemaforo', () => {
  it('respeta los límites 20/21, 29/30 y 37/38', () => {
    expect(colorSemaforo(20)).toBe('verde');
    expect(colorSemaforo(21)).toBe('amarillo');
    expect(colorSemaforo(29)).toBe('amarillo');
    expect(colorSemaforo(30)).toBe('rojo');
    expect(colorSemaforo(37)).toBe('rojo');
    expect(colorSemaforo(38)).toBe('morado');
  });

  it('redondea hacia abajo y nunca devuelve negativos', () => {
    expect(colorSemaforo(20.9)).toBe('verde');
    expect(colorSemaforo(-5)).toBe('verde');
  });

  it('muestra los cuatro colores con los escenarios de demo-data', () => {
    expect([5, 25, 33, 40].map(colorSemaforo)).toEqual(['verde', 'amarillo', 'rojo', 'morado']);
  });
});
