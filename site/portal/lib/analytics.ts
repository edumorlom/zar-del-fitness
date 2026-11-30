import posthog from "posthog-js";

export const portalAnalytics = () => posthog.__loaded ? posthog : undefined;
