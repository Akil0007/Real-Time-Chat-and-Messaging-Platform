const { Message, User, Channel } = require('../models');
const { Op } = require('sequelize');

const sendMessage = async (req, res) => {
  try {
    const { content, channelId, receiverId, parentMessageId } = req.body;
    
    if (!channelId && !receiverId) {
      return res.status(400).json({ error: 'Message must have a channelId or receiverId' });
    }

    const message = await Message.create({
      content,
      senderId: req.user.id,
      channelId: channelId || null,
      receiverId: receiverId || null,
      parentMessageId: parentMessageId || null,
    });

    const messageWithUser = await Message.findByPk(message.id, {
      include: [{ model: User, as: 'sender', attributes: ['id', 'username'] }]
    });

    const io = req.app.get('io');
    if (channelId) {
      io.to(`channel_${channelId}`).emit('receive_message', messageWithUser);
    } else if (receiverId) {
      io.emit(`receive_message_${receiverId}`, messageWithUser);
      io.emit(`receive_message_${req.user.id}`, messageWithUser);
    }

    res.status(201).json(messageWithUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getMessages = async (req, res) => {
  try {
    const { channelId, receiverId } = req.query;
    let whereClause = {};

    if (channelId) {
      whereClause.channelId = channelId;
    } else if (receiverId) {
      whereClause = {
        [Op.or]: [
          { senderId: req.user.id, receiverId: receiverId },
          { senderId: receiverId, receiverId: req.user.id }
        ]
      };
    } else {
      return res.status(400).json({ error: 'Must provide channelId or receiverId' });
    }

    const messages = await Message.findAll({
      where: whereClause,
      include: [
        { model: User, as: 'sender', attributes: ['id', 'username'] }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.status(200).json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    
    const message = await Message.findByPk(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.senderId !== req.user.id) return res.status(403).json({ error: 'Unauthorized to edit this message' });

    message.content = content;
    await message.save();

    res.status(200).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const message = await Message.findByPk(messageId);
    
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.senderId !== req.user.id) return res.status(403).json({ error: 'Unauthorized to delete this message' });

    await message.destroy();
    res.status(200).json({ message: 'Message deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { sendMessage, getMessages, updateMessage, deleteMessage };
