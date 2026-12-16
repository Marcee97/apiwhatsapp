
const recibirMensaje = (req, res) => {
    console.log(req.body, "respuesta de webhookk");
    return res.sendStatus(200);
}

module.exports = {
    recibirMensaje
};