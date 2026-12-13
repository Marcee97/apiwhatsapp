const { enviarMensaje } = require("../services/whatsappService.js");

const enviarMensajeController = async (req, res) => {
    try {
        const { numero, mensaje } = req.body;

        if (!numero || !mensaje) {
            return res.status(400).json({
                error: "El número y el mensaje son obligatorios"
            });
        }

        const respuesta = await enviarMensaje(numero, mensaje);

        return res.status(200).json({
            mensaje: "Mensaje enviado correctamente",
            data: respuesta
        });

    } catch (error) {
        console.error("Error al enviar mensaje:", error.response?.data || error.message);

        return res.status(500).json({
            error: "No se pudo enviar el mensaje"
        });
    }
};

module.exports = {
    enviarMensajeController
};