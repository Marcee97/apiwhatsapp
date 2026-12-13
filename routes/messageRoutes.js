const express = require("express");
const {
    enviarMensajeController,
    obtenerConversacionesController,
    obtenerMensajesConversacionController
} = require("../controllers/messageControllers.js");
const router = express.Router();

router.post("/send", enviarMensajeController);
router.get("/conversations", obtenerConversacionesController);
router.get(
    "/conversations/:id",
    obtenerMensajesConversacionController
);

module.exports = router;