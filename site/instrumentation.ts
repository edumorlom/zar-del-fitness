import type { Instrumentation } from "next";
import { isPortalPath } from "@/lib/portal-path";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;

  const { startPortalLogs } = await import("~/lib/lifecycle-logs");
  const log = startPortalLogs();

  log?.("portal_server_register_started");

  if (!process.env.DATABASE_URL) return console.warn("Sin DATABASE_URL: el portal no tiene base.");

  const { migrate } = await import("~/lib/migrate");
  log?.("portal_database_migration_started");
  try {
    await migrate();
    log?.("portal_database_migration_completed");
  } catch (err) {
    // El sitio público sigue disponible si la base del portal está caída.
    console.error("No se pudo preparar la base del portal:", err);
    log?.("portal_database_migration_failed", "error");
    const { captureServerException } = await import("@/lib/posthog-server");
    await captureServerException(err, { surface: "portal", route: "/portal", kind: "migration" });
    return;
  }

  if (process.env.NODE_ENV === "production") {
    const { startCalendarSync } = await import("~/lib/calendar-sync");
    const { deliverCalendarEvent } = await import("~/lib/google");
    startCalendarSync(deliverCalendarEvent);
    (await import("~/lib/reminders")).startEvaluationReminders();
    log?.("portal_evaluation_reminders_started");
  }
}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;

  const { captureServerException } = await import("@/lib/posthog-server");
  await captureServerException(err, {
    surface: isPortalPath(request.path.split("?")[0]) ? "portal" : "website",
    route: context.routePath,
    kind: context.routeType,
  });
};
