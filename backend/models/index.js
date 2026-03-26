const sequelize = require('../config/database');
const User = require('./User');
const Channel = require('./Channel');
const ChannelMembers = require('./ChannelMembers');
const Message = require('./Message');

// Associations

// User <-> Channel (Created By)
User.hasMany(Channel, { foreignKey: 'createdBy', as: 'ownedChannels' });
Channel.belongsTo(User, { foreignKey: 'createdBy', as: 'owner' });

// User <-> Channel (Many-to-Many through ChannelMembers)
User.belongsToMany(Channel, { through: ChannelMembers, foreignKey: 'userId', as: 'channels' });
Channel.belongsToMany(User, { through: ChannelMembers, foreignKey: 'channelId', as: 'members' });

// Message Associations
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });

Message.belongsTo(Channel, { foreignKey: 'channelId', as: 'channel' });
Channel.hasMany(Message, { foreignKey: 'channelId', as: 'messages' });

Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });

// Parent Message (Threading)
Message.belongsTo(Message, { foreignKey: 'parentMessageId', as: 'parentMessage' });
Message.hasMany(Message, { foreignKey: 'parentMessageId', as: 'replies' });

module.exports = {
  sequelize,
  User,
  Channel,
  ChannelMembers,
  Message
};
