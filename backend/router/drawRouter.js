const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const c = require('../controller/drawController');

// Công khai: màn hình quay thưởng không cần đăng nhập
router.post('/confirm', h(c.confirm)); // Xác nhận kết quả lượt quay đang chờ
router.post('/skip', h(c.skip));       // Bỏ qua: hủy kết quả lượt quay đang chờ
module.exports = router;
