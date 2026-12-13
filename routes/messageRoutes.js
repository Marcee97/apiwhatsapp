const express = require("express");
const { enviarMensajeController } = require("../controllers/messageControllers.js");

const router = express.Router();

router.post("/send", enviarMensajeController);

module.exports = router;