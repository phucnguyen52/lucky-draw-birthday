const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { guard } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const c = require('../controller/prizeController');

// Quay thưởng: công khai cho màn hình quay (không cần đăng nhập).
// Riêng trường hợp chỉ định người trúng (employeeIds - giải thủ công ở trang quản trị) vẫn bắt buộc quyền quản trị.
const runGuard = (req, res, next) => {
  let i = 0;
  const step = (err) => (err || i >= guard.length ? next(err) : guard[i++](req, res, step));
  step();
};
router.post('/:id/draw', (req, res, next) => {
  const ids = req.body && req.body.employeeIds;
  return Array.isArray(ids) && ids.length ? runGuard(req, res, next) : next();
}, h(c.draw));

router.use(guard);
router.post('/', h(c.create));
router.put('/:id', h(c.update));
router.delete('/:id', h(c.remove));
router.post('/:id/image', uploadImage.single('file'), h(c.uploadImage));
module.exports = router;
