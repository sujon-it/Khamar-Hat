const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_LOCAL_ASSET_RE = /^\/src\/assets\/images\/[A-Za-z0-9_\-]+\.(jpg|jpeg|png|webp)$/;

/**
 * Verifies an image URL is either a safe base64 JPEG/PNG/WebP data URI
 * or a bundled local asset path, preventing javascript: / SVG / HTML injection.
 */
export function isSafeImageUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  if (url.length === 0 || url.length > 350000) return false;
  return SAFE_DATA_IMAGE_RE.test(url) || SAFE_LOCAL_ASSET_RE.test(url);
}

/**
 * Returns a safe image URL or the provided category fallback image.
 */
export function getSafeImageUrl(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  return isSafeImageUrl(url) ? url : fallback;
}

/**
 * Compresses an uploaded image file to a lightweight JPEG data URL
 * so multiple seller photos fit comfortably within Firestore document limits.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 820,
  quality = 0.7
): Promise<string> {
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    throw new Error('শুধুমাত্র JPG, PNG বা WebP ছবি আপলোড করুন।');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('ছবির আকার ১২ MB এর কম হতে হবে।');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়া যায়নি। আবার চেষ্টা করুন।'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('সঠিক ছবি ফাইল নয়।'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ছবি প্রসেস করা যায়নি।'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Iteratively shrink quality if still above 180KB string length
        let q = quality;
        let dataUrl = canvas.toDataURL('image/jpeg', q);
        while (dataUrl.length > 185000 && q > 0.35) {
          q -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', q);
        }
        if (dataUrl.length > 340000) {
          const smallerScale = 0.65;
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = Math.round(targetW * smallerScale);
          smallCanvas.height = Math.round(targetH * smallerScale);
          const sCtx = smallCanvas.getContext('2d');
          if (sCtx) {
            sCtx.fillStyle = '#FFFFFF';
            sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
            sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
            dataUrl = smallCanvas.toDataURL('image/jpeg', 0.6);
          }
        }
        if (!isSafeImageUrl(dataUrl)) {
          reject(new Error('ছবিটি নিরাপদভাবে প্রক্রিয়াকরণ করা যায়নি। অন্য ছবি দিন।'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
