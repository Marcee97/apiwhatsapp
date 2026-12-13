const { esperarMensajes } = require("../services/iaQueueService");
const {
  guardarMensaje,
  actualizarEstadoMensaje,
} = require("../services/messageService");
const {
  obtenerEstadoIA,
  obtenerUltimosMensajes,
} = require("../services/conversationService");
const { generarRespuesta } = require("../services/iaService");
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

        // Procesar mensajes entrantes
        if (value.messages) {
          for (const mensaje of value.messages) {
            const numero = mensaje.from;

            const contacto = value.contacts?.find((c) => c.wa_id === numero);

            const nombre = contacto?.profile?.name;

            const conversacionId = await guardarMensaje({
              numero,
              nombre,
              mensaje,
            });

            // Consultar si la IA está activa para esta conversación
            const estadoIA = await obtenerEstadoIA(conversacionId);

            console.log("Mensaje recibido:", numero);
            console.log("Conversación:", conversacionId);
            console.log("IA activa:", estadoIA?.ia_activa);

            if (estadoIA?.ia_activa) {
              esperarMensajes(conversacionId, async () => {
                const mensajes = await obtenerUltimosMensajes(
                  conversacionId,
                  10,
                );

                const historial = mensajes.map((mensaje) => ({
                  role: mensaje.direccion === "entrante" ? "user" : "assistant",
                  content: mensaje.contenido,
                }));

                const respuesta = await generarRespuesta(historial);

                console.log("Respuesta generada poor IA:", respuesta);
              });
            }
          }
        }

        // Procesar estados de mensajes salientes
        if (value.statuses) {
          for (const status of value.statuses) {
            const whatsappId = status.id;
            const estado = status.status;

            const fecha = status.timestamp
              ? new Date(Number(status.timestamp) * 1000)
              : new Date();

            const errorDetalle = status.errors
              ? JSON.stringify(status.errors)
              : null;

            const actualizados = await actualizarEstadoMensaje({
              whatsappId,
              estado,
              errorDetalle,
              fecha,
            });

            console.log("Actualización de estado:");
            console.log("ID:", whatsappId);
            console.log("Estado:", estado);

            if (actualizados === 0) {
              console.log("No se encontró el mensaje en PostgreSQL");
            }
          }
        }
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("Error procesando webhook:", error);

    return res.sendStatus(500);
  }
};

module.exports = {
  verificarWebhook,
  recibirMensaje,
};
