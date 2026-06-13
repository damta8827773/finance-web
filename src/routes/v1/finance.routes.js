const express = require('express');
const financeController = require('../../controllers/finance.controller');
const requireDamta = require('../../middlewares/requireDamta');
const requireAnyUser = require('../../middlewares/requireAnyUser');
const { uploadCloud } = require('../../config/cloudStorage');

const router = express.Router();

// Read-only routes: both owner & employee
router.get('/grafik', requireAnyUser, financeController.getGrafikBulanan);
router.get('/summary', requireAnyUser, financeController.getSummary);
router.get('/riwayat', requireAnyUser, financeController.getRiwayat);

// Write routes: owner only
router.post('/catat', requireDamta, uploadCloud.single('file'), financeController.catatTransaksi);
router.post('/manual', requireDamta, financeController.catatManual);

module.exports = router;
