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
    const entries = req.body.entry || [];

    for (const entry of entries) {
        for (const change of entry.changes || []) {

            const value = change.value;

            if (value.messages) {
                for (const mensaje of value.messages) {

                    const numero = mensaje.from;
                    const tipo = mensaje.type;
                    const id = mensaje.id;

                    console.log("Nuevo mensaje recibido");
                    console.log("Número:", numero);
                    console.log("Tipo:", tipo);
                    console.log("ID:", id);

                    if (tipo === "text") {
                        const texto = mensaje.text.body;

                        console.log("Mensaje:", texto);
                    }
                }
            }
        }
    }

    return res.sendStatus(200);
};


module.exports = {
    verificarWebhook,
    recibirMensaje
};