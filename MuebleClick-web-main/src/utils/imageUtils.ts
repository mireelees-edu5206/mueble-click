/**
 * Reduce y comprime una imagen antes de convertirla a data URI base64.
 * Así evitamos payloads enormes al guardar productos/mueblerías.
 * @param file Archivo original (File)
 * @param maxDim Lado máximo del resultado en pixeles (mantiene aspect ratio)
 * @param quality Calidad JPEG (0–1)
 */
export const compressImageToDataUrl = (
  file: File,
  maxDim = 1200,
  quality = 0.75,
): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('No se pudo crear canvas'));
        ctx.drawImage(img, 0, 0, width, height);
        // Siempre exportamos como JPEG para que pese menos (PNG sin compresión pesa mucho)
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
