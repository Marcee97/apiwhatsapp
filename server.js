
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

app.post("/test-ia", async (req, res) => {
    try {
        const respuesta = await generarRespuesta([
            { role: "user", content: req.body.mensaje },
        ]);
        res.json({ respuesta });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});
const server = http.createServer(app);
iniciarSockets(server);

server.listen(PORT, () => {
    console.log(`Servidor escuchando en puerto ${PORT}`);
});