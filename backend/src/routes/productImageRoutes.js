const express = require('express');
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');
const ProductImageController = require('../controllers/ProductImageController');

const router = express.Router();

// Configurar multer para uploads em memória
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

// Upload nova imagem (múltiplas)
router.post(
  '/:productId/images',
  authenticateToken,
  upload.array('images', 10),
  ProductImageController.uploadProductImage
);

// Obter todas as imagens de um produto
router.get('/:productId/images', ProductImageController.getProductImages);

// Atualizar informações da imagem
router.put(
  '/:productId/images/:imageId',
  authenticateToken,
  ProductImageController.updateProductImage
);

// Deletar imagem
router.delete(
  '/:productId/images/:imageId',
  authenticateToken,
  ProductImageController.deleteProductImage
);

// Reordenar imagens
router.post(
  '/:productId/images/reorder',
  authenticateToken,
  ProductImageController.reorderImages
);

module.exports = router;

