const { Router } = require('express');
const { createChannel, getChannels, joinChannel, leaveChannel, updateChannel, deleteChannel } = require('../controllers/channelController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = Router();
router.use(requireAuth);

router.post('/', createChannel);
router.get('/', getChannels);
router.post('/:channelId/join', joinChannel);
router.post('/:channelId/leave', leaveChannel);
router.put('/:channelId', updateChannel);
router.delete('/:channelId', deleteChannel);

module.exports = router;
