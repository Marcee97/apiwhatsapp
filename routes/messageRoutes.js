const express = require("express");
const {
  enviarMensajeController,
  obtenerConversacionesController,
  obtenerMensajesConversacionController,
  cambiarEstadoIAController, enviarMediaController
} = require("../controllers/messageControllers.js");
const upload = require("../config/multer");

const { enviarVideoController } = require("../controllers/messageControllers.js");
const router = express.Router();

router.post("/send", enviarMensajeController);
router.post("/send-video", upload.single("video"), enviarVideoController);
router.get("/conversations", obtenerConversacionesController);
router.get("/conversations/:id", obtenerMensajesConversacionController);
router.patch("/conversations/:id/ia", cambiarEstadoIAController);
router.post("/send-media", enviarMediaController);
module.exports = router;
