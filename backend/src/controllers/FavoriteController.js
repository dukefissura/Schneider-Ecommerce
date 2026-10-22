const { Favorite, Product } = require('../models');
const logger = require('../utils/logger');

exports.addToFavorites = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ message: 'produto ID é obrigatório' });
    }

    // Verificar se o produto existe
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    // Verificar se já está nos favoritos
    const existing = await Favorite.findOne({ where: { userId, productId } });
    if (existing) {
      return res.status(409).json({ message: 'Produto já está nos favoritos' });
    }

    const favorite = await Favorite.create({ userId, productId });
    res.status(201).json(favorite);
  } catch (error) {
    logger.error('Error adding favorite:', error);
    res.status(500).json({ message: 'Erro ao adicionar aos favoritos' });
  }
};

exports.removeFromFavorites = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;

    const favorite = await Favorite.findOne({ where: { userId, productId } });
    if (!favorite) {
      return res.status(404).json({ message: 'Favorito não encontrado' });
    }

    await favorite.destroy();
    res.json({ message: 'Removido dos favoritos' });
  } catch (error) {
    logger.error('Error removing favorite:', error);
    res.status(500).json({ message: 'Erro ao remover dos favoritos' });
  }
};

exports.getFavorites = async (req, res) => {
  try {
    const userId = req.user.id;
    const safePage = Math.max(1, parseInt(req.query.page) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const offset = (safePage - 1) * safeLimit;

    const favorites = await Favorite.findAndCountAll({
      where: { userId },
      include: [{ model: Product, attributes: ['id', 'name', 'description', 'price', 'image', 'stock'] }],
      order: [['createdAt', 'DESC']],
      limit: safeLimit,
      offset
    });

    res.json({
      data: favorites.rows.map(f => f.Product),
      total: favorites.count,
      page: safePage,
      pages: Math.ceil(favorites.count / safeLimit)
    });
  } catch (error) {
    logger.error('Error fetching favorites:', error);
    res.status(500).json({ message: 'Erro ao buscar favoritos' });
  }
};

exports.checkIsFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;

    const favorite = await Favorite.findOne({ where: { userId, productId } });
    res.json({ isFavorite: !!favorite });
  } catch (error) {
    logger.error('Error checking favorite:', error);
    res.status(500).json({ message: 'Erro ao verificar favorito' });
  }
};
