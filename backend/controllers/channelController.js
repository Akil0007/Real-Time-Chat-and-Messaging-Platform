const { Channel, ChannelMembers, User } = require('../models');

const createChannel = async (req, res) => {
  try {
    const { name, type } = req.body;
    const channel = await Channel.create({ name, type, createdBy: req.user.id });
    
    // Add creator as member
    await ChannelMembers.create({ userId: req.user.id, channelId: channel.id });
    
    res.status(201).json(channel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getChannels = async (req, res) => {
  try {
    // Return all public channels and private channels the user is a member of
    const user = await User.findByPk(req.user.id, {
      include: {
        model: Channel,
        as: 'channels'
      }
    });
    
    const publicChannels = await Channel.findAll({ where: { type: 'public' } });
    
    const allChannels = [...publicChannels, ...user.channels];
    // Deduplicate by id
    const uniqueChannels = Array.from(new Map(allChannels.map(c => [c.id, c])).values());
    
    res.status(200).json(uniqueChannels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const joinChannel = async (req, res) => {
  try {
    const { channelId } = req.params;
    const channel = await Channel.findByPk(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    
    await ChannelMembers.findOrCreate({
      where: { userId: req.user.id, channelId }
    });
    res.status(200).json({ message: 'Joined channel successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const leaveChannel = async (req, res) => {
  try {
    const { channelId } = req.params;
    await ChannelMembers.destroy({
      where: { userId: req.user.id, channelId }
    });
    res.status(200).json({ message: 'Left channel successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateChannel = async (req, res) => {
  try {
    const { channelId } = req.params;
    const { name, type } = req.body;
    const channel = await Channel.findByPk(channelId);
    
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (channel.createdBy !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    channel.name = name || channel.name;
    channel.type = type || channel.type;
    await channel.save();
    
    res.status(200).json(channel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deleteChannel = async (req, res) => {
  try {
    const { channelId } = req.params;
    const channel = await Channel.findByPk(channelId);
    
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (channel.createdBy !== req.user.id) return res.status(403).json({ error: 'Unauthorized' });

    await channel.destroy();
    res.status(200).json({ message: 'Channel deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { createChannel, getChannels, joinChannel, leaveChannel, updateChannel, deleteChannel };
