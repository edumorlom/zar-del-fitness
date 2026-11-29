"use client";

import { useEffect } from "react";
import { usePortalSignOut } from "~/components/SignOut";

export default function SignOutPage() {
  const signOut = usePortalSignOut();
  useEffect(signOut, [signOut]);
  return null;
}
