const pool = require("../config/database");

const buscarProductos = async ({ marca, rodado, talle, color } = {}) => {
    const resultado = await pool.query(`
        SELECT marca, rodado, talle, color, precio,
               COALESCE(stock, 0) > 0 AS disponible
        FROM productos_stock
        WHERE ($1::text IS NULL OR marca ILIKE '%' || $1 || '%')
          AND ($2::text IS NULL OR rodado = $2)
          AND ($3::text IS NULL OR talle ILIKE $3)
          AND ($4::text IS NULL OR color ILIKE '%' || $4 || '%')
        ORDER BY disponible DESC, marca, precio
        LIMIT 10;
    `, [marca || null, rodado ? String(rodado) : null, talle || null, color || null]);

    return resultado.rows;
};
const buscarRepuestos = async ({ texto } = {}) => {
    const resultado = await pool.query(`
        SELECT nombre, marca, precio_venta, cantidad > 0 AS disponible
        FROM repuestos_stock
        WHERE activo
          AND ($1::text IS NULL
               OR nombre ILIKE '%' || $1 || '%'
               OR descripcion ILIKE '%' || $1 || '%')
        ORDER BY disponible DESC, nombre
        LIMIT 10;
    `, [texto || null]);

    return resultado.rows;
};

module.exports = { buscarProductos, buscarRepuestos };