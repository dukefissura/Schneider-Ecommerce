const { Product, Category, Review, OrderItem, ProductImage, StockMovement } = require('../models');
const { sequelize } = require('../config/database');
const { Op } = require('sequelize');
const { getPagination, escapeLikeString } = require('../utils/validators');
const { sanitizeProductHtml } = require('../utils/htmlSanitizer');
const logger = require('../utils/logger');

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
    logger.error(error);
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
    logger.error(error);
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
    logger.error(error);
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

    // Estoque inicial entra no livro de movimentacao, como qualquer entrada.
    if (product.stock > 0) {
      await StockMovement.create({ productId: product.id, type: 'in', quantity: product.stock, reason: 'Estoque inicial', userId: req.user?.id || null });
    }

    res.status(201).json({
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    logger.error(error);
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
    // Estoque mudado pelo formulario do produto ficava fora do livro de
    // movimentacao (so o ajuste da tela de estoque registrava).
    let novoEstoque = null;
    if (stock !== undefined) {
      const parsedStock = parseInt(stock);
      const valor = isNaN(parsedStock) || parsedStock < 0 ? 0 : parsedStock;
      if (valor !== product.stock) novoEstoque = valor;
      product.stock = valor;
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
    if (novoEstoque !== null) {
      await StockMovement.create({ productId: product.id, type: 'adjustment', quantity: novoEstoque, reason: 'Edição do produto', userId: req.user?.id || null });
    }

    res.json({
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    logger.error(error);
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

    // Produto ja vendido nao sai do banco: os itens de pedido apontam para
    // ele (nome, preco do historico, nota fiscal). Desativar tira da loja.
    const vendido = await OrderItem.count({ where: { productId: id } });
    if (vendido > 0) {
      return res.status(409).json({
        message: 'Este produto já aparece em pedidos e não pode ser excluído. Desative-o para tirá-lo da loja.',
        code: 'PRODUTO_VENDIDO',
      });
    }

    await product.destroy();

    res.json({ message: 'Produto excluído.' });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/* ────────────────────────────────────────────────────────────────────────
   Rotas do admin. A tela de produtos usava a listagem PUBLICA (GET
   /products?limit=100): produto desativado sumia do admin para sempre — nao
   havia como ve-lo nem reativa-lo — e passados 100 produtos o resto nao
   aparecia.
   ──────────────────────────────────────────────────────────────────────── */

const round2 = (v) => Math.round((parseFloat(v) || 0) * 100) / 100;
const ORDENACOES = {
  name: [['name', 'ASC']],
  '-name': [['name', 'DESC']],
  price: [['price', 'ASC']],
  '-price': [['price', 'DESC']],
  stock: [['stock', 'ASC']],
  '-stock': [['stock', 'DESC']],
  '-createdAt': [['createdAt', 'DESC']],
};

/** GET /api/products/admin — inclui inativos; busca, filtros e ordem no servidor. */
exports.adminList = async (req, res) => {
  try {
    const { offset, limit, page } = getPagination(req.query.page, req.query.limit || 25, 100);
    const where = {};
    const q = String(req.query.q || '').trim().slice(0, 80);
    if (q) {
      const termo = `%${escapeLikeString(q)}%`;
      where[Op.or] = [{ name: { [Op.like]: termo } }, { sku: { [Op.like]: termo } }];
    }
    if (req.query.categoryId === 'sem') where.categoryId = null;
    else if (req.query.categoryId) where.categoryId = parseInt(req.query.categoryId, 10) || 0;
    if (req.query.status === 'ativos') where.active = true;
    if (req.query.status === 'inativos') where.active = false;

    const [lista, ativos, inativos] = await Promise.all([
      Product.findAndCountAll({
        where,
        include: [{ model: Category, attributes: ['id', 'name'] }],
        order: ORDENACOES[req.query.sort] || ORDENACOES['-createdAt'],
        offset,
        limit,
        distinct: true,
      }),
      Product.count({ where: { active: true } }),
      Product.count({ where: { active: false } }),
    ]);

    res.json({ total: lista.count, pages: Math.ceil(lista.count / limit), currentPage: page, data: lista.rows, contagem: { ativos, inativos } });
  } catch (error) {
    logger.error('Erro na lista de produtos do admin:', error);
    res.status(500).json({ message: 'Não foi possível carregar os produtos.' });
  }
};

const ACOES_EM_MASSA = ['ativar', 'desativar', 'categoria', 'reajuste'];

// Em centavos inteiros: 389 × 1,075 = 418,175 em ponto flutuante vira
// 418,17499…, e o arredondamento dava 418,17 em vez de 418,18.
const reajustar = (preco, percentual) => {
  const centavos = Math.round((parseFloat(preco) || 0) * 100);
  return Math.round((centavos * (100 + percentual)) / 100) / 100;
};

/**
 * POST /api/products/bulk { ids, acao, categoryId?, percentual?, previa? }
 *
 * O reajuste de preco e calculado AQUI (dinheiro so no servidor), arredondado
 * ao centavo; com `previa: true` devolve o antes/depois sem gravar nada.
 */
exports.bulkUpdate = async (req, res) => {
  const { acao, previa } = req.body || {};
  const ids = [...new Set((req.body?.ids || []).map((v) => parseInt(v, 10)).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ACOES_EM_MASSA.includes(acao)) return res.status(400).json({ message: 'Ação inválida.' });
  if (ids.length === 0 || ids.length > 500) return res.status(400).json({ message: 'Selecione de 1 a 500 produtos.' });

  const percentual = Number(req.body?.percentual);
  if (acao === 'reajuste' && (!Number.isFinite(percentual) || percentual === 0 || percentual < -90 || percentual > 300)) {
    return res.status(400).json({ message: 'O reajuste deve ser um percentual entre −90% e 300%, diferente de zero.' });
  }

  const transaction = await sequelize.transaction();
  try {
    const produtos = await Product.findAll({ where: { id: ids }, transaction, lock: previa ? undefined : transaction.LOCK.UPDATE });

    if (acao === 'reajuste') {
      const mudancas = produtos.map((p) => ({ id: p.id, nome: p.name, de: round2(p.price), para: reajustar(p.price, percentual) }));
      if (previa) {
        await transaction.rollback();
        return res.json({ previa: true, mudancas });
      }
      for (const m of mudancas) {
        await Product.update({ price: m.para }, { where: { id: m.id }, transaction });
      }
      await transaction.commit();
      return res.json({ atualizados: mudancas.length, mudancas });
    }

    if (previa) {
      await transaction.rollback();
      return res.json({ previa: true, mudancas: produtos.map((p) => ({ id: p.id, nome: p.name })) });
    }

    let campos;
    if (acao === 'ativar') campos = { active: true };
    if (acao === 'desativar') campos = { active: false };
    if (acao === 'categoria') {
      const categoryId = req.body?.categoryId === null ? null : parseInt(req.body?.categoryId, 10);
      if (categoryId !== null) {
        const existe = await Category.findByPk(categoryId, { transaction });
        if (!existe) {
          await transaction.rollback();
          return res.status(400).json({ message: 'Categoria não encontrada.' });
        }
      }
      campos = { categoryId };
    }
    const [atualizados] = await Product.update(campos, { where: { id: produtos.map((p) => p.id) }, transaction });
    await transaction.commit();
    res.json({ atualizados });
  } catch (error) {
    await transaction.rollback();
    logger.error('Erro na ação em massa:', error);
    res.status(500).json({ message: 'Não foi possível aplicar a ação.' });
  }
};

/**
 * POST /api/products/:id/duplicate — copia o produto (e as fotos) como
 * INATIVO e com estoque zero: a copia so aparece na loja depois de revisada.
 */
exports.duplicateProduct = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const original = await Product.findByPk(req.params.id, { include: [{ model: ProductImage, as: 'images' }], transaction });
    if (!original) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Produto não encontrado.' });
    }
    const dados = original.toJSON();
    ['id', 'createdAt', 'updatedAt', 'images', 'Category'].forEach((k) => delete dados[k]);
    const copia = await Product.create({
      ...dados,
      name: `${original.name} (cópia)`.slice(0, 255),
      sku: `${original.sku || 'SKU'}-COPIA-${Date.now().toString(36).toUpperCase()}`.slice(0, 100),
      stock: 0,
      active: false,
    }, { transaction });
    for (const img of original.images || []) {
      const { id: _id, productId: _p, createdAt: _c, updatedAt: _u, ...resto } = img.toJSON();
      await ProductImage.create({ ...resto, productId: copia.id }, { transaction });
    }
    await transaction.commit();
    res.status(201).json({ product: copia });
  } catch (error) {
    await transaction.rollback();
    logger.error('Erro ao duplicar produto:', error);
    res.status(500).json({ message: 'Não foi possível duplicar o produto.' });
  }
};

const CSV_COLUNAS = ['sku', 'nome', 'categoria', 'preco', 'preco_de', 'estoque', 'estoque_minimo', 'ativo'];
const csvCampo = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Formula no inicio vira texto: abrir o CSV no Excel nao executa nada.
  const seguro = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

/** GET /api/products/admin/export.csv — separador ";" e BOM: abre certo no Excel em portugues. */
exports.exportCsv = async (req, res) => {
  try {
    const produtos = await Product.findAll({ include: [{ model: Category, attributes: ['name'] }], order: [['name', 'ASC']] });
    const linhas = produtos.map((p) => [
      p.sku, p.name, p.Category?.name || '', String(round2(p.price)).replace('.', ','),
      p.compareAtPrice != null ? String(round2(p.compareAtPrice)).replace('.', ',') : '', p.stock, p.minStock ?? '', p.active ? 'sim' : 'nao',
    ].map(csvCampo).join(';'));
    const csv = `\uFEFF${CSV_COLUNAS.join(';')}\r\n${linhas.join('\r\n')}\r\n`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="produtos-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(csv);
  } catch (error) {
    logger.error('Erro ao exportar produtos:', error);
    res.status(500).json({ message: 'Não foi possível exportar.' });
  }
};

const numeroBr = (v) => {
  if (v === undefined || v === null || String(v).trim() === '') return undefined;
  const n = Number(String(v).trim().replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

/**
 * POST /api/products/import { linhas: [{sku, preco?, estoque?, ativo?}], previa? }
 *
 * So ATUALIZA produtos existentes, achados pelo SKU — criar produto por
 * planilha deixaria produto sem foto nem descricao na loja. Linha com SKU
 * desconhecido ou valor invalido volta como erro; com `previa` nada e gravado.
 */
exports.importCsv = async (req, res) => {
  const linhas = Array.isArray(req.body?.linhas) ? req.body.linhas.slice(0, 2000) : [];
  if (linhas.length === 0) return res.status(400).json({ message: 'Nenhuma linha para importar.' });
  const previa = Boolean(req.body?.previa);

  const transaction = await sequelize.transaction();
  try {
    const skus = linhas.map((l) => String(l.sku || '').trim()).filter(Boolean);
    const existentes = await Product.findAll({ where: { sku: skus }, transaction });
    const porSku = new Map(existentes.map((p) => [p.sku, p]));
    const mudancas = [];
    const erros = [];

    linhas.forEach((l, i) => {
      const sku = String(l.sku || '').trim();
      const linha = i + 2; // linha 1 e o cabecalho da planilha
      const p = porSku.get(sku);
      if (!p) { erros.push({ linha, sku, motivo: 'SKU não encontrado' }); return; }
      const novo = {};
      const preco = numeroBr(l.preco);
      const estoque = numeroBr(l.estoque);
      if (preco !== undefined) {
        if (Number.isNaN(preco) || preco < 0) { erros.push({ linha, sku, motivo: 'Preço inválido' }); return; }
        if (round2(preco) !== round2(p.price)) novo.price = round2(preco);
      }
      if (estoque !== undefined) {
        if (!Number.isInteger(estoque) || estoque < 0) { erros.push({ linha, sku, motivo: 'Estoque inválido' }); return; }
        if (estoque !== p.stock) novo.stock = estoque;
      }
      if (l.ativo !== undefined && String(l.ativo).trim() !== '') {
        const ativo = /^(sim|s|1|true|ativo)$/i.test(String(l.ativo).trim());
        if (ativo !== p.active) novo.active = ativo;
      }
      if (Object.keys(novo).length) mudancas.push({ id: p.id, sku, nome: p.name, de: { price: round2(p.price), stock: p.stock, active: p.active }, para: novo });
    });

    if (previa) {
      await transaction.rollback();
      return res.json({ previa: true, mudancas, erros });
    }

    for (const m of mudancas) {
      const p = existentes.find((x) => x.id === m.id);
      // Estoque mudado por planilha fica no livro de movimentacao, como o
      // ajuste manual — senao a contagem some do historico.
      if (m.para.stock !== undefined) {
        await StockMovement.create({ productId: p.id, type: 'adjustment', quantity: m.para.stock, reason: 'Importação de planilha', userId: req.user?.id || null }, { transaction });
      }
      await p.update(m.para, { transaction });
    }
    await transaction.commit();
    res.json({ atualizados: mudancas.length, erros });
  } catch (error) {
    await transaction.rollback();
    logger.error('Erro na importação:', error);
    res.status(500).json({ message: 'Não foi possível importar.' });
  }
};
