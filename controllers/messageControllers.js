const { enviarMensaje } = require("../services/whatsappService.js");
const {
    obtenerConversaciones,
    obtenerMensajesConversacion
} = require("../services/conversationService");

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
const obtenerConversacionesController = async (req, res) => {
    try {

        const conversaciones = await obtenerConversaciones();

        return res.status(200).json({
            total: conversaciones.length,
            conversaciones
        });

    } catch (error) {

        console.error("Error al obtener conversaciones:", error);

        return res.status(500).json({
            error: "No se pudieron obtener las conversaciones"
        });
    }
};
const obtenerMensajesConversacionController = async (req, res) => {
    try {

        const conversacionId = Number(req.params.id);

        if (!Number.isInteger(conversacionId) || conversacionId <= 0) {
            return res.status(400).json({
                error: "ID de conversación inválido"
            });
        }

        const mensajes = await obtenerMensajesConversacion(conversacionId);

        return res.status(200).json({
            conversacion_id: conversacionId,
            total: mensajes.length,
            mensajes
        });

    } catch (error) {

        console.error("Error al obtener mensajes:", error);

        return res.status(500).json({
            error: "No se pudieron obtener los mensajes"
        });
    }
};

module.exports = {
    enviarMensajeController,
    obtenerConversacionesController,
    obtenerMensajesConversacionController
};