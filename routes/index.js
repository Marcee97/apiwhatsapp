
const express = require("express");
const router = express.Router();

// Importar routers
const whatsappRoutes = require("./whatsappRoutes");
const messageRoutes = require("./messageRoutes");

// Registrar rutas
router.use("/", whatsappRoutes);
router.use("/messages", messageRoutes);

module.exports = router;


