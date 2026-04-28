const { Product, ProductImage } = require('../models');
const { v2: cloudinary } = require('cloudinary');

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
    
    console.log('📤 [Upload Start] productId:', productId, 'files:', req.files?.length || 0);
    
    if (!req.files || req.files.length === 0) {
      console.log('❌ No files provided');
      return res.status(400).json({ message: 'Nenhum arquivo de imagem fornecido' });
    }

    // Verificar se produto existe
    const product = await Product.findByPk(productId);
    if (!product) {
      console.log('❌ Product not found:', productId);
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    // Contar imagens existentes
    const existingCount = await ProductImage.count({ where: { productId } });
    console.log(`📊 [Upload] Product has ${existingCount} existing images`);

    // Validar arquivos e fazer upload
    const uploadedImages = [];
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    let displayOrder = existingCount;

    for (const file of req.files) {
      // Validar arquivo
      if (!allowedTypes.includes(file.mimetype)) {
        console.warn(`⚠️  Invalid file type: ${file.originalname} (${file.mimetype})`);
        continue;
      }

      if (file.size > maxSize) {
        console.warn(`⚠️  File too large: ${file.originalname}`);
        continue;
      }

      // Upload para Cloudinary
      const cloudResult = await uploadToCloudinary(file.buffer, `ferragem-schneider/products/${productId}`);
      console.log(`☁️  Cloudinary upload: ${cloudResult.public_id}`);

      // Criar registro no banco
      const imageUrl = cloudResult.secure_url;
      const isPrimary = existingCount === 0 && uploadedImages.length === 0; // Primeira imagem da sessão

      const productImage = await ProductImage.create({
        productId,
        imageUrl,
        altText: product.name,
        displayOrder,
        isPrimary,
      });

      console.log(`✅ Created image record: id=${productImage.id}, isPrimary=${isPrimary}, displayOrder=${displayOrder}`);

      // Se esta é a primeira imagem, atualizar o campo image do Product
      if (isPrimary) {
        product.image = imageUrl;
        await product.save();
        console.log(`🎯 Updated product image to: ${imageUrl}`);
      }

      uploadedImages.push(productImage);
      displayOrder++;
    }

    if (uploadedImages.length === 0) {
      return res.status(400).json({ message: 'Nenhuma imagem válida foi enviada' });
    }

    console.log(`✅ [Upload Success] ${uploadedImages.length} image(s) uploaded for product ${productId}:`, uploadedImages.map(img => ({ id: img.id, url: img.imageUrl })));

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
    console.error('❌ [Upload Error]', error);
    res.status(500).json({ message: 'Erro no servidor', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getProductImages = async (req, res) => {
  try {
    const { productId } = req.params;
    console.log('📸 [GET Images] Fetching images for productId:', productId);

    // Verificar se produto existe
    const product = await Product.findByPk(productId);
    if (!product) {
      console.log('❌ Product not found:', productId);
      return res.status(404).json({ message: 'Product not found' });
    }

    const images = await ProductImage.findAll({
      where: { productId },
      order: [['isPrimary', 'DESC'], ['displayOrder', 'ASC']],
    });

    console.log(`✅ Found ${images.length} images for product ${productId}:`, images.map(img => ({ id: img.id, url: img.imageUrl, isPrimary: img.isPrimary })));
    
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
    console.error('❌ [GET Images Error]', error);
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
    console.error(error);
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
          console.log(`🗑️  Cloudinary delete: ${match[1]}`);
        }
      }
    } catch (err) {
      console.warn('Could not delete from Cloudinary:', err);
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
    console.error(error);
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

    res.json({
      message: 'Images reordered successfully',
      images,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};
