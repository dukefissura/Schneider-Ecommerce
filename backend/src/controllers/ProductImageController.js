const { Product, ProductImage } = require('../models');
const { v2: cloudinary } = require('cloudinary');
const logger = require('../utils/logger');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Upload buffer to Cloudinary, returns { secure_url, public_id }
const uploadToCloudinary = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', transformation: [{ quality: 'auto', fetch_format: 'auto' }] },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

exports.uploadProductImage = async (req, res) => {
  try {
    const { productId } = req.params;
    
    logger.debug('Upload iniciado', { productId, files: req.files?.length || 0 });
    
    if (!req.files || req.files.length === 0) {
      logger.debug('Upload sem arquivos', { productId });
      return res.status(400).json({ message: 'Nenhum arquivo de imagem fornecido' });
    }

    // Verificar se produto existe
    const product = await Product.findByPk(productId);
    if (!product) {
      logger.debug('Produto não encontrado', { productId });
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    // Contar imagens existentes
    const existingCount = await ProductImage.count({ where: { productId } });
    logger.debug(`📊 [Upload] Product has ${existingCount} existing images`);

    const MAX_IMAGES = 5;
    if (existingCount >= MAX_IMAGES) {
      return res.status(400).json({ message: `Limite de ${MAX_IMAGES} imagens por produto atingido.` });
    }

    // Validar e filtrar arquivos
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const maxSize = 5 * 1024 * 1024;
    const slotsAvailable = MAX_IMAGES - existingCount;

    const validFiles = req.files
      .filter(f => allowedTypes.includes(f.mimetype) && f.size <= maxSize)
      .slice(0, slotsAvailable);

    if (validFiles.length === 0) {
      return res.status(400).json({ message: 'Nenhuma imagem válida foi enviada' });
    }

    // Upload paralelo para o Cloudinary
    const folder = `ferragem-schneider/products/${productId}`;
    const cloudResults = await Promise.all(
      validFiles.map(f => uploadToCloudinary(f.buffer, folder))
    );
    logger.debug(`☁️  ${cloudResults.length} imagem(ns) enviada(s) ao Cloudinary`);

    // Criar registros no banco (sequencial para manter displayOrder correto)
    const uploadedImages = [];
    for (let i = 0; i < cloudResults.length; i++) {
      const isPrimary = existingCount === 0 && i === 0;
      const productImage = await ProductImage.create({
        productId,
        imageUrl: cloudResults[i].secure_url,
        altText: product.name,
        displayOrder: existingCount + i,
        isPrimary,
      });
      if (isPrimary) {
        product.image = cloudResults[i].secure_url;
        await product.save();
      }
      uploadedImages.push(productImage);
    }

    if (uploadedImages.length === 0) {
      return res.status(400).json({ message: 'Nenhuma imagem válida foi enviada' });
    }

    logger.debug('Upload concluído', { productId, count: uploadedImages.length });

    // Retornar as imagens como array simples
    res.status(201).json({
      message: `${uploadedImages.length} imagem(ns) enviada(s) com sucesso`,
      images: uploadedImages.map(img => ({
        id: img.id,
        productId: img.productId,
        imageUrl: img.imageUrl,
        altText: img.altText,
        displayOrder: img.displayOrder,
        isPrimary: img.isPrimary,
        createdAt: img.createdAt,
        updatedAt: img.updatedAt,
      })),
    });
  } catch (error) {
    logger.error('PRODUCT_IMAGE_UPLOAD', error);
    res.status(500).json({ message: 'Erro no servidor', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getProductImages = async (req, res) => {
  try {
    const { productId } = req.params;
    logger.debug('Listando imagens', { productId });

    // Verificar se produto existe
    const product = await Product.findByPk(productId);
    if (!product) {
      logger.debug('Produto não encontrado', { productId });
      return res.status(404).json({ message: 'Product not found' });
    }

    const images = await ProductImage.findAll({
      where: { productId },
      order: [['isPrimary', 'DESC'], ['displayOrder', 'ASC']],
    });

    logger.debug('Imagens encontradas', { productId, count: images.length });
    
    // Converter para plain objects e retornar
    const plainImages = images.map(img => ({
      id: img.id,
      productId: img.productId,
      imageUrl: img.imageUrl,
      altText: img.altText,
      displayOrder: img.displayOrder,
      isPrimary: img.isPrimary,
      createdAt: img.createdAt,
      updatedAt: img.updatedAt,
    }));

    res.json(plainImages);
  } catch (error) {
    logger.error('PRODUCT_IMAGE_LIST', error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateProductImage = async (req, res) => {
  try {
    const { productId, imageId } = req.params;
    const { altText, displayOrder, isPrimary } = req.body;

    // Validar que productId é um número válido
    const parsedProductId = parseInt(productId);
    if (isNaN(parsedProductId) || parsedProductId < 1) {
      return res.status(400).json({ message: 'Invalid productId format' });
    }

    const productImage = await ProductImage.findByPk(imageId);
    if (!productImage || productImage.productId !== parsedProductId) {
      return res.status(404).json({ message: 'Image not found' });
    }

    if (altText) productImage.altText = altText;
    if (displayOrder !== undefined) productImage.displayOrder = displayOrder;
    
    if (isPrimary) {
      // Remover flag de outras imagens
      await ProductImage.update(
        { isPrimary: false },
        { where: { productId } }
      );
      productImage.isPrimary = true;

      // Atualizar imagem principal do produto
      const product = await Product.findByPk(productId);
      product.image = productImage.imageUrl;
      await product.save();
    }

    await productImage.save();

    res.json({
      message: 'Image updated successfully',
      image: productImage,
    });
  } catch (error) {
    logger.error('PRODUCT_IMAGE_ERROR', error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.deleteProductImage = async (req, res) => {
  try {
    const { productId, imageId } = req.params;

    // Validar que productId é um número válido
    const parsedProductId = parseInt(productId);
    if (isNaN(parsedProductId) || parsedProductId < 1) {
      return res.status(400).json({ message: 'Invalid productId format' });
    }

    const productImage = await ProductImage.findByPk(imageId);
    if (!productImage || productImage.productId !== parsedProductId) {
      return res.status(404).json({ message: 'Image not found' });
    }

    // Deletar do Cloudinary (se URL do Cloudinary)
    try {
      if (productImage.imageUrl && productImage.imageUrl.includes('cloudinary.com')) {
        // Extrair public_id da URL: .../upload/v123/ferragem-schneider/products/1/abc.jpg → ferragem-schneider/products/1/abc
        const match = productImage.imageUrl.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^.]+)?$/);
        if (match) {
          await cloudinary.uploader.destroy(match[1]);
          logger.debug(`🗑️  Cloudinary delete: ${match[1]}`);
        }
      }
    } catch (err) {
      logger.warn('Could not delete from Cloudinary:', err);
    }

    // Se era a imagem primária, designar outra como primária
    if (productImage.isPrimary) {
      const nextImage = await ProductImage.findOne({
        where: { productId },
        order: [['displayOrder', 'ASC']],
      });

      if (nextImage) {
        nextImage.isPrimary = true;
        await nextImage.save();

        const product = await Product.findByPk(productId);
        product.image = nextImage.imageUrl;
        await product.save();
      }
    }

    await productImage.destroy();

    res.json({ message: 'Image deleted successfully' });
  } catch (error) {
    logger.error('PRODUCT_IMAGE_ERROR', error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.reorderImages = async (req, res) => {
  try {
    const { productId } = req.params;
    const { imageOrder } = req.body;

    if (!Array.isArray(imageOrder)) {
      return res.status(400).json({ message: 'imageOrder must be an array' });
    }

    // Atualizar ordem de todas as imagens
    for (let i = 0; i < imageOrder.length; i++) {
      await ProductImage.update(
        { displayOrder: i },
        { where: { id: imageOrder[i], productId } }
      );
    }

    const images = await ProductImage.findAll({
      where: { productId },
      order: [['displayOrder', 'ASC']],
    });

    // A primeira da ordem e a foto do card e da busca (products.image). Antes
    // reordenar mudava so a galeria, e o card seguia com a foto antiga.
    if (images[0]) {
      await ProductImage.update({ isPrimary: false }, { where: { productId } });
      await images[0].update({ isPrimary: true });
      await Product.update({ image: images[0].imageUrl }, { where: { id: productId } });
    }

    res.json({
      message: 'Images reordered successfully',
      images,
    });
  } catch (error) {
    logger.error('PRODUCT_IMAGE_ERROR', error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};
