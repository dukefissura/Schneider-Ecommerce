const { Coupon } = require('../models');
const { Op } = require('sequelize');
const { sequelize } = require('../models');
const { subtotalDoCatalogo } = require('../services/ShippingService');
const { descontoDoCupom, round2 } = require('../services/CouponService');
const logger = require('../utils/logger');

exports.validateCoupon = async (req, res) => {
  try {
    const { code, orderTotal, items } = req.body;

    if (!code) {
      return res.status(400).json({ message: 'Código do cupom é obrigatório' });
    }

    const coupon = await Coupon.findOne({ where: { code: code.toUpperCase() } });

    if (!coupon) {
      return res.status(404).json({ message: 'Cupom inválido' });
    }

    if (!coupon.isActive) {
      return res.status(400).json({ message: 'Cupom inativo' });
    }

    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validUntil) {
      return res.status(400).json({ message: 'Cupom expirado ou não está disponível' });
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      return res.status(400).json({ message: 'Cupom atingiu o limite de uso' });
    }

    // DECIMAL do MySQL chega como string no Sequelize: `.toFixed` nao existe
    // nela, e a chamada direta derrubava a rota com 500 justamente no caso
    // que deveria devolver a mensagem util ao cliente.
    // Com `items`, o subtotal sai do catalogo, como no pedido: o total que o
    // navegador manda pode estar velho (preco mudou) ou adulterado. O
    // `orderTotal` fica so para clientes antigos que ainda o enviam.
    const subtotal = Array.isArray(items) ? await subtotalDoCatalogo(items) : round2(orderTotal);
    const minOrderValue = round2(coupon.minOrderValue);
    if (subtotal < minOrderValue) {
      return res.status(400).json({ 
        message: `Este cupom vale para compras a partir de ${minOrderValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`
      });
    }

    res.json({
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discount: descontoDoCupom(coupon, subtotal),
        subtotal,
      }
    });
  } catch (error) {
    logger.error('Error validating coupon:', error);
    res.status(500).json({ message: 'Erro ao validar cupom' });
  }
};

/**
 * GET /api/coupons (admin). Antes devolvia so os 10 primeiros e so os
 * ativos e dentro da validade: cupom desativado sumia da tela e nao havia
 * como reativar. Filtro `situacao`: ativos | inativos | vencidos | (todos).
 */
exports.getCoupons = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const agora = new Date();
    const where = {};
    if (req.query.situacao === 'ativos') Object.assign(where, { isActive: true, validUntil: { [Op.gte]: agora } });
    if (req.query.situacao === 'inativos') where.isActive = false;
    if (req.query.situacao === 'vencidos') where.validUntil = { [Op.lt]: agora };

    const coupons = await Coupon.findAndCountAll({
      where,
      order: [['isActive', 'DESC'], ['validUntil', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    });

    res.json({ data: coupons.rows, total: coupons.count, page, pages: Math.ceil(coupons.count / limit) });
  } catch (error) {
    logger.error('Error fetching coupons:', error);
    res.status(500).json({ message: 'Erro ao buscar cupons' });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const { code, description, discountType, discountValue, maxUses, minOrderValue, validFrom, validUntil } = req.body;

    if (!code || !discountType || !discountValue || !validFrom || !validUntil) {
      return res.status(400).json({ message: 'Preencha código, tipo, valor e o período de validade.' });
    }
    if (new Date(validUntil) <= new Date(validFrom)) {
      return res.status(400).json({ message: 'O fim da validade precisa ser depois do início.' });
    }

    // Validar tipo de desconto
    const VALID_DISCOUNT_TYPES = ['percentage', 'fixed'];
    if (!VALID_DISCOUNT_TYPES.includes(discountType)) {
      return res.status(400).json({ message: 'Tipo de desconto inválido. Use: percentage ou fixed' });
    }

    // Validar que desconto é positivo
    const parsedDiscount = parseFloat(discountValue);
    if (isNaN(parsedDiscount) || parsedDiscount <= 0) {
      return res.status(400).json({ message: 'Desconto deve ser um valor positivo' });
    }

    // Validar tipo de desconto
    if (discountType === 'percentage' && parsedDiscount > 100) {
      return res.status(400).json({ message: 'Desconto percentual não pode ser maior que 100%' });
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase(),
      description,
      discountType,
      discountValue: parsedDiscount,
      maxUses,
      minOrderValue: minOrderValue || 0,
      validFrom,
      validUntil
    });

    res.status(201).json(coupon);
  } catch (error) {
    logger.error('Error creating coupon:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Este código de cupom já existe' });
    }
    res.status(500).json({ message: 'Erro ao criar cupom' });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const { code, description, discountType, discountValue, maxUses, minOrderValue, validFrom, validUntil, isActive } = req.body;

    const coupon = await Coupon.findByPk(id);
    if (!coupon) {
      return res.status(404).json({ message: 'Cupom não encontrado' });
    }

    if (discountType !== undefined) {
      const VALID_TYPES = ['percentage', 'fixed'];
      if (!VALID_TYPES.includes(discountType)) {
        return res.status(400).json({ message: 'Tipo de desconto inválido. Use: percentage ou fixed' });
      }
    }

    if (discountValue !== undefined) {
      const parsedDiscount = parseFloat(discountValue);
      if (isNaN(parsedDiscount) || parsedDiscount <= 0) {
        return res.status(400).json({ message: 'Desconto deve ser um valor positivo' });
      }
      const type = discountType || coupon.discountType;
      if (type === 'percentage' && parsedDiscount > 100) {
        return res.status(400).json({ message: 'Desconto percentual não pode ser maior que 100%' });
      }
    }

    const updates = {};
    if (code !== undefined) updates.code = code.toUpperCase();
    if (description !== undefined) updates.description = description;
    if (discountType !== undefined) updates.discountType = discountType;
    if (discountValue !== undefined) updates.discountValue = parseFloat(discountValue);
    if (maxUses !== undefined) updates.maxUses = maxUses;
    if (minOrderValue !== undefined) updates.minOrderValue = minOrderValue;
    if (validFrom !== undefined) updates.validFrom = validFrom;
    if (validUntil !== undefined) updates.validUntil = validUntil;
    if (isActive !== undefined) updates.isActive = isActive;

    await coupon.update(updates);
    res.json(coupon);
  } catch (error) {
    logger.error('Error updating coupon:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Este código de cupom já existe' });
    }
    res.status(500).json({ message: 'Erro ao atualizar cupom' });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await Coupon.findByPk(id);
    if (!coupon) {
      return res.status(404).json({ message: 'Cupom não encontrado' });
    }

    await coupon.destroy();
    res.json({ message: 'Cupom deletado com sucesso' });
  } catch (error) {
    logger.error('Error deleting coupon:', error);
    res.status(500).json({ message: 'Erro ao deletar cupom' });
  }
};

exports.incrementCouponUse = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;

    // ATOMIC: Read and lock the coupon for update
    const coupon = await Coupon.findByPk(id, {
      lock: transaction.LOCK.UPDATE,
      transaction
    });

    if (!coupon) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Cupom não encontrado' });
    }

    // Check if max uses reached INSIDE transaction
    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Cupom atingiu o limite de uso' });
    }

    // Increment atomically
    await coupon.increment('currentUses', { transaction });
    await transaction.commit();

    res.json(coupon);
  } catch (error) {
    await transaction.rollback();
    logger.error('Error incrementing coupon use:', error);
    res.status(500).json({ message: 'Erro ao incrementar uso do cupom' });
  }
};
