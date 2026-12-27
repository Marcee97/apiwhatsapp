const { esperarMensajes } = require("../services/iaQueueService");
const MOTIVOS_ATENCION = { image: "imagen", video: "video", audio: "audio" };
const MENSAJE_DERIVACION =
  "Recibimos tu archivo. Te derivamos con un asesor que te va a responder a la brevedad.";
const {
  guardarMensaje,
  actualizarEstadoMensaje,
  guardarMensajeSaliente,
} = require("../services/messageService");
const { procesarMediaEntrante } = require("../services/mediaEntranteService");
const {
  obtenerEstadoIA,
  obtenerUltimosMensajes,
  obtenerConversacionParaResponder,
  marcarRequiereAtencion,
} = require("../services/conversationService");
const { generarRespuesta } = require("../services/iaService");
const { enviarMensaje } = require("../services/whatsappService");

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

            // Foto o video: se marca el chat, se pausa la IA y se avisa al cliente
            const motivoAtencion = MOTIVOS_ATENCION[mensaje.type];

            if (motivoAtencion) {
              // Descarga y subida en segundo plano (sin await): el webhook responde enseguida
              procesarMediaEntrante(mensaje).catch((error) =>
                console.error("Error en procesarMediaEntrante:", error),
              );

              const esNueva = await marcarRequiereAtencion(
                conversacionId,
                motivoAtencion,
              );

              if (esNueva) {
                try {
                  const respuestaMeta = await enviarMensaje(
                    numero,
                    MENSAJE_DERIVACION,
                  );
                  const whatsappId = respuestaMeta.messages?.[0]?.id;

                  if (whatsappId) {
                    await guardarMensajeSaliente({
                      conversacionId,
                      whatsappId,
                      contenido: MENSAJE_DERIVACION,
                      payload: respuestaMeta,
                      remitente: "ia",
                    });
                  }
                } catch (error) {
                  console.error(
                    "Error al avisar la derivación:",
                    error.response?.data || error.message,
                  );
                }
              }
            }

            // Consultar si la IA está activa para esta conversación
            const estadoIA = await obtenerEstadoIA(conversacionId);

            console.log("Mensaje recibido:", numero);
            console.log("Conversación:", conversacionId);
            console.log("IA activa:", estadoIA?.ia_activa);

            if (estadoIA?.ia_activa) {
              esperarMensajes(conversacionId, async () => {
                // 1. Comprobar que la IA siga activa
                const estadoIA = await obtenerEstadoIA(conversacionId);

                if (!estadoIA?.ia_activa) {
                  console.log("La IA fue pausada. No se enviará respuesta.");
                  return;
                }

                // 2. Obtener los últimos 10 mensajes
                const mensajes = await obtenerUltimosMensajes(
                  conversacionId,
                  10,
                );

                // 3. Preparar el historial para Groq
                const historial = mensajes
                  .filter((mensaje) => mensaje.contenido)
                  .map((mensaje) => ({
                    role:
                      mensaje.direccion === "entrante" ? "user" : "assistant",
                    content: mensaje.contenido,
                  }));

                // 4. Generar respuesta
                const { texto: respuesta, motivo } =
                  await generarRespuesta(historial);

                console.log("Respuesta generada por IA:", respuesta);

                // 5. Volver a comprobar que la IA siga activaa
                const estadoActual = await obtenerEstadoIA(conversacionId);
                if (motivo)
                  await marcarRequiereAtencion(conversacionId, motivo);
                if (!estadoActual?.ia_activa) {
                  console.log("La IA fue pausada durante la generación.");
                  return;
                }

                // 6. Obtener el número del cliente
                const conversacion =
                  await obtenerConversacionParaResponder(conversacionId);

                if (!conversacion) {
                  console.log("No se encontró una conversación abierta.");
                  return;
                }

                // 7. Enviar respuesta por WhatsApp
                const respuestaMeta = await enviarMensaje(
                  conversacion.numero,
                  respuesta,
                );

                const whatsappId = respuestaMeta.messages?.[0]?.id;

                if (!whatsappId) {
                  throw new Error("Meta no devolvió el ID del mensaje.");
                }

                // 8. Guardar respuesta en PostgreSQL
                await guardarMensajeSaliente({
                  conversacionId,
                  whatsappId,
                  contenido: respuesta,
                  payload: respuestaMeta,
                  remitente: "ia",
                });

                console.log(
                  "Respuesta de IA enviada y guardada correctamente.",
                );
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
