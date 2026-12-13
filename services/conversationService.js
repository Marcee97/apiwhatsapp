const pool = require("../config/database");

const obtenerConversaciones = async () => {

    const resultado = await pool.query(`
        SELECT
            c.id AS conversacion_id,
            c.estado,
            c.creada_en,

            co.id AS contacto_id,
            co.numero,
            co.nombre,

            ultimo.contenido AS ultimo_mensaje,
            ultimo.tipo AS ultimo_mensaje_tipo,
            ultimo.direccion AS ultima_direccion,
            ultimo.fecha AS fecha_ultimo_mensaje

        FROM conversaciones c

        INNER JOIN contactos co
            ON co.id = c.contacto_id

        LEFT JOIN LATERAL (
            SELECT
                contenido,
                tipo,
                direccion,
                fecha
            FROM mensajes
            WHERE conversacion_id = c.id
            ORDER BY fecha DESC, id DESC
            LIMIT 1
        ) ultimo ON TRUE

        ORDER BY ultimo.fecha DESC NULLS LAST, c.creada_en DESC;
    `);

    return resultado.rows;
};
const obtenerMensajesConversacion = async (conversacionId) => {

    const resultado = await pool.query(`
        SELECT
            m.id,
            m.whatsapp_id,
            m.direccion,
            m.remitente,
            m.tipo,
            m.contenido,
            m.fecha

        FROM mensajes m

        WHERE m.conversacion_id = $1

        ORDER BY m.fecha ASC, m.id ASC;
    `, [conversacionId]);

    return resultado.rows;
};
const obtenerConversacionParaResponder = async (conversacionId) => {

    const resultado = await pool.query(`
        SELECT
            c.id,
            co.numero
        FROM conversaciones c
        INNER JOIN contactos co
            ON co.id = c.contacto_id
        WHERE c.id = $1
        AND c.estado = 'abierta';
    `, [conversacionId]);

    return resultado.rows[0];
};
module.exports = {
    obtenerConversaciones,
    obtenerMensajesConversacion,
    obtenerConversacionParaResponder
};