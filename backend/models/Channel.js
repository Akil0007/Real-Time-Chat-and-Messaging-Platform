const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

const Channel = sequelize.define('Channel', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('public', 'private'),
    defaultValue: 'public',
  },
  createdBy: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id',
    }
  }
}, {
  timestamps: true,
});

module.exports = Channel;
