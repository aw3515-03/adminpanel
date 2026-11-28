import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createChain } from "@/app/actions";

export default async function PromptChainsPage() {
  const supabase = await createClient();
  const { data: chains } = await supabase
    .from("prompt_chains")
    .select("id, name, description, prompt_chain_steps(count)")
    .order("created_at", { ascending: false });

  return (
    <main className="p-8 flex flex-col gap-8">
      <section>
        <h1 className="mb-4 text-2xl font-bold text-yellow-400">Prompt Chains</h1>
        <form action={createChain} className="border border-zinc-300 dark:border-zinc-800 rounded-lg p-5 flex flex-col gap-3 max-w-2xl bg-zinc-100 dark:bg-zinc-950">
          <input name="name" required placeholder="New chain name" className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2" />
          <textarea name="description" rows={2} placeholder="Description (optional)" className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2" />
          <button className="self-start px-4 py-2 rounded bg-yellow-400 text-black font-semibold">Create chain</button>
        </form>
      </section>

      <section className="flex flex-col gap-3 max-w-4xl">
        {chains?.length === 0 && <p className="text-zinc-500">No chains yet. Create one above.</p>}
        {chains?.map((chain) => (
          <Link
            key={chain.id}
            href={`/prompt-chains/${chain.id}`}
            className="block border border-zinc-300 dark:border-zinc-800 rounded-lg p-5 hover:border-yellow-400 bg-zinc-100 dark:bg-zinc-950"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold">{chain.name}</span>
              <span className="text-xs text-zinc-500">
                {chain.prompt_chain_steps?.[0]?.count ?? 0} steps
              </span>
            </div>
            {chain.description && <p className="mt-2 text-sm text-zinc-500">{chain.description}</p>}
          </Link>
        ))}
      </section>
    </main>
  );
}
