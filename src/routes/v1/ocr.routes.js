const express = require('express');
const ocrController = require('../../controllers/ocr.controller');
const requireDamta = require('../../middlewares/requireDamta');
const { uploadCloud } = require('../../config/cloudStorage');

const router = express.Router();

// Gembok dipasang di sini, foto di-upload ke Cloud, lalu di-scan
router.post('/scan', requireDamta, uploadCloud.single('foto'), ocrController.scanImage);

module.exports = router;