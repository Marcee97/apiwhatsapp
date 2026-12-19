const pool = require("../config/database");
const { emitir } = require("./socketService");

const obtenerConversaciones = async () => {

    const resultado = await pool.query(`
        SELECT
            c.id AS conversacion_id,
            c.estado,
            c.ia_activa,
            c.creada_en,
            c.requiere_atencion,
            c.motivo_atencion,
            c.atencion_desde,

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

      ORDER BY c.requiere_atencion DESC, ultimo.fecha DESC NULLS LAST, c.creada_en DESC;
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
            m.error_detalle,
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
const marcarRequiereAtencion = async (conversacionId, motivo) => {
    // Solo marca si todavía no estaba marcada: así el aviso al cliente sale una sola vez
    const resultado = await pool.query(`
        UPDATE conversaciones
        SET requiere_atencion = TRUE,
            motivo_atencion = $1,
            atencion_desde = NOW()
        WHERE id = $2
        AND estado = 'abierta'
        AND requiere_atencion = FALSE
        RETURNING id;
    `, [motivo, conversacionId]);

    // En cualquier caso la IA queda pausada (esta función también avisa por socket)
    await cambiarEstadoIA(conversacionId, false);

    return resultado.rowCount > 0; // true = recién se marcó
};

const marcarAtendida = async (conversacionId) => {
    const resultado = await pool.query(`
        UPDATE conversaciones
        SET requiere_atencion = FALSE,
            motivo_atencion = NULL,
            atencion_desde = NULL
        WHERE id = $1
        AND requiere_atencion = TRUE
        RETURNING id;
    `, [conversacionId]);

    if (resultado.rowCount > 0) {
        emitir("panel:actualizar", { conversacionId });
    }

    return resultado.rowCount > 0;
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
    obtenerUltimosMensajes,
    marcarRequiereAtencion,
    marcarAtendida
};