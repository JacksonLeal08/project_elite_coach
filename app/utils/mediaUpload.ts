import { supabase } from './supabase';

const MEDIA_BUCKET = 'student-media';

interface UploadImageOptions {
  folder: string;
  maxDimension?: number;
  quality?: number;
}

/**
 * Compresses an image File to WebP in the browser using an offscreen Canvas.
 * Falls back to the original file data URL if canvas compression is unavailable.
 */
async function compressImageToWebP(
  file: File,
  maxDimension: number,
  quality: number
): Promise<{ blob: Blob; dataUrl: string; extension: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo não é uma imagem válida.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve({
            blob: file,
            dataUrl: String(reader.result || ''),
            extension: file.name.split('.').pop()?.toLowerCase() || 'png',
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = 'image/webp';
        const dataUrl = canvas.toDataURL(mimeType, quality);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, dataUrl, extension: 'webp' });
            } else {
              resolve({ blob: file, dataUrl, extension: 'webp' });
            }
          },
          mimeType,
          quality
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image to WebP and uploads it to Supabase Storage (`student-media`).
 * If the Storage bucket is not yet created, gracefully falls back to the compressed
 * WebP data URL (still ~10-20x smaller than raw Base64 PNG) so uploads never break.
 */
export async function uploadOptimizedImage(
  file: File,
  { folder, maxDimension = 1200, quality = 0.82 }: UploadImageOptions
): Promise<{ url: string; usedStorage: boolean }> {
  const { blob, dataUrl, extension } = await compressImageToWebP(file, maxDimension, quality);
  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '_');
  const filePath = `${safeFolder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${extension}`;

  try {
    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(filePath, blob, {
        contentType: 'image/webp',
        cacheControl: '31536000',
        upsert: false,
      });

    if (!error) {
      const { data: publicData } = supabase.storage
        .from(MEDIA_BUCKET)
        .getPublicUrl(filePath);

      if (publicData?.publicUrl) {
        return { url: publicData.publicUrl, usedStorage: true };
      }
    } else {
      console.warn('Storage upload fallback to compressed WebP:', error.message);
    }
  } catch (err) {
    console.warn('Storage upload exception, using compressed WebP fallback:', err);
  }

  return { url: dataUrl, usedStorage: false };
}
