"use client";

import { useEffect } from "react";
import { portalAnalytics } from "~/lib/analytics";

export function PostHogIdentify({ userId, name, email, role }: { userId: number; name: string; email: string; role: string }) {
  useEffect(() => {
    portalAnalytics()?.identify(String(userId), { name, email, role });
  }, [userId, name, email, role]);
  return null;
}
