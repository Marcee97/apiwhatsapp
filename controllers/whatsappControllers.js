const { guardarMensaje } = require("../services/messageService");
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

const recibirMensaje = async (req, res) => {
    try {
        const entries = req.body.entry || [];

        for (const entry of entries) {
            for (const change of entry.changes || []) {

                const value = change.value;

                if (value.messages) {
                    for (const mensaje of value.messages) {

                        const numero = mensaje.from;

                        const contacto = value.contacts?.find(
                            c => c.wa_id === numero
                        );

                        const nombre = contacto?.profile?.name;

                        await guardarMensaje({
                            numero,
                            nombre,
                            mensaje
                        });

                        console.log("Mensaje procesado:", numero);
                    }
                }
            }
        }

        return res.sendStatus(200);

    } catch (error) {
        console.error("Error procesando mensaje:", error);

        return res.sendStatus(500);
    }
};


module.exports = {
    verificarWebhook,
    recibirMensaje
};