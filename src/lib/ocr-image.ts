/**
 * Preprocesa imágenes de documentos antes de enviarlas a Tesseract.
 * Amplía la imagen y mejora contraste sin aplicar un umbral agresivo
 * que pueda borrar texto tenue, sellos o anotaciones.
 */
export async function prepararImagenOCR(archivo: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(archivo);

  try {
    const escala = Math.min(2.2, 3200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));

    const contexto = canvas.getContext('2d', { willReadFrequently: true });
    if (!contexto) {
      throw new Error('No fue posible preparar la imagen para OCR.');
    }

    contexto.imageSmoothingEnabled = true;
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const imagen = contexto.getImageData(0, 0, canvas.width, canvas.height);
    const pixeles = imagen.data;

    // Escala de grises + contraste moderado. Se conserva el texto gris tenue.
    for (let i = 0; i < pixeles.length; i += 4) {
      const gris = Math.round(
        0.299 * pixeles[i] + 0.587 * pixeles[i + 1] + 0.114 * pixeles[i + 2],
      );
      const contraste = Math.max(0, Math.min(255, (gris - 128) * 1.45 + 128));
      pixeles[i] = contraste;
      pixeles[i + 1] = contraste;
      pixeles[i + 2] = contraste;
      // Mantener el canal alfa original.
    }

    contexto.putImageData(imagen, 0, 0);
    return canvas;
  } finally {
    bitmap.close();
  }
}
