import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateChain, deleteChain, createStep, updateStep, deleteStep, moveStep } from "@/app/actions";

const input = "w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded px-3 py-2 text-zinc-900 dark:text-zinc-100";
const card = "border border-zinc-300 dark:border-zinc-800 rounded-lg p-5 bg-zinc-100 dark:bg-zinc-950";

export default async function PromptChainDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const chainId = Number(id);
  if (Number.isNaN(chainId)) notFound();

  const supabase = await createClient();
  const { data: chain } = await supabase
    .from("prompt_chains")
    .select("id, name, description")
    .eq("id", chainId)
    .single();
  if (!chain) notFound();

  const [{ data: steps }, { data: models }] = await Promise.all([
    supabase
      .from("prompt_chain_steps")
      .select("id, step_number, title, system_prompt, user_prompt, llm_model_id")
      .eq("chain_id", chainId)
      .order("step_number"),
    supabase
      .from("llm_models")
      .select("id, name, model_identifier")
      .order("name"),
  ]);

  return (
    <main className="p-8 flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <Link href="/prompt-chains" className="text-sm text-zinc-500 hover:underline">← All chains</Link>
      </div>

      <form action={updateChain} className={`${card} flex flex-col gap-3 max-w-4xl`}>
        <input type="hidden" name="id" value={chain.id} />
        <input name="name" required defaultValue={chain.name} className={`${input} text-lg font-semibold`} />
        <textarea name="description" rows={2} defaultValue={chain.description ?? ""} className={input} />
        <button className="self-start px-4 py-2 rounded bg-yellow-400 text-black font-semibold">Save chain</button>
      </form>

      <section className="flex flex-col gap-5 max-w-4xl">
        <h2 className="text-xl font-bold">Steps</h2>
        <p className="text-sm text-zinc-500">
          Step 1 receives the image. Later steps receive the previous output. Use <code>{"{{previous}}"}</code> to place it explicitly; otherwise it is appended.
        </p>

        {steps?.length === 0 && <p className="text-zinc-500">No steps yet. Add the first one below.</p>}

        {steps?.map((step, index) => (
          <div key={step.id} className="flex flex-col gap-3">
            <form className={`${card} flex flex-col gap-3`}>
              <input type="hidden" name="id" value={step.id} />
              <input type="hidden" name="chain_id" value={chainId} />
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-yellow-400">Step {index + 1}</h3>
                <div className="flex gap-2">
                  <button formAction={moveStep} name="direction" value="up" disabled={index === 0} className="px-3 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 disabled:opacity-40">↑ Up</button>
                  <button formAction={moveStep} name="direction" value="down" disabled={index === (steps?.length ?? 0) - 1} className="px-3 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 disabled:opacity-40">↓ Down</button>
                </div>
              </div>
              <input name="title" defaultValue={step.title ?? ""} placeholder="Step title" className={input} />
              <textarea name="system_prompt" rows={2} defaultValue={step.system_prompt ?? ""} placeholder="System prompt" className={input} />
              <textarea name="user_prompt" rows={3} defaultValue={step.user_prompt ?? ""} placeholder="User prompt" className={input} />
              <select name="llm_model_id" defaultValue={step.llm_model_id ?? ""} className={input}>
                <option value="">No model</option>
                {models?.map((model) => (
                  <option key={model.id} value={model.id}>{model.name} — {model.model_identifier}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button formAction={updateStep} className="px-4 py-2 rounded bg-yellow-400 text-black font-semibold">Save step</button>
                <button formAction={deleteStep} className="px-4 py-2 rounded bg-red-600 text-white font-semibold">Delete step</button>
              </div>
            </form>
            {index < (steps?.length ?? 0) - 1 && (
              <div className="flex items-center gap-3 px-5 text-zinc-400">
                <span className="h-px flex-1 bg-zinc-300 dark:bg-zinc-700" />
                <span className="text-xl">↓</span>
                <span className="h-px flex-1 bg-zinc-300 dark:bg-zinc-700" />
              </div>
            )}
          </div>
        ))}

        <form action={createStep} className={`${card} flex flex-col gap-3 border-dashed`}>
          <input type="hidden" name="chain_id" value={chainId} />
          <h3 className="font-semibold">Add a step</h3>
          <input name="title" placeholder="Step title" className={input} />
          <textarea name="system_prompt" rows={2} placeholder="System prompt" className={input} />
          <textarea name="user_prompt" rows={3} required placeholder="User prompt" className={input} />
          <select name="llm_model_id" defaultValue="" className={input}>
            <option value="">No model</option>
            {models?.map((model) => (
              <option key={model.id} value={model.id}>{model.name} — {model.model_identifier}</option>
            ))}
          </select>
          <button className="self-start px-4 py-2 rounded bg-yellow-400 text-black font-semibold">Add step</button>
        </form>
      </section>

      <details className="text-sm max-w-4xl">
        <summary className="cursor-pointer text-red-500">Danger zone</summary>
        <form action={deleteChain} className="mt-3">
          <input type="hidden" name="id" value={chain.id} />
          <button className="px-4 py-2 rounded bg-red-600 text-white font-semibold">Delete this chain and all its steps</button>
        </form>
      </details>
    </main>
  );
}
