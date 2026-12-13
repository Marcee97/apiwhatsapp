
const axios = require("axios");
const FormData = require("form-data");

const subirVideo = async (archivo) => {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;

    const formulario = new FormData();

    formulario.append("messaging_product", "whatsapp");

    formulario.append("file", archivo.buffer, {
        filename: archivo.originalname,
        contentType: archivo.mimetype
    });

    const url = `https://graph.facebook.com/v27.0/${phoneNumberId}/media`;

    const respuesta = await axios.post(url, formulario, {
        headers: {
            Authorization: `Bearer ${token}`,
            ...formulario.getHeaders()
        }
    });

    return respuesta.data.id;
};

module.exports = { subirVideo };
