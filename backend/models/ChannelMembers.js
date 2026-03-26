const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Channel = require('./Channel');

const ChannelMembers = sequelize.define('ChannelMembers', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  },
  channelId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Channel,
      key: 'id'
    }
  }
}, {
  timestamps: true,
});

module.exports = ChannelMembers;
