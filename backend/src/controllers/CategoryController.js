const { Category, Product } = require('../models');
const { sequelize } = require('../config/database');
const logger = require('../utils/logger');

exports.getAllCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({
      attributes: ['id', 'name', 'description', 'image', 'createdAt'],
      order: [['name', 'ASC']]
    });

    res.json(categories);
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id, {
      include: [{ model: Product }],
    });

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json(category);
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const { name, description, image } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const category = await Category.create({
      name,
      description,
      image,
    });

    res.status(201).json({
      message: 'Category created successfully',
      category,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, image } = req.body;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (name) category.name = name;
    if (description) category.description = description;
    // Vazio remove a foto; antes so trocava, e nao havia como tirar.
    if (image !== undefined) category.image = image || null;

    await category.save();

    res.json({
      message: 'Category updated successfully',
      category,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findByPk(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    /* Os produtos ficam SEM categoria; nao sao apagados. Antes a rota fazia
       Product.destroy em todos eles: um clique para reorganizar o menu tirava
       do ar todo o catalogo do departamento, inclusive produtos com pedidos
       (order_items aponta para eles). Desfazer a categoria e reversivel;
       apagar produto nao. */
    const transaction = await sequelize.transaction();
    let semCategoria;
    try {
      [semCategoria] = await Product.update(
        { categoryId: null },
        { where: { categoryId: id }, transaction }
      );
      await category.destroy({ transaction });
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }

    res.json({ message: 'Categoria excluída', uncategorizedProducts: semCategoria });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};
