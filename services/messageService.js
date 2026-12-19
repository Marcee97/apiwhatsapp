const pool = require("../config/database");
const { emitir } = require("./socketService");
const { marcarAtendida } = require("./conversationService");
const guardarMensaje = async ({ numero, nombre, mensaje }) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Buscar o crear el contacto
        const contacto = await client.query(
            `
            INSERT INTO contactos (numero, nombre)
            VALUES ($1, $2)
            ON CONFLICT (numero)
            DO UPDATE SET nombre = COALESCE(EXCLUDED.nombre, contactos.nombre)
            RETURNING id;
            `,
            [numero, nombre || null]
        );

        const contactoId = contacto.rows[0].id;

        // 2. Buscar o crear una conversación abierta
        const conversacion = await client.query(
            `
            INSERT INTO conversaciones (contacto_id, estado)
            VALUES ($1, 'abierta')
            ON CONFLICT (contacto_id) WHERE estado = 'abierta'
            DO UPDATE SET estado = 'abierta'
            RETURNING id;
            `,
            [contactoId]
        );

        const conversacionId = conversacion.rows[0].id;

        // 3. Guardar el mensaje
       const contenido = mensaje.type === "text"
    ? mensaje.text.body
    : mensaje[mensaje.type]?.caption ?? null;

        await client.query(
            `
            INSERT INTO mensajes (
                conversacion_id,
                whatsapp_id,
                direccion,
                remitente,
                tipo,
                contenido,
                payload
            )
            VALUES ($1, $2, 'entrante', 'cliente', $3, $4, $5)
            ON CONFLICT (whatsapp_id) DO NOTHING;
            `,
            [
                conversacionId,
                mensaje.id,
                mensaje.type,
                contenido,
                mensaje
            ]
        );

       await client.query("COMMIT");

emitir("panel:actualizar", { conversacionId });

console.log("Mensaje guardado correctamentee");
return conversacionId;

        console.log("Mensaje guardado correctamente");
        return conversacionId;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};
const guardarMensajeSaliente = async ({
    conversacionId,
    whatsappId,
    contenido,
    payload,
    remitente = "empleado",
    tipo = "text",
    mediaUrl = null,
}) => {
    await pool.query(`
        INSERT INTO mensajes (
            conversacion_id,
            whatsapp_id,
            direccion,
            remitente,
            tipo,
            contenido,
            payload,
            estado_envio,
            estado_actualizado_en,
            media_url
        )
        VALUES ($1, $2, 'saliente', $3, $4, $5, $6, 'sent', NOW(), $7);
    `, [
        conversacionId,
        whatsappId,
        remitente,
        tipo,
        contenido,
        payload,
        mediaUrl
    ]);
        if (remitente === "empleado") {
        await marcarAtendida(conversacionId);
    }

    emitir("panel:actualizar", { conversacionId });
};

const actualizarMediaMensaje = async ({ whatsappId, mediaUrl }) => {
    const resultado = await pool.query(`
        UPDATE mensajes
        SET media_url = $1,
            error_detalle = NULL
        WHERE whatsapp_id = $2
        AND direccion = 'entrante'
        RETURNING conversacion_id;
    `, [mediaUrl, whatsappId]);

    if (resultado.rows[0]) {
        emitir("panel:actualizar", { conversacionId: resultado.rows[0].conversacion_id });
    }
};

const marcarErrorMedia = async ({ whatsappId, detalle }) => {
    const resultado = await pool.query(`
        UPDATE mensajes
        SET error_detalle = $1
        WHERE whatsapp_id = $2
        AND direccion = 'entrante'
        RETURNING conversacion_id;
    `, [detalle, whatsappId]);

    if (resultado.rows[0]) {
        emitir("panel:actualizar", { conversacionId: resultado.rows[0].conversacion_id });
    }
};
const actualizarEstadoMensaje = async ({
    whatsappId,
    estado,
    errorDetalle,
    fecha
}) => {

    const resultado = await pool.query(`
        UPDATE mensajes
        SET
            estado_envio = $1,
            error_detalle = $2,
            estado_actualizado_en = $3
        WHERE whatsapp_id = $4
        AND direccion = 'saliente'
        RETURNING id;
    `, [
        estado,
        errorDetalle,
        fecha,
        whatsappId
    ]);
if (resultado.rowCount > 0) {
    emitir("panel:actualizar");
}

    return resultado.rowCount;
};

module.exports = {
    guardarMensaje,
    guardarMensajeSaliente,
    actualizarEstadoMensaje,
    actualizarMediaMensaje,
    marcarErrorMedia
};