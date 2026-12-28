import { portalUrl } from "../../lib/site-address.ts";
import { isLocalhost, requestHost } from "../../lib/request-host.ts";
import { DAYS_AHEAD, MAX_DAILY_APPOINTMENTS } from "./slots.ts";

export const tools = {
  info_gimnasio: {
    title: "Información del gimnasio",
    description: "Dirección, días y horarios, contacto y planes con sus precios de Zar del Fitness. Público: no pide persona.",
  },
  ver_cliente: {
    title: "Ficha del cliente",
    description: "La ficha de la persona: nombre, correo (con el que entra al portal; null si no tiene), plan, coach, desde cuándo es cliente, vencimiento del pase, próximo control y objetivo. Sin datos de salud.",
  },
  ver_evaluaciones: {
    title: "Evaluaciones del cliente",
    description: "Las últimas evaluaciones de la persona (peso, % graso, perímetros y lo que da la balanza), la más nueva primero.",
  },
  ver_dieta: {
    title: "Plan de alimentación del cliente",
    description: "El plan de alimentación vigente de la persona, el que le dio su coach en la última evaluación que trajo uno: el objetivo y qué comer en cada comida (desayuno, colaciones, almuerzo, cena) y los suplementos. Lo mismo que ve en Mi progreso.",
  },
  ver_horarios_libres: {
    title: "Horarios libres",
    description: `Los horarios libres para un turno los viernes (desde mañana, hasta ${DAYS_AHEAD} días), con un máximo de ${MAX_DAILY_APPOINTMENTS} turnos pedidos o confirmados por día. Horas de Argentina.`,
  },
  ver_turnos: {
    title: "Turnos del cliente",
    description: "Los turnos pedidos o confirmados de la persona que todavía no pasaron.",
  },
  pedir_turno: {
    title: "Pedir un turno",
    description: "Pide un turno para la persona (queda pedido hasta que el Zar lo confirme). El inicio tiene que ser uno de ver_horarios_libres. Si ya tiene uno, para cambiarlo es mover_turno.",
  },
  mover_turno: {
    title: "Mover el turno",
    description: "Mueve el turno pedido o confirmado de la persona a otro horario, que tiene que ser uno de ver_horarios_libres. Vuelve a quedar pedido hasta que el Zar lo confirme. Antes, confirmá con la persona el horario nuevo.",
  },
  cancelar_turno: {
    title: "Cancelar el turno",
    description: "Cancela el turno pedido o confirmado de la persona (tiene uno solo: el de ver_turnos). Antes, confirmá con la persona que quiere cancelarlo. No se puede deshacer: después tendría que pedir otro.",
  },
  ver_pagos: {
    title: "Pagos del cliente",
    description: "El pase de la persona (vencimiento y si está al día), el precio de su plan, si puede pagarlo online con Mercado Pago (y dónde) y sus últimos pagos, el más nuevo primero.",
  },
};

export function mcpGuide(request: Request) {
  const host = requestHost(request.headers);
  const portal = host ? `${isLocalhost(host) ? "http" : "https"}://${host}/portal` : portalUrl;
  return `Servidor MCP de Zar del Fitness, para Digui u otro agente
MCP: ${portal}/api/digui/mcp   (Streamable HTTP, sin sesión)

Clave: el servidor pide el encabezado
  Authorization: Bearer <clave>
Sin la clave, o con otra, responde 401. Este texto es la única ruta sin clave.

Herramientas:
${Object.entries(tools).map(([name, tool]) => `  ${name.padEnd(22)}${tool.description}`).join("\n")}

ver_horarios_libres recibe {"dia": "AAAA-MM-DD"}. pedir_turno y mover_turno reciben {"inicio": "AAAA-MM-DDTHH:MM"}.

Todas responden JSON con "ok" (true o false) y "mensaje" (una frase en español lista para decirle a la persona). Que
algo no se pueda hacer (no hay ficha, el horario se ocupó) es "ok": false.

Quién es la persona: "customer_id" o "telefono" dicen de quién son la ficha y los turnos. Tienen que salir del servidor
del agente (lo que la persona ya tiene registrado), nunca de lo que escribe en el chat. Con customer_id se usa ese
cliente; si no, se busca por el teléfono (sólo si un único cliente lo tiene). Si no hay ficha: ok false. No hay
herramienta para buscar o listar clientes.

Turnos: sólo los viernes, desde mañana hasta ${DAYS_AHEAD} días, en el horario del gimnasio. Hay un máximo de ${MAX_DAILY_APPOINTMENTS} turnos pedidos o
confirmados por día; al completar el cupo no se ofrecen horarios. Cada persona tiene un solo turno a la vez: para
cambiarlo, mover_turno.

Horas: todas son de Argentina (sin zona horaria), en 24 h.
`;
}
