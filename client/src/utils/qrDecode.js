/**
 * Decode a QR payload string from an image File/Blob using canvas + lazily loaded jsQR.
 * @param {File} file
 * @returns {Promise<string|null>}
 */
export const decodeQrFromImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            reject(new Error('Canvas context unavailable'));
            return;
          }
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const { default: jsQR } = await import('jsqr');
          const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });
          resolve(decoded?.data || null);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Could not decode selected image file'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read selected file'));
    reader.readAsDataURL(file);
  });
