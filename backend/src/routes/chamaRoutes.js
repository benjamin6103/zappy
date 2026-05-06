const express = require('express');
const { createChama, contribute, getChamas } = require('../controllers/chamaController');

const router = express.Router();

router.post('/', createChama);
router.post('/contribute', contribute);
router.get('/', getChamas);

module.exports = router;