const verificarWebhook = (req, res) => {
    const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
        return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
};


const recibirMensaje = (req, res) => {
    console.log("Notificación recibida:");
    console.log(JSON.stringify(req.body, null, 2));

    return res.sendStatus(200);
};


module.exports = {
    verificarWebhook,
    recibirMensaje
};