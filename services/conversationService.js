const pool = require("../config/database");
const { emitir } = require("./socketService");
const obtenerConversaciones = async () => {

    const resultado = await pool.query(`
        SELECT
            c.id AS conversacion_id,
            c.estado,
            c.ia_activa,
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
            m.media_url,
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
const cambiarEstadoIA = async (conversacionId, iaActiva) => {
    const resultado = await pool.query(`
        UPDATE conversaciones
        SET ia_activa = $1,
            ia_actualizada_en = NOW()
        WHERE id = $2
        AND estado = 'abierta'
        RETURNING id, ia_activa, ia_actualizada_en;
    `, [iaActiva, conversacionId]);
  const fila = resultado.rows[0];

    if (fila) {
        emitir("panel:actualizar", { conversacionId });
    }

    return fila;
};
const obtenerEstadoIA = async (conversacionId) => {
    const resultado = await pool.query(`
        SELECT id, ia_activa
        FROM conversaciones
        WHERE id = $1;
    `, [conversacionId]);

    return resultado.rows[0];
};
const obtenerUltimosMensajes = async (conversacionId, cantidad = 10) => {
    const resultado = await pool.query(`
        SELECT
            direccion,
            remitente,
            tipo,
            contenido,
            fecha
        FROM mensajes
        WHERE conversacion_id = $1
        ORDER BY fecha DESC, id DESC
        LIMIT $2;
    `, [conversacionId, cantidad]);

    return resultado.rows.reverse();
};
module.exports = {
    obtenerConversaciones,
    obtenerMensajesConversacion,
    obtenerConversacionParaResponder,
    cambiarEstadoIA,
    obtenerEstadoIA,
    obtenerUltimosMensajes
};