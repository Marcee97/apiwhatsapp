const { enviarMensaje } = require("../services/whatsappService");

const { guardarMensajeSaliente } = require("../services/messageService");

const {
  obtenerConversaciones,
  obtenerMensajesConversacion,
  obtenerConversacionParaResponder,
  cambiarEstadoIA,
} = require("../services/conversationService");

const enviarMensajeController = async (req, res) => {
  let envioRealizado = false;

  try {
    const { conversacion_id, mensaje } = req.body;

    const conversacionId = Number(conversacion_id);

    if (
      !Number.isInteger(conversacionId) ||
      conversacionId <= 0 ||
      typeof mensaje !== "string" ||
      !mensaje.trim()
    ) {
      return res.status(400).json({
        error: "La conversación y el mensaje son obligatorios",
      });
    }

    // 1. Buscar la conversación y el número del cliente
    const conversacion = await obtenerConversacionParaResponder(conversacionId);

    if (!conversacion) {
      return res.status(404).json({
        error: "No se encontró una conversación abierta",
      });
    }
// 2. Pausar la IA porque intervino un empleado
await cambiarEstadoIA(conversacionId, false);
    // 2. Enviar el mensaje por WhatsApp
    const respuesta = await enviarMensaje(conversacion.numero, mensaje.trim());

    envioRealizado = true;

    // 3. Obtener el ID que devuelve Meta
    const whatsappId = respuesta.messages?.[0]?.id;

    if (!whatsappId) {
      throw new Error("Meta no devolvió el ID del mensaje");
    }

    // 4. Guardar el mensaje en PostgreSQL
    await guardarMensajeSaliente({
      conversacionId,
      whatsappId,
      contenido: mensaje.trim(),
      payload: respuesta,
    });

    return res.status(200).json({
      mensaje: "Mensaje enviado y guardado correctamente",
      whatsapp_id: whatsappId,
    });
  } catch (error) {
    console.error(
      "Error al enviar mensaje:",
      error.response?.data || error.message,
    );

    if (envioRealizado) {
      return res.status(500).json({
        error:
          "El mensaje fue enviado por WhatsApp, pero no pudo guardarse correctamente",
        enviado: true,
        guardado: false,
      });
    }

    return res.status(500).json({
      error: "No se pudo enviar el mensaje",
      enviado: false,
    });
  }
};
const obtenerConversacionesController = async (req, res) => {
  try {
    const conversaciones = await obtenerConversaciones();

    return res.status(200).json({
      total: conversaciones.length,
      conversaciones,
    });
  } catch (error) {
    console.error("Error al obtener conversaciones:", error);

    return res.status(500).json({
      error: "No se pudieron obtener las conversaciones",
    });
  }
};
const obtenerMensajesConversacionController = async (req, res) => {
  try {
    const conversacionId = Number(req.params.id);

    if (!Number.isInteger(conversacionId) || conversacionId <= 0) {
      return res.status(400).json({
        error: "ID de conversación inválido",
      });
    }

    const mensajes = await obtenerMensajesConversacion(conversacionId);

    return res.status(200).json({
      conversacion_id: conversacionId,
      total: mensajes.length,
      mensajes,
    });
  } catch (error) {
    console.error("Error al obtener mensajes:", error);

    return res.status(500).json({
      error: "No se pudieron obtener los mensajes",
    });
  }
};
const cambiarEstadoIAController = async (req, res) => {
  try {
    const conversacionId = Number(req.params.id);
    const { ia_activa } = req.body;

    if (!Number.isInteger(conversacionId) || conversacionId <= 0) {
      return res.status(400).json({
        error: "ID de conversación inválido",
      });
    }

    if (typeof ia_activa !== "boolean") {
      return res.status(400).json({
        error: "ia_activa debe ser true o false",
      });
    }

    const resultado = await cambiarEstadoIA(conversacionId, ia_activa);

    if (!resultado) {
      return res.status(404).json({
        error: "Conversación inexistente o cerrada",
      });
    }

    return res.status(200).json({
      mensaje: ia_activa
        ? "IA reactivada correctamente"
        : "IA pausada correctamente",
      conversacion: resultado,
    });
  } catch (error) {
    console.error("Error cambiando estado de IA:", error);

    return res.status(500).json({
      error: "Error interno del servidor",
    });
  }
};
module.exports = {
  enviarMensajeController,
  obtenerConversacionesController,
  obtenerMensajesConversacionController,
  cambiarEstadoIAController,
};
