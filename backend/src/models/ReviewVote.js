const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

/**
 * Registro de "esta avaliacao foi util" por usuario.
 *
 * Sem esta tabela, o contador `helpful` da Review era apenas incrementado a
 * cada chamada — o mesmo usuario podia inflar o numero indefinidamente num
 * laco, manipulando a ordenacao por relevancia. O indice unico
 * (reviewId, userId) e o que garante um voto por pessoa; a checagem no
 * controller e apenas a mensagem amigavel.
 */
const ReviewVote = sequelize.define('ReviewVote', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  reviewId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  // true = util, false = nao util
  helpful: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
  },
}, {
  tableName: 'review_votes',
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['reviewId', 'userId'],
      name: 'review_votes_review_user_unique',
    },
  ],
});

module.exports = ReviewVote;
