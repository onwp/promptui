import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/server";
import type { ReactNode } from "react";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getUser();

  if (!user) {
    redirect("/auth/login");
  }

  return <>{children}</>;
}
