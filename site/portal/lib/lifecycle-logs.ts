import { SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

export function startPortalLogs() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = token ? "NEXT_PUBLIC_POSTHOG_HOST" : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";
      console.warn(`Sin ${missing}: no se envían los eventos del servidor a PostHog.`);
    }
    return;
  }

  const provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "zar-del-fitness" }),
    processors: [new BatchLogRecordProcessor({
      exporter: new OTLPLogExporter({
        url: `${host.replace(/\/$/, "")}/i/v1/logs`,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        timeoutMillis: 3_000,
      }),
    })],
  });
  process.once("beforeExit", () => {
    void provider.forceFlush().catch((error) => console.warn("PostHog: no se pudieron enviar los logs pendientes.", error));
  });

  const logger = provider.getLogger("zar-del-fitness-posthog-lifecycle");
  return (body: string, severity: "info" | "error" = "info") => {
    logger.emit({
      body,
      severityNumber: severity === "error" ? SeverityNumber.ERROR : SeverityNumber.INFO,
      attributes: { component: "portal_server_lifecycle" },
    });
  };
}
