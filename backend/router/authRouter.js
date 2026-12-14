const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const c = require('../controller/authController');

router.post('/login', h(c.login));
module.exports = router;
