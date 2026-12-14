const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { guard } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const c = require('../controller/eventController');

router.use(guard);
router.put('/', h(c.save));                                          // 2 dòng chữ tiêu đề
router.post('/logo/:slot', uploadImage.single('file'), h(c.setLogo)); // logo 1 / 2
router.delete('/logo/:slot', h(c.removeLogo));
module.exports = router;
