const { Server } = require("socket.io");

let io = null;

const iniciarSockets = (server) => {
  io = new Server(server, {
    cors: { origin: process.env.FRONT_URL || "*" },
  });

  // Acá va después la validación de la clave de acceso:
  // io.use((socket, next) => { ... });

  io.on("connection", (socket) => {
    console.log("Panel conectado:", socket.id);
    socket.on("disconnect", () => {
      console.log("Panel desconectado:", socket.id);
    });
  });
};

// Nunca tira error: si falla el socket, el webhook y los envíos siguen igual
const emitir = (evento, datos = {}) => {
  try {
    if (io) io.emit(evento, datos);
  } catch (error) {
    console.error("Error al emitir por socket:", error);
  }
};

module.exports = { iniciarSockets, emitir };