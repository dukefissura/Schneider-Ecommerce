const { v2: cloudinary } = require('cloudinary');
const logger = require('../utils/logger');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Allowed image MIME types (whitelist)
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
]);

exports.uploadImage = async (req, res) => {
  try {
    const { imageData } = req.body;

    if (!imageData) {
      return res.status(400).json({ message: 'Image data is required' });
    }

    // Validar tamanho máximo de Base64 (~6.7MB = 5MB de imagem)
    const MAX_BASE64_SIZE = 7 * 1024 * 1024;
    if (imageData.length > MAX_BASE64_SIZE) {
      return res.status(400).json({ message: 'Image too large. Maximum size: 5MB' });
    }

    // Extract and validate MIME type from data URI prefix
    const mimeMatch = imageData.match(/^data:(image\/[a-z]+);base64,/);
    if (!mimeMatch) {
      return res.status(400).json({ message: 'Invalid image format. Must be a base64 data URI.' });
    }

    const mimeType = mimeMatch[1];
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({ message: 'Unsupported image type. Allowed: JPEG, PNG, GIF, WEBP.' });
    }

    // Upload direto para Cloudinary usando o data URI
    const result = await cloudinary.uploader.upload(imageData, {
      folder: 'ferragem-schneider/products',
      resource_type: 'image',
      transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    });

    res.json({
      message: 'Image uploaded successfully',
      imageUrl: result.secure_url,
      fileName: result.public_id,
    });
  } catch (error) {
    logger.error('Upload error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
