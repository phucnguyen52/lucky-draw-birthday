const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { guard } = require('../middleware/auth');
const { uploadImage, uploadMem } = require('../middleware/upload');
const c = require('../controller/employeeController');

router.use(guard);
router.get('/export', h(c.exportExcel));
router.post('/import', uploadMem.single('file'), h(c.importExcel));
router.post('/bulk-delete', h(c.bulkDelete)); // xóa nhiều nhân viên
router.post('/tickets', h(c.addTickets)); // thêm hàng loạt mã dự thưởng
router.post('/', h(c.create));
router.put('/:id', h(c.update));
router.delete('/:id', h(c.remove));
router.post('/:id/avatar', uploadImage.single('file'), h(c.uploadAvatar));
router.post('/:id/link', h(c.link));    // gắn dòng chỉ có mã dự thưởng vào nhân viên có sẵn
router.put('/:id/prize', h(c.setPrize)); // gán giải thủ công từ dropdown
module.exports = router;
