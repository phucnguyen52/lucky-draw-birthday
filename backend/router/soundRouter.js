const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { guard } = require('../middleware/auth');
const { uploadSound } = require('../middleware/upload');
const c = require('../controller/soundController');

router.use(guard);
router.post('/', uploadSound.single('file'), h(c.create));
router.put('/:id', h(c.rename));
router.post('/:id/file', uploadSound.single('file'), h(c.replaceFile));
router.delete('/:id', h(c.remove));
module.exports = router;
