
require("dotenv").config();
const express = require("express");
const http = require("http");
const { iniciarSockets } = require("./services/socketService");
const { generarRespuesta } = require("./services/iaService");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Router principal
const routes = require("./routes");

app.use("/", routes);

app.get("/", (req, res) => {
    res.send("Servidor funcionando");
});


const server = http.createServer(app);
iniciarSockets(server);

server.listen(PORT, () => {
    console.log(`Servidor escuchando en puerto ${PORT}`);
});