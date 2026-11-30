import "server-only";
import { PostHog } from "posthog-node";
import { safeErrorType } from "./posthog-events";

let client: PostHog | undefined;

export async function captureServerException(error: unknown, context: {
  surface: "website" | "portal";
  route: string;
  kind: string;
}) {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return;

  try {
    client ??= new PostHog(token, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      requestTimeout: 1_500,
      captureMaxRetries: 0,
    });

    const original = error instanceof Error ? error : null;
    // Database and upstream exceptions can contain query details or submitted fields.
    const safe = new Error("Server exception");
    safe.name = safeErrorType(original?.name);
    const frames = original?.stack?.split("\n").filter((line) =>
      /^\s+at (?:[\w.$<>: ]+ \()?(?:file:\/\/)?(?:[\w/.-]*\/)?(?:\.next\/server\/|node:)[\w/.:@?\[\]~-]+:\d+:\d+\)?$/.test(line)
    );
    safe.stack = [`${safe.name}: ${safe.message}`, ...(frames ?? [])].join("\n");
    const { code, digest } = (original ?? {}) as Error & { code?: unknown; digest?: unknown };

    await client.captureExceptionImmediate(safe, {
      properties: {
        ...context,
        $pathname: context.route,
        ...(typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) && { database_code: code }),
        ...(typeof digest === "string" && /^\d{1,20}$/.test(digest) && { next_digest: digest }),
      },
    });
  } catch {
    // A telemetry outage must not alter the original error response.
    console.warn("PostHog: no se pudo enviar la excepción del servidor.");
  }
}
