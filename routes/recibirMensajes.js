const express = require('express');
const {recibirMensaje} = require('../controllers/recibirMensaje.js');


const router = express.Router();

router.post('/', recibirMensaje);

module.exports = router;