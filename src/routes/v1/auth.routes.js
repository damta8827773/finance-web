const express = require('express');
const { loginGoogle, logout, cekAuth } = require('../../controllers/auth.controller');
const requireAnyUser = require('../../middlewares/requireAnyUser');

const router = express.Router();

router.post('/login', loginGoogle);
router.post('/logout', logout);
router.get('/cek-status', requireAnyUser, cekAuth);

module.exports = router;
