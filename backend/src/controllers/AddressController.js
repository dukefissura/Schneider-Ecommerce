const { Address, User } = require('../models');
const logger = require('../utils/logger');

exports.createAddress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, phone, cep, street, number, complement, neighborhood, city, state, isDefault } = req.body;

    if (!name || !phone || !cep || !street || !number || !neighborhood || !city || !state) {
      return res.status(400).json({ message: 'Preencha todos os campos obrigatórios' });
    }

    // Validar formato CEP brasileiro: XXXXX-XXX ou XXXXXXXX
    const cepRegex = /^\d{5}-?\d{3}$/;
    const cleanCEP = cep.replace(/\D/g, '');
    if (!cepRegex.test(cep) || cleanCEP.length !== 8) {
      return res.status(400).json({ message: 'CEP deve ter 8 dígitos no formato XXXXX-XXX' });
    }

    if (isDefault) {
      await Address.update({ isDefault: false }, { where: { userId } });
    }

    const address = await Address.create({
      userId,
      name,
      phone,
      cep: cleanCEP, // Salvar sem formatação
      street,
      number,
      complement,
      neighborhood,
      city,
      state,
      isDefault: isDefault || false
    });

    res.status(201).json(address);
  } catch (error) {
    logger.error('Error creating address:', error);
    res.status(500).json({ message: 'Erro ao criar endereço' });
  }
};

exports.getAddresses = async (req, res) => {
  try {
    const userId = req.user.id;
    const addresses = await Address.findAll({ where: { userId }, order: [['isDefault', 'DESC'], ['createdAt', 'DESC']] });
    res.json(addresses);
  } catch (error) {
    logger.error('Error fetching addresses:', error);
    res.status(500).json({ message: 'Erro ao buscar endereços' });
  }
};

exports.getAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const address = await Address.findOne({ where: { id, userId } });

    if (!address) {
      return res.status(404).json({ message: 'Endereço não encontrado' });
    }

    res.json(address);
  } catch (error) {
    logger.error('Error fetching address:', error);
    res.status(500).json({ message: 'Erro ao buscar endereço' });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { name, phone, cep, street, number, complement, neighborhood, city, state, isDefault } = req.body;

    const address = await Address.findOne({ where: { id, userId } });
    if (!address) {
      return res.status(404).json({ message: 'Endereço não encontrado' });
    }

    // Validar formato CEP brasileiro: XXXXX-XXX ou XXXXXXXX
    if (cep) {
      const cepRegex = /^\d{5}-?\d{3}$/;
      const cleanCEP = cep.replace(/\D/g, '');
      if (!cepRegex.test(cep) || cleanCEP.length !== 8) {
        return res.status(400).json({ message: 'CEP deve ter 8 dígitos no formato XXXXX-XXX' });
      }
    }

    if (isDefault) {
      await Address.update({ isDefault: false }, { where: { userId } });
    }

    await address.update({
      name,
      phone,
      cep: cep ? cep.replace(/\D/g, '') : undefined,
      street,
      number,
      complement,
      neighborhood,
      city,
      state,
      isDefault: isDefault || address.isDefault
    });

    res.json(address);
  } catch (error) {
    logger.error('Error updating address:', error);
    res.status(500).json({ message: 'Erro ao atualizar endereço' });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const address = await Address.findOne({ where: { id, userId } });
    if (!address) {
      return res.status(404).json({ message: 'Endereço não encontrado' });
    }

    await address.destroy();
    res.json({ message: 'Endereço deletado com sucesso' });
  } catch (error) {
    logger.error('Error deleting address:', error);
    res.status(500).json({ message: 'Erro ao deletar endereço' });
  }
};

exports.setDefaultAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const address = await Address.findOne({ where: { id, userId } });
    if (!address) {
      return res.status(404).json({ message: 'Endereço não encontrado' });
    }

    await Address.update({ isDefault: false }, { where: { userId } });
    await address.update({ isDefault: true });

    res.json(address);
  } catch (error) {
    logger.error('Error setting default address:', error);
    res.status(500).json({ message: 'Erro ao definir endereço padrão' });
  }
};
