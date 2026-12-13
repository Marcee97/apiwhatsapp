const express = require("express");
const {
  enviarMensajeController,
  obtenerConversacionesController,
  obtenerMensajesConversacionController,
  cambiarEstadoIAController,
} = require("../controllers/messageControllers.js");
const router = express.Router();

router.post("/send", enviarMensajeController);
router.get("/conversations", obtenerConversacionesController);
router.get("/conversations/:id", obtenerMensajesConversacionController);
router.patch("/conversations/:id/ia", cambiarEstadoIAController);

module.exports = router;
