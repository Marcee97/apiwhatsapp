require("dotenv").config();

const { generarRespuesta } = require("./services/iaService");

const probarIA = async () => {
    try {
        const respuesta = await generarRespuesta([
            {
                role: "user",
                content: "Hola, ¿qué tipos de bicicletas venden?"
            }
        ]);

        console.log("Respuesta de la IA:", respuesta);

    } catch (error) {
        console.error("Error al consultar Groq:", error.message);
    }
};

probarIA();