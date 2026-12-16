const router = require('express').Router();
const { asyncHandler: h } = require('../middleware/errorHandler');
const { auth, guard } = require('../middleware/auth');
const state = require('../controller/stateController');
const sound = require('../controller/soundController');
const system = require('../controller/systemController');

router.use(require('./authRouter'));
router.get('/state', h(state.getState)); // công khai: màn hình quay thưởng dùng
router.get('/admin/state', auth, h(state.getAdminState)); // kèm đơn vị, phải đăng nhập
router.use('/employees', require('./employeeRouter'));
router.use('/prizes', require('./prizeRouter'));
router.use('/sounds', require('./soundRouter'));
router.use('/backgrounds', require('./backgroundRouter'));
router.use('/event', require('./eventRouter'));
router.use('/draws', require('./drawRouter'));
router.use('/results', require('./resultRouter'));
router.put('/settings', guard, h(sound.saveSettings));
router.get('/backup', guard, h(system.backup));
router.post('/restore', guard, h(system.restore));
router.post('/reset-results', guard, h(system.resetResults));
module.exports = router;
