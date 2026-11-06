const { Banner } = require('../models');
const logger = require('../utils/logger');

exports.getBanners = async (req, res) => {
  try {
    const where = req.user?.role === 'admin' ? {} : { isActive: true };
    const banners = await Banner.findAll({ where, order: [['position', 'ASC'], ['id', 'ASC']] });
    res.json(banners);
  } catch (err) {
    logger.error('Error fetching banners:', err);
    res.status(500).json({ message: 'Erro ao buscar banners', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

exports.createBanner = async (req, res) => {
  try {
    const { title, subtitle, imageUrl, linkUrl, buttonText, position, isActive } = req.body;
    if (!title || !imageUrl) return res.status(400).json({ message: 'Título e imagem são obrigatórios' });
    const banner = await Banner.create({ title, subtitle, imageUrl, linkUrl, buttonText, position: position || 0, isActive: isActive !== false });
    res.status(201).json(banner);
  } catch (err) {
    logger.error('Error creating banner:', err);
    res.status(500).json({ message: 'Erro ao criar banner', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

exports.updateBanner = async (req, res) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ message: 'Banner não encontrado' });
    // So o que veio: atualizar so a posicao (reordenar) ou so o ativo mandava
    // os outros campos como undefined, e o titulo obrigatorio virava nulo.
    const campos = ['title', 'subtitle', 'imageUrl', 'linkUrl', 'buttonText', 'position', 'isActive'];
    const mudancas = Object.fromEntries(campos.filter((c) => req.body[c] !== undefined).map((c) => [c, req.body[c]]));
    await banner.update(mudancas);
    res.json(banner);
  } catch (err) {
    logger.error('Error updating banner:', err);
    res.status(500).json({ message: 'Erro ao atualizar banner', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};

exports.deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ message: 'Banner não encontrado' });
    await banner.destroy();
    res.json({ message: 'Banner removido' });
  } catch (err) {
    logger.error('Error deleting banner:', err);
    res.status(500).json({ message: 'Erro ao remover banner', ...(process.env.NODE_ENV === 'development' && { error: err.message }) });
  }
};
