require("dotenv").config();
const pool = require("./database");

const crearTablas = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS contactos (
                id SERIAL PRIMARY KEY,
                numero VARCHAR(20) UNIQUE NOT NULL,
                nombre VARCHAR(100),
                creado_en TIMESTAMP DEFAULT NOW()
            );
        `);

    await pool.query(`
            CREATE TABLE IF NOT EXISTS conversaciones (
                id SERIAL PRIMARY KEY,
                contacto_id INTEGER NOT NULL REFERENCES contactos(id),
                estado VARCHAR(20) DEFAULT 'abierta',
                creada_en TIMESTAMP DEFAULT NOW(),
                finalizada_en TIMESTAMP
            );
        `);
    await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS una_conversacion_abierta_por_contacto
    ON conversaciones(contacto_id)
    WHERE estado = 'abierta';
`);

    await pool.query(`
            CREATE TABLE IF NOT EXISTS mensajes (
                id SERIAL PRIMARY KEY,
                conversacion_id INTEGER NOT NULL REFERENCES conversaciones(id),
                whatsapp_id VARCHAR(255) UNIQUE,
                direccion VARCHAR(10) NOT NULL,
                remitente VARCHAR(20) NOT NULL,
                tipo VARCHAR(20) NOT NULL,
                contenido TEXT,
                fecha TIMESTAMP DEFAULT NOW(),
                payload JSONB
            );
        `);
    await pool.query(`
    ALTER TABLE mensajes
    ADD COLUMN IF NOT EXISTS estado_envio VARCHAR(20),
    ADD COLUMN IF NOT EXISTS error_detalle TEXT,
    ADD COLUMN IF NOT EXISTS estado_actualizado_en TIMESTAMP;
    ALTER TABLE mensajes ADD COLUMN IF NOT EXISTS media_url TEXT;
`);

    await pool.query(`
    ALTER TABLE conversaciones
    ADD COLUMN IF NOT EXISTS ia_activa BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS ia_actualizada_en TIMESTAMP;
`);
 await pool.query(`
   ALTER TABLE conversaciones
ADD COLUMN IF NOT EXISTS requiere_atencion BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS motivo_atencion VARCHAR(20),
ADD COLUMN IF NOT EXISTS atencion_desde TIMESTAMP;
  `);
    console.log("Tablas creadas correctamente");
  } catch (error) {
    console.error("Error al crear las tablas:", error);
  } finally {
    await pool.end();
  }
 
  console.log("Tabla de usuarios creada correctamente");
};

crearTablas();
