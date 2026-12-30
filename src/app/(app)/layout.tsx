import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { configured } from "@/lib/env";
import { SESSION_COOKIE, verifyJwt } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!configured()) redirect("/status");
  if (!verifyJwt((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/login");
  return <Shell>{children}</Shell>;
}
