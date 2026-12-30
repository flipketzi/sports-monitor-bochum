import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginView } from "@/components/LoginView";
import { ACCESS_COOKIE, configuredPassword, hasAccess, safeNextPath } from "@/server/access";
import { loginAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Passwort – Tennis Bochum" };

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = safeNextPath(params.weiter);
  const password = configuredPassword();
  if (await hasAccess((await cookies()).get(ACCESS_COOKIE)?.value, password)) redirect(next);

  return (
    <LoginView
      action={loginAction}
      next={next}
      failed={params.fehler === "1"}
      configured={password !== undefined}
    />
  );
}
