export const SCOPES = ["admin", "coach", "user", "receptionist"] as const;
export type Scope = (typeof SCOPES)[number];
export const SCOPE_LABEL: Record<Scope, string> = { admin: "Admin", coach: "Coach", user: "Cliente", receptionist: "Recepción" };

type Scoped = { scopes: Scope[] };

export const isTeam = ({ scopes }: Scoped) => scopes.includes("admin") || scopes.includes("coach");

export const canCreate = ({ scopes }: Scoped) => scopes.includes("admin") || scopes.includes("receptionist");

export const canHandlePayments = ({ scopes }: Scoped) => scopes.includes("admin") || scopes.includes("receptionist");

export const canManage = (viewer: Scoped & { id: number }, client: { coach_id: number | null }) =>
  viewer.scopes.includes("admin") || (viewer.scopes.includes("coach") && client.coach_id === viewer.id);

export const homeOf = (viewer: Scoped) =>
  isTeam(viewer) ? "/portal/dashboard" : viewer.scopes.includes("receptionist") ? "/portal/clientes/nuevo" : "/portal/mi-progreso";

export function scopesToSave(viewer: Scoped, asked: string[]): Scope[] | null {
  if (!viewer.scopes.includes("admin")) return ["user"];
  return asked.length && asked.every((s) => SCOPES.includes(s as Scope)) ? (asked as Scope[]) : null;
}
