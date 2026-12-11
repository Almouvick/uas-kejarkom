import { redirect } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import LoginForm from "./login-form";
import MatrixRain from "@/app/components/matrix-rain";

export const instant = false;

export default async function LoginPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) {
    redirect("/dashboard");
  }

  return (
    <main className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-zinc-950 px-4 py-12">
      {/* Matrix Rain Background */}
      <MatrixRain />

      {/* Logo UPI pojok kanan atas */}
      <div className="absolute right-5 top-5 z-10">
        <Image
          src="/Logo UPI.png"
          alt="Logo UPI"
          width={120}
          height={120}
          className="object-contain drop-shadow-lg"
          quality={100}
        />
      </div>

      {/* Radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl"
      />

      {/* Form di atas matrix rain */}
      <div className="relative z-10 w-full max-w-md">
        <LoginForm />
      </div>
    </main>
  );
}
