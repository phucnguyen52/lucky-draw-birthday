const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { guard } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const c = require('../controller/backgroundController');

router.use(guard);
router.post('/', uploadImage.single('file'), h(c.create));
router.post('/deactivate', h(c.deactivate));
router.post('/:id/activate', h(c.activate));
router.put('/:id', h(c.rename));
router.delete('/:id', h(c.remove));
module.exports = router;
