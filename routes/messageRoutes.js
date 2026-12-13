const express = require("express");
const { enviarMensajeController, obtenerConversacionesController } = require("../controllers/messageControllers.js");

const router = express.Router();

router.post("/send", enviarMensajeController);
router.get("/conversations", obtenerConversacionesController);

module.exports = router;