const { Router } = require('express');
const { getUsers, getUserById } = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = Router();
router.use(requireAuth);

router.get('/', getUsers);
router.get('/:id', getUserById);

module.exports = router;
