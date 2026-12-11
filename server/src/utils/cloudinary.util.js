const crypto = require('crypto');
const env = require('../config/env');
const AppError = require('./AppError');

const ALLOWED_IMAGE_DATA_URI = /^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i;

/**
 * Generate a Cloudinary SHA-1 API signature from sorted non-empty parameters.
 * @param {Record<string, string | number>} params
 * @param {string} apiSecret
 * @returns {string}
 */
const signCloudinaryParams = (params, apiSecret) => {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
};

/**
 * Upload an image data URL to Cloudinary using signed REST upload (credentials from .env).
 * @param {string} imageDataUrl
 * @returns {Promise<{ url: string, publicId: string, width: number, height: number }>}
 */
const uploadBannerToCloudinary = async (imageDataUrl) => {
  const { cloudName, apiKey, apiSecret, folder } = env.cloudinary;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      'Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured in server/.env',
      503
    );
  }

  if (typeof imageDataUrl !== 'string' || !ALLOWED_IMAGE_DATA_URI.test(imageDataUrl.trim())) {
    throw new AppError(
      'Please upload a valid PNG, JPG, WEBP, GIF, or AVIF image file',
      400
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

  const formData = new FormData();
  formData.append('file', imageDataUrl.trim());
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const result = await response.json();
  if (!response.ok || !result.secure_url) {
    const errMsg = result?.error?.message || 'Cloudinary banner upload failed';
    throw new AppError(errMsg, 502);
  }

  return {
    url: result.secure_url,
    publicId: result.public_id || '',
    width: result.width || 0,
    height: result.height || 0,
  };
};

module.exports = { uploadBannerToCloudinary, signCloudinaryParams };
