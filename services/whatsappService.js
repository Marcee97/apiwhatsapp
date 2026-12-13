const axios = require("axios");

const enviarMensaje = async (numero, mensaje) => {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    const url = `https://graph.facebook.com/v27.0/${phoneNumberId}/messages`;

    const respuesta = await axios.post(
        url,
        {
            messaging_product: "whatsapp",
            to: numero,
            type: "text",
            text: {
                body: mensaje
            }
        },
        {
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        }
    );

    return respuesta.data;
};
const enviarVideo = async (numero, mediaId, caption = "") => {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    const url = `https://graph.facebook.com/v27.0/${phoneNumberId}/messages`;

    const respuesta = await axios.post(
        url,
        {
            messaging_product: "whatsapp",
            to: numero,
            type: "video",
            video: {
                id: mediaId,
                caption
            }
        },
        {
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        }
    );

    return respuesta.data;
};

module.exports = {
    enviarMensaje,
    enviarVideo
};