require("dotenv").config();

const pool = require("./config/database");

const probarConexion = async () => {
    try {
        const resultado = await pool.query("SELECT NOW()");

        console.log("Conexión exitosa con PostgreSQL");
        console.log("Fecha y hora de la base de datos:", resultado.rows[0].now);

    } catch (error) {
     console.error("Error completo:", error);
console.error("Código:", error.code);
console.error("Mensaje:", error.message);

    } finally {
        await pool.end();
    }
};

probarConexion();