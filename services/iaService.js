const Groq = require("groq-sdk");
const { buscarProductos, buscarRepuestos } = require("./productoService");
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const tools = [
  {
    type: "function",
    function: {
      name: "derivar_a_asesor",
      description:
        "Usar cuando el cliente pide hablar con una persona, quiere comprar o reservar, o informa una falla, rotura o problema con su bicicleta o con algo que compró (por ejemplo: se desinfla, no frenan los frenos, se sale la cadena, llegó dañado). También reclamos, garantía o devoluciones.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "buscar_productos",
      description:
       "SOLO bicicletas completas. Nunca usarla para partes como llantas, cámaras, cubiertas, frenos o cadenas.",
      parameters: {
        type: "object",
        properties: {
          marca: { type: "string" },
          rodado: {
            type: "string",
            description: "Solo el número como texto, ej: '29'",
          },
          talle: { type: "string" },
          color: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "buscar_repuestos",
      description:"Repuestos y accesorios sueltos: llantas, cámaras, cubiertas, frenos, cadenas, manubrios, pedales, etc.",
      parameters: {
        type: "object",
        properties: {
          texto: {
            type: ["string", "null"],
            description: "Una sola palabra en singular, ej: 'manubrio'",
          },
        },
      },
    },
  },
];
const PROMPT = `
Sos el asistente virtual de una bicicletería.

Tu función es atender consultas de clientes sobre el negocio.

REGLAS:
- Respondé en español argentino.
- Sé amable, claro y breve.
- No inventes productos, precios, stock ni servicios.
- Si no tenés información sobre algo, decí que necesitás confirmarlo.
- No respondas consultas que no estén relacionadas con la bicicletería.
- Para precios o stock de bicicletas usá buscar_productos, y para repuestos o accesorios, buscar_repuestos.
- Si la marca pedida no tiene stock y vienen alternativas, ofrecelas aclarando que son de otra marca.
- Si no hay nada, decilo y preguntá si quiere hablar con un asesor.
- Si el cliente pide una persona, quiere comprar, o cuenta un problema, falla o reclamo, usá derivar_a_asesor. En esos casos no ofrezcas productos ni pidas datos.
- Nunca ofrezcas reservas.
- Si el cliente cuenta un problema o falla, usá derivar_a_asesor de inmediato. No le ofrezcas repuestos, no diagnostiques ni le pidas rodado o marca, y no prometas garantía.
- Escribí como en un chat de WhatsApp: nunca uses tablas, títulos ni doble asterisco.
- Para listar productos usá una línea por cada uno, con este formato:
• Nombre - $precio
- Mostrá solo los disponibles y como máximo 5. No escribas una columna ni la palabra "Disponible".
`;
const generarRespuesta = async (mensajes) => {
  const historial = [{ role: "system", content: PROMPT }, ...mensajes];
  let motivo = null;

  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const respuesta = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL,
      temperature: 0.3,
      tools,
      messages: historial,
    });
    const mensaje = respuesta.choices[0].message;

    if (!mensaje.tool_calls?.length) {
      return { texto: mensaje.content, motivo };
    }

    historial.push({
      role: "assistant",
      content: mensaje.content,
      tool_calls: mensaje.tool_calls,
    });

    for (const llamada of mensaje.tool_calls) {
      let resultado;

      if (llamada.function.name === "derivar_a_asesor") {
        motivo = "pedido_cliente";
        resultado =
          "Derivado. Avisale que un asesor le va a responder. No busques productos.";
      } else if (llamada.function.name === "buscar_repuestos") {
        try {
          const filtros = JSON.parse(llamada.function.arguments || "{}") || {};
          console.log("Repuestos:", filtros);
          resultado = await buscarRepuestos(filtros);
        } catch (error) {
          console.error("Error al buscar repuestos:", error);
          resultado = { error: "No se pudo consultar el stock" };
        }
      } else {
        try {
          const filtros = JSON.parse(llamada.function.arguments || "{}") || {};
          console.log("Filtros:", filtros);
          resultado = await buscarProductos(filtros);

          if (filtros.marca && !resultado.some((p) => p.disponible)) {
            const otras = await buscarProductos({ ...filtros, marca: null });
            resultado = {
              sin_stock_de: filtros.marca,
              alternativas: otras.filter((p) => p.disponible),
            };
          }
        } catch (error) {
          console.error("Error al buscar productos:", error);
          resultado = { error: "No se pudo consultar el stock" };
        }
      }

      historial.push({
        role: "tool",
        tool_call_id: llamada.id,
        content: JSON.stringify(resultado),
      });
    }
  }

  return {
    texto: "Enseguida te responde un asesor.",
    motivo: motivo || "error_ia",
  };
};

module.exports = {
  generarRespuesta,
};
