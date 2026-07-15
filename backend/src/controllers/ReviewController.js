const { Review, Product, User } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const { sequelize } = require('../config/database');
const { getPagination, validateRating } = require('../utils/validators');

exports.createReview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, rating, title, comment } = req.body;

    if (!productId || !rating || !title) {
      return res.status(400).json({ message: 'Preencha rating, título e produto' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating deve estar entre 1 e 5' });
    }

    // Verificar se o produto existe
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    // Verificar se o usuário já avaliou este produto
    const existingReview = await Review.findOne({ where: { productId, userId } });
    if (existingReview) {
      return res.status(400).json({ message: 'Você já avaliou este produto' });
    }

    // Verificar se o usuário realmente comprou este produto
    const { Order, OrderItem } = require('../models');
    const purchaseExists = await OrderItem.findOne({
      where: { productId },
      include: [{
        model: Order,
        where: { userId, status: { [Op.in]: ['delivered', 'completed'] } }
      }]
    });

    const review = await Review.create({
      productId,
      userId,
      rating,
      title,
      comment,
      verified: !!purchaseExists // true apenas se comprou de verdade
    });

    res.status(201).json(review);
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ message: 'Erro ao criar avaliação' });
  }
};

exports.getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const { minRating, sortBy = 'newest', page = 1, limit = 10 } = req.query;
    
    // Validar paginação
    const { offset, limit: safeLimit } = getPagination(page, limit, 50);

    let where = { productId, approved: true };

    if (minRating) {
      const parsedRating = parseInt(minRating);
      if (!isNaN(parsedRating) && parsedRating >= 1 && parsedRating <= 5) {
        where.rating = { [Op.gte]: parsedRating };
      }
    }

    let order = [['createdAt', 'DESC']];
    if (sortBy === 'helpful') {
      order = [['helpful', 'DESC']];
    } else if (sortBy === 'rating-high') {
      order = [['rating', 'DESC']];
    } else if (sortBy === 'rating-low') {
      order = [['rating', 'ASC']];
    }

    const reviews = await Review.findAndCountAll({
      where,
      include: [{ 
        model: User, 
        as: 'user',
        attributes: ['id', 'name'] 
      }],
      order,
      limit: safeLimit,
      offset
    });

    res.json({
      data: reviews.rows,
      total: reviews.count,
      page: parseInt(page),
      pages: Math.ceil(reviews.count / safeLimit),
      sortBy
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ message: 'Erro ao buscar avaliações', ...(process.env.NODE_ENV === 'development' && { details: error.message }) });
  }
};

exports.getReviewStats = async (req, res) => {
  try {
    const { productId } = req.params;

    const stats = await Review.findAll({
      where: { productId, approved: true },
      attributes: [
        'rating',
        [fn('COUNT', col('rating')), 'count']
      ],
      group: ['rating'],
      raw: true
    });

    if (stats.length === 0) {
      return res.json({ averageRating: 0, totalReviews: 0, ratingDistribution: {} });
    }

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalReviews = 0;
    let sumRating = 0;

    for (const row of stats) {
      const rating = parseInt(row.rating);
      const count = parseInt(row.count);
      ratingDistribution[rating] = count;
      totalReviews += count;
      sumRating += rating * count;
    }

    const averageRating = (sumRating / totalReviews).toFixed(1);

    res.json({
      averageRating: parseFloat(averageRating),
      totalReviews,
      ratingDistribution
    });
  } catch (error) {
    console.error('Error fetching review stats:', error);
    res.status(500).json({ message: 'Erro ao buscar estatísticas' });
  }
};

exports.updateReview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { rating, title, comment } = req.body;

    // Validar rating
    if (rating !== undefined) {
      const r = parseInt(rating);
      if (isNaN(r) || r < 1 || r > 5) {
        return res.status(400).json({ message: 'Rating deve estar entre 1 e 5' });
      }
    }

    const review = await Review.findOne({ where: { id, userId } });
    if (!review) {
      return res.status(404).json({ message: 'Avaliação não encontrada' });
    }

    const updates = {};
    if (rating !== undefined) updates.rating = parseInt(rating);
    if (title !== undefined) updates.title = String(title).slice(0, 200);
    if (comment !== undefined) updates.comment = String(comment).slice(0, 2000);

    await review.update(updates);
    res.json(review);
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ message: 'Erro ao atualizar avaliação' });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const review = await Review.findOne({ where: { id, userId } });
    if (!review) {
      return res.status(404).json({ message: 'Avaliação não encontrada' });
    }

    await review.destroy();
    res.json({ message: 'Avaliação deletada com sucesso' });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ message: 'Erro ao deletar avaliação' });
  }
};

// Marcar como útil/não útil
exports.markHelpful = async (req, res) => {
  try {
    const { id } = req.params;
    const { helpful } = req.body;

    // Validar tipo do campo
    if (typeof helpful !== 'boolean') {
      return res.status(400).json({ message: 'helpful deve ser true ou false' });
    }

    const review = await Review.findByPk(id);
    if (!review) {
      return res.status(404).json({ message: 'Avaliação não encontrada' });
    }

    // Impedir que o autor vote na própria avaliação
    if (review.userId === req.user.id) {
      return res.status(403).json({ message: 'Não é possível votar na própria avaliação' });
    }

    if (helpful) {
      review.helpful = (review.helpful || 0) + 1;
    } else {
      review.unhelpful = (review.unhelpful || 0) + 1;
    }

    await review.save();

    res.json({ 
      message: 'Voto registrado com sucesso', 
      helpful: review.helpful,
      unhelpful: review.unhelpful
    });
  } catch (error) {
    console.error('Error marking helpful:', error);
    res.status(500).json({ message: 'Erro ao registrar voto' });
  }
};

// Admin: get all reviews
exports.getAllReviews = async (req, res) => {
  try {
    const safePage = Math.max(1, parseInt(req.query.page) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const { approved } = req.query;
    const offset = (safePage - 1) * safeLimit;
    const where = {};
    if (approved !== undefined) where.approved = approved === 'true';
    const { count, rows } = await Review.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: Product, attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: safeLimit,
      offset,
    });
    res.json({ total: count, page: safePage, pages: Math.ceil(count / safeLimit), data: rows });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao buscar avaliações', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

// Admin: approve/reject review
exports.setApproval = async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) return res.status(404).json({ message: 'Avaliação não encontrada' });
    await review.update({ approved: req.body.approved });
    res.json({ message: 'Avaliação atualizada', review });
  } catch (error) {
    res.status(500).json({ message: 'Erro ao atualizar avaliação', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};
