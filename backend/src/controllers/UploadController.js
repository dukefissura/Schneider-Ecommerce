const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uploadsDir = path.join(__dirname, '../../frontend/public/images');

// Criar diretório se não existir
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Allowed image MIME types and their extensions (whitelist)
const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

exports.uploadImage = async (req, res) => {
  try {
    const { imageData } = req.body;
    // fileName from user input is intentionally ignored to prevent path traversal

    if (!imageData) {
      return res.status(400).json({ message: 'Image data is required' });
    }

    // Validar tamanho máximo de Base64 (5MB)
    const MAX_BASE64_SIZE = 5 * 1024 * 1024; // 5MB
    if (imageData.length > MAX_BASE64_SIZE) {
      return res.status(400).json({ 
        message: 'Image too large. Maximum size: 5MB',
      });
    }

    // Extract and validate MIME type from data URI prefix
    const mimeMatch = imageData.match(/^data:(image\/[a-z]+);base64,/);
    if (!mimeMatch) {
      return res.status(400).json({ message: 'Invalid image format. Must be a base64 data URI.' });
    }

    const mimeType = mimeMatch[1];
    const allowedExtension = ALLOWED_MIME_TYPES[mimeType];
    if (!allowedExtension) {
      return res.status(400).json({ message: 'Unsupported image type. Allowed: JPEG, PNG, GIF, WEBP.' });
    }

    // Strip the data URI prefix
    const base64Data = imageData.slice(mimeMatch[0].length);
    
    // Validar que é base64 válido
    if (!/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
      return res.status(400).json({ message: 'Invalid base64 data.' });
    }

    // Generate a cryptographically random filename — never use user-supplied names
    const uniqueFileName = `${crypto.randomBytes(16).toString('hex')}${allowedExtension}`;

    // Resolve path and verify it stays within the uploads directory (defense in depth)
    const filePath = path.resolve(uploadsDir, uniqueFileName);
    if (!filePath.startsWith(path.resolve(uploadsDir))) {
      return res.status(400).json({ message: 'Invalid file path.' });
    }

    // Salvar arquivo
    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));

    // Retornar URL relativa
    const imageUrl = `/images/${uniqueFileName}`;

    res.json({
      message: 'Image uploaded successfully',
      imageUrl,
      fileName: uniqueFileName
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
