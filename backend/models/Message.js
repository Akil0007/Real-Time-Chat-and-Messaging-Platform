const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');
const Channel = require('./Channel');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  senderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  },
  channelId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: Channel,
      key: 'id'
    }
  },
  receiverId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: User,
      key: 'id'
    }
  },
  parentMessageId: {
    type: DataTypes.UUID,
    allowNull: true,
    // self-referencing relation will be setup in index.js
  }
}, {
  timestamps: true,
});

module.exports = Message;
