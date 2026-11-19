"use client";

import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";

export default function LoginForm() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const error = searchParams.get("error");

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
  };

  return (
    <main className="min-h-screen bg-white flex items-center justify-center dark:bg-black">
      <div className="bg-zinc-100 border border-zinc-300 rounded-lg p-8 w-full max-w-sm dark:bg-zinc-900 dark:border-zinc-700">
        <button
          onClick={handleLogin}
          className="w-full py-3 bg-zinc-200 hover:bg-zinc-300 text-zinc-900 font-medium rounded border border-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-white dark:border-zinc-600"
        >
          Log in with Google
        </button>
        {error && <p className="mt-4 text-red-400 text-sm">{error}</p>}
      </div>
    </main>
  );
}