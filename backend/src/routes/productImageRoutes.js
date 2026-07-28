const express = require('express');
const multer = require('multer');
const { authenticateToken, adminOnly } = require('../middleware/auth');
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

// Todas as rotas de mutacao sao administrativas: alteram o catalogo publico
// e consomem cota do Cloudinary. Sem `adminOnly`, qualquer conta de cliente
// conseguiria trocar ou apagar as imagens de qualquer produto.

// Upload nova imagem (múltiplas) — admin
router.post(
  '/:productId/images',
  authenticateToken,
  adminOnly,
  upload.array('images', 5),
  ProductImageController.uploadProductImage
);

// Obter todas as imagens de um produto — público
router.get('/:productId/images', ProductImageController.getProductImages);

// Atualizar informações da imagem — admin
router.put(
  '/:productId/images/:imageId',
  authenticateToken,
  adminOnly,
  ProductImageController.updateProductImage
);

// Deletar imagem — admin
router.delete(
  '/:productId/images/:imageId',
  authenticateToken,
  adminOnly,
  ProductImageController.deleteProductImage
);

// Reordenar imagens — admin
router.post(
  '/:productId/images/reorder',
  authenticateToken,
  adminOnly,
  ProductImageController.reorderImages
);

module.exports = router;

