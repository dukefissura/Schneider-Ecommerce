const { Product, Category, Review } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const { getPagination, escapeLikeString } = require('../utils/validators');
const { sanitizeProductHtml } = require('../utils/htmlSanitizer');

// Subqueries correlacionadas de avaliacao, declaradas uma unica vez para que
// o SELECT e o filtro por nota nao possam divergir.
//
// NOTA: 'reviews' em minusculas, como no banco de producao (o model declara
// tableName 'Reviews', mas a tabela existente e minuscula — o MySQL do
// Railway roda com lower_case_table_names). Mudar a grafia aqui quebraria a
// query num servidor com nomes de tabela case-sensitive.
//
// Custo: dependem do indice `reviews_product_id_idx` em reviews(productId),
// criado na migracao aditiva do boot — sem ele, cada linha de produto dispara
// uma varredura completa da tabela de avaliacoes.
const AVG_RATING_SQL = '(SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.productId = `Product`.`id`)';
const REVIEW_COUNT_SQL = '(SELECT COUNT(*) FROM reviews r WHERE r.productId = `Product`.`id`)';

// Unidades vendidas em pedidos PAGOS. "Mais vendidos" ordenava por estoque
// (`stock DESC`): o produto encalhado aparecia como campeao de vendas. Conta
// so paymentStatus = 'completed' para pedido abandonado nao inflar o numero.
// Usa os indices order_items(productId) e orders(id).
const UNITS_SOLD_SQL = "(SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi INNER JOIN orders o ON o.id = oi.orderId WHERE oi.productId = `Product`.`id` AND o.paymentStatus = 'completed')";

const SUGGEST_LIMIT = 8;

exports.getAllProducts = async (req, res) => {
  try {
    const {
      categoryId,
      search,
      minPrice,
      maxPrice,
      minRating,
      sortBy = 'newest',
      page = 1,
      limit = 20
    } = req.query;

    // Validar e sanitizar paginação
    const { offset, limit: safeLimit, page: safePage } = getPagination(page, limit, 100);
    
    let where = { active: true };

    // Filtro por categoria
    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Lista de ids (produtos fixados na home). Antes a home baixava 200
    // produtos para escolher os fixados no navegador.
    if (req.query.ids) {
      const ids = [...new Set(String(req.query.ids).split(',').map((v) => parseInt(v, 10)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 48);
      if (ids.length === 0) return res.json({ total: 0, pages: 0, currentPage: 1, data: [] });
      where.id = { [Op.in]: ids };
    }

    // Filtro por busca (nome ou descrição)
    if (search) {
      const escapedSearch = escapeLikeString(search);
      where[Op.or] = [
        { name: { [Op.like]: `%${escapedSearch}%` } },
        { description: { [Op.like]: `%${escapedSearch}%` } }
      ];
    }

    // Filtro por preço com validacao
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) {
        const min = parseFloat(minPrice);
        if (isNaN(min) || min < 0) {
          return res.status(400).json({ message: 'minPrice inválido' });
        }
        where.price[Op.gte] = min;
      }
      if (maxPrice) {
        const max = parseFloat(maxPrice);
        if (isNaN(max) || max < 0) {
          return res.status(400).json({ message: 'maxPrice inválido' });
        }
        where.price[Op.lte] = max;
      }
    }

    // Filtro por rating médio — aplicado no banco via subquery para paginação correta
    if (minRating) {
      const parsedMinRating = parseFloat(minRating);
      if (!isNaN(parsedMinRating) && parsedMinRating >= 1 && parsedMinRating <= 5) {
        where[Op.and] = where[Op.and] || [];
        where[Op.and].push(
          sequelize.where(
            sequelize.literal(AVG_RATING_SQL),
            { [Op.gte]: parsedMinRating }
          )
        );
      }
    }

    // Ordenação
    let order = [['createdAt', 'DESC']];
    if (sortBy === 'price-asc') {
      order = [['price', 'ASC']];
    } else if (sortBy === 'price-desc') {
      order = [['price', 'DESC']];
    } else if (sortBy === 'popular' || sortBy === 'bestsellers') {
      // Desempate por mais recente: sem vendas ainda, todos empatam em zero.
      order = [[sequelize.literal(UNITS_SOLD_SQL), 'DESC'], ['createdAt', 'DESC']];
    } else if (sortBy === 'rating') {
      order = [[sequelize.literal(AVG_RATING_SQL), 'DESC']];
    }

    const porVendas = sortBy === 'popular' || sortBy === 'bestsellers';

    let findOptions = {
      where,
      attributes: {
        include: [
          [sequelize.literal(AVG_RATING_SQL), 'averageRating'],
          [sequelize.literal(REVIEW_COUNT_SQL), 'reviewCount'],
          // So quando ordena por vendas: a tela precisa saber se ha venda de
          // fato antes de escrever "mais vendidos" acima da lista.
          ...(porVendas ? [[sequelize.literal(UNITS_SOLD_SQL), 'unitsSold']] : []),
        ]
      },
      include: [
        {
          model: Category,
          attributes: ['id', 'name']
        }
      ],
      limit: safeLimit,
      offset,
      order,
      subQuery: false,
      distinct: true
    };

    const products = await Product.findAndCountAll(findOptions);

    const productsWithRating = products.rows.map(product => {
      // Instancias do Sequelize expoem os campos em `dataValues`; consultas
      // com raw:true (e os mocks de teste) devolvem o objeto direto.
      const values = product.dataValues || product;
      return {
        ...values,
        averageRating: parseFloat(values.averageRating || 0).toFixed(1),
        reviewCount: parseInt(values.reviewCount || 0, 10),
        ...(porVendas ? { unitsSold: parseInt(values.unitsSold || 0, 10) } : {}),
      };
    });

    res.json({
      total: products.count,
      pages: Math.ceil(products.count / safeLimit),
      currentPage: safePage,
      limit: safeLimit,
      sortBy,
      data: productsWithRating,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * Sugestoes do autocomplete do cabecalho: poucos campos, poucas linhas.
 *
 * Separado de getAllProducts porque roda a cada tecla (com debounce no
 * front) e nao precisa das subqueries de avaliacao nem do join de categoria.
 * Devolve tambem o total, para o "Ver todos os N resultados".
 */
exports.suggestProducts = async (req, res) => {
  try {
    const termo = String(req.query.q || '').trim().slice(0, 80);
    if (termo.length < 2) {
      return res.json({ total: 0, data: [] });
    }

    const like = `%${escapeLikeString(termo)}%`;
    const where = {
      active: true,
      [Op.or]: [
        { name: { [Op.like]: like } },
        { sku: { [Op.like]: like } },
      ],
    };

    const { count, rows } = await Product.findAndCountAll({
      where,
      attributes: ['id', 'name', 'price', 'image', 'stock'],
      // Nome que COMECA com o termo vem antes do que so o contem.
      order: [
        [sequelize.literal(`CASE WHEN \`Product\`.\`name\` LIKE ${sequelize.escape(`${escapeLikeString(termo)}%`)} THEN 0 ELSE 1 END`), 'ASC'],
        ['name', 'ASC'],
      ],
      limit: SUGGEST_LIMIT,
    });

    res.json({
      total: count,
      data: rows.map((p) => {
        const v = p.dataValues || p;
        return { id: v.id, name: v.name, price: parseFloat(v.price) || 0, image: v.image, stock: v.stock };
      }),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erro ao buscar sugestões' });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id, {
      include: [{ model: Category, attributes: ['id', 'name'] }],
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const {
      name, description, price, stock, categoryId, sku, image,
      compareAtPrice, pixDiscountPercent, maxInstallments, installmentFeePercent, promoLabel,
    } = req.body;

    if (!name || !price) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0 || !isFinite(parsedPrice)) {
      return res.status(400).json({ message: 'Preço inválido. Deve ser um número positivo.' });
    }

    const parsedStock = parseInt(stock);

    const product = await Product.create({
      name: name.trim(),
      description: sanitizeProductHtml(description),
      price: parsedPrice,
      stock: isNaN(parsedStock) || parsedStock < 0 ? 0 : parsedStock,
      categoryId,
      sku: sku || `SKU-${Date.now()}`,
      image,
      active: true,
      compareAtPrice:        compareAtPrice        != null ? parseFloat(compareAtPrice)        : null,
      pixDiscountPercent:    pixDiscountPercent    != null ? parseFloat(pixDiscountPercent)    : null,
      maxInstallments:       maxInstallments       != null ? parseInt(maxInstallments)         : null,
      installmentFeePercent: installmentFeePercent != null ? parseFloat(installmentFeePercent) : 0,
      promoLabel:            promoLabel            || null,
    });

    res.status(201).json({
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, description, price, stock, categoryId, sku, image, active,
      compareAtPrice, pixDiscountPercent, maxInstallments, installmentFeePercent, promoLabel,
    } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (name) product.name = name.trim();
    if (description !== undefined) product.description = sanitizeProductHtml(description);
    if (price !== undefined && price !== null) {
      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ message: 'Preço inválido' });
      }
      product.price = parsedPrice;
    }
    if (stock !== undefined) {
      const parsedStock = parseInt(stock);
      product.stock = isNaN(parsedStock) || parsedStock < 0 ? 0 : parsedStock;
    }
    if (categoryId) product.categoryId = categoryId;
    if (sku) product.sku = sku;
    if (image) product.image = image;
    if (active !== undefined) product.active = active;

    // Campos de precificação por produto
    if (compareAtPrice !== undefined)
      product.compareAtPrice = compareAtPrice != null && compareAtPrice !== '' ? parseFloat(compareAtPrice) : null;
    if (pixDiscountPercent !== undefined)
      product.pixDiscountPercent = pixDiscountPercent != null && pixDiscountPercent !== '' ? parseFloat(pixDiscountPercent) : null;
    if (maxInstallments !== undefined)
      product.maxInstallments = maxInstallments != null && maxInstallments !== '' ? parseInt(maxInstallments) : null;
    if (installmentFeePercent !== undefined)
      product.installmentFeePercent = installmentFeePercent != null && installmentFeePercent !== '' ? parseFloat(installmentFeePercent) : 0;
    if (promoLabel !== undefined)
      product.promoLabel = promoLabel || null;

    await product.save();

    res.json({
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await product.destroy();

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};
