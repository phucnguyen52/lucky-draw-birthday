const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { guard } = require('../middleware/auth');
const c = require('../controller/resultController');

router.use(guard);
router.get('/export', h(c.exportExcel));
router.post('/bulk-delete', h(c.bulkDelete));
module.exports = router;
