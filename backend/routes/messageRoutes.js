const { Router } = require('express');
const { sendMessage, getMessages, updateMessage, deleteMessage } = require('../controllers/messageController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = Router();
router.use(requireAuth);

router.post('/', sendMessage);
router.get('/', getMessages);
router.put('/:messageId', updateMessage);
router.delete('/:messageId', deleteMessage);

module.exports = router;
