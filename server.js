
const express = require("express");
require("dotenv").config();

const app = express();

app.use(express.json());

const express = require("express");
require("dotenv").config();



app.use(express.json());

const PORT = process.env.PORT || 3000;

const whatsappRoutes = require("./routes/whatsappRoutes");

app.use("/", whatsappRoutes);


app.get("/", (req, res) => {
    res.send("Servidor funcionando");
});


app.listen(PORT, () => {
    console.log(`Servidor escuchando en puerto ${PORT}`);
});