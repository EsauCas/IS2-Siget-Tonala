/** Escapa valores antes de insertarlos en el HTML de un correo. */
export function escaparHtml(valor: string): string {
  const entidades: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return valor.replace(/[&<>"']/g, (caracter) => entidades[caracter] ?? caracter);
}
