const tareasPendientes = new Map();

const esperarMensajes = (conversacionId, callback) => {

    // Si ya existe un temporizador para esta conversación,
    // lo cancelamos.
    if (tareasPendientes.has(conversacionId)) {
        clearTimeout(tareasPendientes.get(conversacionId));
    }

    // Creamos un nuevo temporizador de 5 segundos.
    const temporizador = setTimeout(async () => {

        tareasPendientes.delete(conversacionId);

        try {
            await callback();
        } catch (error) {
            console.error("Error procesando cola de IA:", error);
        }

    }, 5000);

    // Guardamos el temporizador asociado a la conversación.
    tareasPendientes.set(conversacionId, temporizador);
};

module.exports = {
    esperarMensajes
};