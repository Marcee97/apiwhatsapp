const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const generarRespuesta = async (mensajes) => {
  const respuesta = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL,

    messages: [
      {
        role: "system",
        content: `
        Sos el asistente virtual de una bicicletería.

        Tu función es atender consultas de clientes sobre el negocio.

        REGLAS:
        - Respondé en español argentino.
        - Sé amable, claro y breve.
        - No inventes productos, precios, stock ni servicios.
        - Si no tenés información sobre algo, decí que necesitás confirmarlo.
        - No respondas consultas que no estén relacionadas con la bicicletería.
    `,
      },
      ...mensajes,
    ],

    temperature: 0.7,
  });

  return respuesta.choices[0].message.content;
};

module.exports = {
  generarRespuesta,
};
