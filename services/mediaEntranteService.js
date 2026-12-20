const { actualizarMediaMensaje, marcarErrorMedia } = require("./messageService");

// ⚠ Copiá estos dos valores de tu whatsappService.js (los mismos que usa enviarMensaje)
const TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const VERSION = "v22.0";

const CLOUD = process.env.CLOUDINARY_CLOUD_NAME;
const PRESETS = {
  image: process.env.CLOUDINARY_PRESET_IMAGEN || "bici_imagen",
  video: process.env.CLOUDINARY_PRESET_VIDEO || "bici_video",
   audio: process.env.CLOUDINARY_PRESET_AUDIO || "bici_audio",
};
const RECURSO = { image: "image", video: "video", audio: "video" };
const descargarDeMeta = async (mediaId) => {
  // 1. Meta da una URL temporal para ese archivo
  const info = await fetch(`https://graph.facebook.com/${VERSION}/${mediaId}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });

  if (!info.ok) {
    throw new Error(`Meta no dio la URL del archivo (${info.status})`);
  }

  const { url, mime_type } = await info.json();

  // 2. Se descarga el archivo (la URL también exige el token)
  const archivo = await fetch(url, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });

  if (!archivo.ok) {
    throw new Error(`No se pudo descargar el archivo (${archivo.status})`);
  }

  return {
    buffer: Buffer.from(await archivo.arrayBuffer()),
    mimeType: mime_type,
  };
};

const subirACloudinary = async (buffer, mimeType, tipo) => {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }));
  form.append("upload_preset", PRESETS[tipo]);

  const respuesta = await fetch(
   `https://api.cloudinary.com/v1_1/${CLOUD}/${RECURSO[tipo]}/upload`,
    { method: "POST", body: form },
  );

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.error?.message || `Cloudinary falló (${respuesta.status})`);
  }

  return datos.secure_url;
};

const procesarMediaEntrante = async (mensaje) => {
  const tipo = mensaje.type; // "image" o "video"
  const mediaId = mensaje[tipo]?.id;

  try {
    if (!mediaId) throw new Error("El mensaje no trae el id del archivo");

    const { buffer, mimeType } = await descargarDeMeta(mediaId);
    const url = await subirACloudinary(buffer, mimeType, tipo);

    await actualizarMediaMensaje({ whatsappId: mensaje.id, mediaUrl: url });
  } catch (error) {
    console.error("Error al procesar el archivo entrante:", error.message);
    await marcarErrorMedia({ whatsappId: mensaje.id, detalle: error.message });
  }
};

module.exports = { procesarMediaEntrante };