import "server-only";
import type { CalendarEvent, Deliver } from "./calendar-sync";
import { clerkClient } from "@clerk/nextjs/server";
import { portalUrl } from "@/lib/site-address";
import { GYM_TIME_ZONE } from "../../lib/gym-time.ts";
import { db } from "./db";
import type { Interval } from "./slots";

// Los turnos van al Google Calendar del Zar. El permiso lo da él una vez, desde la Agenda (ConnectCalendar): Clerk
// guarda el token de su cuenta de Google y lo renueva.
export const CALENDAR_OWNER = "zardelfitnessgym@gmail.com";
export const CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.freebusy",
];
const API = "https://www.googleapis.com/calendar/v3";

type CalendarStatus = "connected" | "not-signed-in" | "no-permission";

async function token(): Promise<{ status: CalendarStatus; token?: string }> {
  const { rows } = await db.query<{ clerk_id: string | null }>("select clerk_id from users where email = $1", [CALENDAR_OWNER]);
  const clerkId = rows[0]?.clerk_id;
  if (!clerkId) return { status: "not-signed-in" };
  try {
    const { data } = await (await clerkClient()).users.getUserOauthAccessToken(clerkId, "google");
    const t = data[0];
    if (!t || !CALENDAR_SCOPES.every((s) => t.scopes?.includes(s))) return { status: "no-permission" };
    return { status: "connected", token: t.token };
  } catch {
    return { status: "no-permission" };
  }
}

export async function calendarStatus() {
  return (await token()).status;
}

async function call(method: string, path: string, body?: unknown, accepted: number[] = []) {
  const t = await token();
  if (!t.token) return null;
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${t.token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (accepted.includes(res.status)) return { accepted: res.status };
    if (!res.ok) {
      console.error(`Google Calendar ${method}: ${res.status}`);
      return null;
    }
    return res.status === 204 ? {} : await res.json();
  } catch {
    console.error(`Google Calendar ${method}: sin respuesta`);
    return null;
  }
}

export async function busy(from: Date, to: Date): Promise<Interval[] | null> {
  const r = await call("POST", "/freeBusy", {
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    timeZone: GYM_TIME_ZONE,
    items: [{ id: "primary" }],
  });
  const list = r?.calendars?.primary?.busy as { start: string; end: string }[] | undefined;
  return list ? list.map((b) => ({ start: new Date(b.start), end: new Date(b.end) })) : null;
}

/** freeBusy junta los eventos superpuestos. Para mover un evento propio hay que distinguirlo por id. */
export async function calendarConflict({ start, end }: Interval, exceptId: string | null) {
  if (!exceptId) return Boolean((await busy(start, end))?.length);
  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    fields: "nextPageToken,items(id,status,transparency,attendees(self,responseStatus))",
  });
  type ListedEvent = { id: string; status?: string; transparency?: string; attendees?: { self?: boolean; responseStatus?: string }[] };
  while (true) {
    const page = await call("GET", `/calendars/primary/events?${params}`);
    const events: ListedEvent[] = page?.items ?? [];
    if (events.some((e) => e.id !== exceptId && e.status !== "cancelled" && e.transparency !== "transparent"
      && !e.attendees?.some((a) => a.self && a.responseStatus === "declined"))) return true;
    if (!page?.nextPageToken) return false;
    params.set("pageToken", page.nextPageToken);
  }
}

const eventBody = (e: CalendarEvent) => ({
  summary: `Control · ${e.client}`,
  description: `Control de Mi progreso${e.coach ? ` (coach: ${e.coach})` : ""}. Turno desde ${portalUrl.replace("https://", "")}.`,
  start: { dateTime: e.start.toISOString(), timeZone: GYM_TIME_ZONE },
  end: { dateTime: e.end.toISOString(), timeZone: GYM_TIME_ZONE },
  // Como invitado: Google le manda el aviso al cliente (y los cambios y la cancelación)
  attendees: e.email ? [{ email: e.email }] : [],
});

// Un identificador estable permite reintentar incluso cuando Google aceptó el alta y se perdió la respuesta.
export const deliverCalendarEvent: Deliver = async (id, event, create) => {
  const path = `/calendars/primary/events/${encodeURIComponent(id)}?sendUpdates=all`;
  if (!event) return Boolean(await call("DELETE", path, undefined, [404, 410]));
  const body = eventBody(event);
  if (create) {
    const result = await call("POST", "/calendars/primary/events?sendUpdates=all", { id, ...body }, [409]);
    if (result?.accepted !== 409) return result?.id === id;
    // Si sólo se perdió la respuesta del alta, evitar enviar otra invitación.
    const existing = await call("GET", `/calendars/primary/events/${encodeURIComponent(id)}?fields=start,end,status`);
    if (!existing) return false;
    if (existing.status !== "cancelled" && Date.parse(existing.start?.dateTime) === event.start.getTime()
      && Date.parse(existing.end?.dateTime) === event.end.getTime()) return true;
  }
  return Boolean(await call("PATCH", path, body));
};
