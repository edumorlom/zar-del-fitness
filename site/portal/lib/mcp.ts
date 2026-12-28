import "server-only";
// La identidad la proporciona el servidor del agente. Las herramientas exponen sólo los datos de la ficha que ve el cliente.
import gimnasio from "@db/gimnasio.json";
import horarios from "@db/horarios.json";
import { McpServer, type ToolAnnotations, type ToolCallback } from "@modelcontextprotocol/server";
import { z } from "zod";
import { tools } from "./mcp-tools";
import { programContent } from "@/lib/programs";
import { getClient, getDiet, recentMeasurements } from "./data";
import { dietReply, NO_FILE_ID } from "./digui-api";
import { gymAddress, portalUrl, siteUrl } from "@/lib/site-address";
import { persona, resolveCustomer, type Persona } from "./mcp-client";
import { parseDay } from "./calendar";
import { openAppointments } from "./appointment-data";
import { dateOf, fromLocalInput, longDate, num, timeOf, todayISO } from "./format";
import { mpConfigured } from "./mercadopago";
import { canPayOnline, METHOD_LABEL, money, paymentState, planPrice, PASS_LABEL, passStatus } from "./payments";
import { listPayments } from "./payments-data";
import { BAD_DAY } from "./slots";
import { availableSlots, cancelSlot, isBookableDay, moveSlot, requestSlot } from "./turnos";

type Reply = { ok: boolean; mensaje: string; [k: string]: unknown };

/** La respuesta de una herramienta: el JSON como texto (lo que lee el modelo) y como structuredContent. */
const reply = (r: Reply) => ({
  content: [{ type: "text" as const, text: JSON.stringify(r) }],
  structuredContent: r,
  isError: false,
});
const fail = (mensaje: string) => reply({ ok: false, mensaje });

const paymentLabels = { approved: "aprobado", cancelled: "anulado", processing: "en proceso", review: "para revisar" };

function withClient<Args extends Persona>(handle: (id: number, args: Args) => Promise<ReturnType<typeof reply>>) {
  return async (args: Args) => {
    const id = await resolveCustomer(args);
    return typeof id === "string" ? fail(id) : handle(id, args);
  };
}

async function book(id: number, input: string, save: typeof requestSlot) {
  const start = fromLocalInput(input);
  if (!start) return fail("El inicio va como AAAA-MM-DDTHH:MM.");
  if (!isBookableDay(dateOf(start))) return fail(BAD_DAY);
  return reply(await save(id, start));
}

export function portalMcp() {
  const server = new McpServer({ name: "zar-del-fitness", version: "1.0.0" });
  function register<Shape extends z.ZodRawShape>(
    name: keyof typeof tools,
    config: { inputSchema: Shape; annotations: ToolAnnotations },
    handle: ToolCallback<z.ZodObject<Shape>>,
  ) {
    server.registerTool(name, { ...tools[name], ...config, inputSchema: z.object(config.inputSchema) }, handle);
  }
  const readOnly = { readOnlyHint: true, openWorldHint: false };

  register(
    "info_gimnasio",
    {
      inputSchema: {},
      annotations: readOnly,
    },
    async () => {
      const { programs } = programContent("es");
      return reply({
        ok: true,
        mensaje: `${gimnasio.gimnasio}, ${gymAddress}. Abre ${horarios.dias.join(", ")}: ${horarios.turnos
          .map((t) => `${t.abre} a ${t.cierra}`)
          .join(" y ")} (hora argentina).`,
        gimnasio: gimnasio.gimnasio,
        direccion: gymAddress,
        mapa: gimnasio.googleMaps,
        whatsapp: gimnasio.whatsapp,
        sitio: siteUrl,
        dias: horarios.dias,
        turnos: horarios.turnos,
        minutos_por_clase: horarios.minutosPorClase,
        planes: programs.map((p) => ({
          nombre: p.title,
          precio: p.displayPrice,
          descripcion: p.desc,
        })),
      });
    }
  );

  register(
    "ver_cliente",
    {
      inputSchema: persona,
      annotations: readOnly,
    },
    withClient(async (id) => {
      const c = await getClient(id);
      if (!c) return fail(NO_FILE_ID);
      const nombre = c.name.split(" ")[0];
      return reply({
        ok: true,
        mensaje: `${c.name}${c.plan ? `, plan ${c.plan}` : ""}${c.coach_name ? `, con ${c.coach_name}` : ""}.`,
        cliente: {
          customer_id: c.id,
          nombre: c.name,
          nombre_de_pila: nombre,
          correo: c.email,
          activo: c.active,
          plan: c.plan,
          cliente_desde: c.client_since,
          vence_pase: c.pass_expires,
          proximo_control: c.next_control_at && dateOf(c.next_control_at),
          objetivo: c.goal,
          coach: c.coach_name ? { nombre: c.coach_name, telefono: c.coach_phone } : null,
        },
      });
    })
  );

  register(
    "ver_evaluaciones",
    {
      inputSchema: { ...persona, cantidad: z.number().int().min(1).max(20).default(5).describe("Cuántas (1 a 20).") },
      annotations: readOnly,
    },
    withClient(async (id, args) => {
      const { evaluations: ultimas, total } = await recentMeasurements(id, args.cantidad);
      if (!ultimas.length) return reply({ ok: true, mensaje: "Todavía no hay evaluaciones cargadas.", evaluaciones: [] });
      const [u] = ultimas;
      return reply({
        ok: true,
        mensaje: `${total === 1 ? "1 evaluación" : `${total} evaluaciones`}. La última, el ${longDate(u.date)}: ${num(u.weight_kg)} kg y ${num(u.body_fat_pct)} % graso.`,
        total,
        evaluaciones: ultimas,
      });
    })
  );

  register(
    "ver_dieta",
    {
      inputSchema: persona,
      annotations: readOnly,
    },
    withClient(async (id) => {
      return reply(dietReply(await getDiet(id)));
    })
  );

  register(
    "ver_horarios_libres",
    {
      inputSchema: { dia: z.string().describe("AAAA-MM-DD") },
      annotations: readOnly,
    },
    async ({ dia }) => {
      const day = parseDay(dia);
      if (!day) return fail("La fecha va como AAAA-MM-DD.");
      if (!isBookableDay(day)) return fail(BAD_DAY);
      const horas = (await availableSlots(day)).map((slot) => timeOf(slot.start));
      return reply({
        ok: true,
        mensaje: horas.length ? `Horarios libres el ${longDate(day)}: ${horas.join(", ")}.` : `No quedan horarios libres el ${longDate(day)}.`,
        dia: day,
        horarios: horas,
      });
    }
  );

  register(
    "ver_turnos",
    {
      inputSchema: persona,
      annotations: readOnly,
    },
    withClient(async (id) => {
      const turnos = (await openAppointments(id)).map((a) => ({
        dia: dateOf(a.starts_at),
        hora: timeOf(a.starts_at),
        estado: a.status === "requested" ? "pedido" : "confirmado",
      }));
      return reply({
        ok: true,
        mensaje: turnos.length
          ? turnos.map((t) => `${longDate(t.dia)} a las ${t.hora} h (${t.estado}).`).join(" ")
          : "No tenés turnos pedidos ni confirmados.",
        turnos,
      });
    })
  );

  register(
    "pedir_turno",
    {
      inputSchema: { ...persona, inicio: z.string().describe("AAAA-MM-DDTHH:MM, hora argentina") },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    withClient((id, args) => book(id, args.inicio, requestSlot))
  );

  register(
    "mover_turno",
    {
      inputSchema: { ...persona, inicio: z.string().describe("El horario nuevo: AAAA-MM-DDTHH:MM, hora argentina") },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    withClient((id, args) => book(id, args.inicio, moveSlot))
  );

  register(
    "cancelar_turno",
    {
      inputSchema: persona,
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    },
    withClient(async (id) => {
      return reply(await cancelSlot(id));
    })
  );

  register(
    "ver_pagos",
    {
      inputSchema: { ...persona, cantidad: z.number().int().min(1).max(20).default(5).describe("Cuántos pagos (1 a 20).") },
      annotations: readOnly,
    },
    withClient(async (id, args) => {
      const c = await getClient(id);
      if (!c) return fail(NO_FILE_ID);
      const vence = c.pass_expires;
      const estado = PASS_LABEL[passStatus(vence, todayISO())];
      const precio = planPrice(c.plan);
      const online = canPayOnline(c) && mpConfigured();
      // Sin la nota interna ni quién lo cargó: son del equipo.
      const pagos = (await listPayments(args.cantidad, id)).map((p) => ({
        fecha: dateOf(p.at),
        monto: money(p.amount, p.currency),
        medio: METHOD_LABEL[p.method].es,
        estado: paymentLabels[paymentState(p)],
        pase_hasta: p.status === "approved" ? p.pass_after : null,
      }));
      return reply({
        ok: true,
        mensaje:
          `${vence ? `Tu pase vence el ${longDate(vence)} (${estado.toLowerCase()}).` : "Tu pase no tiene vencimiento cargado."}` +
          (precio ? ` El plan ${precio.name} cuesta ${money(precio.amount, precio.currency)} por mes.` : "") +
          (online ? ` Podés pagarlo con Mercado Pago desde Mi Portal: ${portalUrl}/mi-progreso.` : "") +
          (pagos.length ? ` Último pago: ${pagos[0].monto} el ${longDate(pagos[0].fecha)} (${pagos[0].estado}).` : " Todavía no hay pagos registrados."),
        plan: c.plan,
        vence_pase: vence,
        estado_pase: estado,
        precio: precio ? money(precio.amount, precio.currency) : null,
        pagar_online: online ? `${portalUrl}/mi-progreso` : null,
        pagos,
      });
    })
  );

  return server;
}
