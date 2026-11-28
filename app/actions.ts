"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getResource } from "@/lib/resources";

type Result = { error?: string };
type Action = "create" | "update" | "delete";

async function authorize(slug: string, action: Action) {
  const resource = getResource(slug);
  if (!resource) return { error: "Unknown resource." } as const;

  const allowed =
    action === "create" ? resource.canCreate : action === "update" ? resource.canUpdate : resource.canDelete;
  if (!allowed) return { error: `${action} is not allowed on ${resource.title}.` } as const;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not logged in." } as const;

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_superadmin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_superadmin) return { error: "Superadmin access required." } as const;

  return { resource, supabase } as const;
}

export async function createRow(slug: string, values: Record<string, unknown>): Promise<Result> {
  const auth = await authorize(slug, "create");
  if ("error" in auth) return { error: auth.error };

  const { error } = await auth.supabase.from(auth.resource.table).insert(values);
  if (error) return { error: error.message };

  revalidatePath(`/resources/${slug}`);
  return {};
}

export async function updateRow(
  slug: string,
  id: string | number,
  values: Record<string, unknown>
): Promise<Result> {
  const auth = await authorize(slug, "update");
  if ("error" in auth) return { error: auth.error };

  const idColumn = auth.resource.idColumn ?? "id";
  const rest = { ...values };
  delete rest[idColumn];

  const { error } = await auth.supabase.from(auth.resource.table).update(rest).eq(idColumn, id);
  if (error) return { error: error.message };

  revalidatePath(`/resources/${slug}`);
  return {};
}

export async function deleteRow(slug: string, id: string | number): Promise<Result> {
  const auth = await authorize(slug, "delete");
  if ("error" in auth) return { error: auth.error };

  const idColumn = auth.resource.idColumn ?? "id";
  const { error } = await auth.supabase.from(auth.resource.table).delete().eq(idColumn, id);
  if (error) return { error: error.message };

  revalidatePath(`/resources/${slug}`);
  return {};
}

const formString = (formData: FormData, key: string) =>
  String(formData.get(key) ?? "").trim();

const formNumber = (formData: FormData, key: string) => {
  const value = formString(formData, key);
  return value ? Number(value) : null;
};

async function requireActionAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not logged in.");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_superadmin")
    .eq("id", user.id)
    .single();
  if (!profile?.is_superadmin) throw new Error("Superadmin access required.");

  return { supabase };
}

export async function createChain(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const name = formString(formData, "name");
  if (!name) throw new Error("Name is required.");

  const { error } = await supabase.from("prompt_chains").insert({
    name,
    description: formString(formData, "description") || null,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/prompt-chains");
  revalidatePath("/resources/prompt-chains");
}

export async function updateChain(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const id = formNumber(formData, "id");
  if (id == null) throw new Error("Invalid chain.");

  const { error } = await supabase.from("prompt_chains").update({
    name: formString(formData, "name"),
    description: formString(formData, "description") || null,
  }).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/prompt-chains/${id}`);
  revalidatePath("/prompt-chains");
  revalidatePath("/resources/prompt-chains");
}

export async function deleteChain(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const id = formNumber(formData, "id");
  if (id == null) throw new Error("Invalid chain.");

  const { error } = await supabase.from("prompt_chains").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/prompt-chains");
  revalidatePath("/resources/prompt-chains");
}

export async function createStep(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const chainId = formNumber(formData, "chain_id");
  if (chainId == null) throw new Error("Invalid chain.");

  const { data: existing } = await supabase
    .from("prompt_chain_steps")
    .select("id")
    .eq("chain_id", chainId);

  const modelId = formNumber(formData, "llm_model_id");
  const { error } = await supabase.from("prompt_chain_steps").insert({
    chain_id: chainId,
    step_number: (existing?.length ?? 0) + 1,
    title: formString(formData, "title") || null,
    system_prompt: formString(formData, "system_prompt") || null,
    user_prompt: formString(formData, "user_prompt") || null,
    llm_model_id: modelId,
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/prompt-chains/${chainId}`);
  revalidatePath("/resources/prompt-chain-steps");
}

export async function updateStep(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const id = formNumber(formData, "id");
  const chainId = formNumber(formData, "chain_id");
  if (id == null || chainId == null) throw new Error("Invalid step.");

  const { error } = await supabase.from("prompt_chain_steps").update({
    title: formString(formData, "title") || null,
    system_prompt: formString(formData, "system_prompt") || null,
    user_prompt: formString(formData, "user_prompt") || null,
    llm_model_id: formNumber(formData, "llm_model_id"),
  }).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/prompt-chains/${chainId}`);
  revalidatePath("/resources/prompt-chain-steps");
}

export async function deleteStep(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const id = formNumber(formData, "id");
  const chainId = formNumber(formData, "chain_id");
  if (id == null || chainId == null) throw new Error("Invalid step.");

  const { error } = await supabase.from("prompt_chain_steps").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await reorderSteps(supabase, chainId);

  revalidatePath(`/prompt-chains/${chainId}`);
  revalidatePath("/resources/prompt-chain-steps");
}

async function reorderSteps(supabase: Awaited<ReturnType<typeof createClient>>, chainId: number) {
  const { data, error } = await supabase
    .from("prompt_chain_steps")
    .select("id")
    .eq("chain_id", chainId)
    .order("step_number");
  if (error) throw new Error(error.message);

  const ids = (data ?? []).map((step) => step.id as number);
  const { error: rpcError } = await supabase.rpc("reorder_prompt_chain_steps", {
    p_chain_id: chainId,
    p_step_ids: ids,
  });
  if (rpcError) throw new Error(rpcError.message);
}

export async function moveStep(formData: FormData): Promise<void> {
  const { supabase } = await requireActionAdmin();
  const id = formNumber(formData, "id");
  const chainId = formNumber(formData, "chain_id");
  const direction = formString(formData, "direction");
  if (id == null || chainId == null) throw new Error("Invalid step.");

  const { data, error } = await supabase
    .from("prompt_chain_steps")
    .select("id")
    .eq("chain_id", chainId)
    .order("step_number");
  if (error) throw new Error(error.message);

  const ids = (data ?? []).map((step) => step.id as number);
  const index = ids.indexOf(id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || target < 0 || target >= ids.length) return;

  [ids[index], ids[target]] = [ids[target], ids[index]];
  const { error: rpcError } = await supabase.rpc("reorder_prompt_chain_steps", {
    p_chain_id: chainId,
    p_step_ids: ids,
  });
  if (rpcError) throw new Error(rpcError.message);

  revalidatePath(`/prompt-chains/${chainId}`);
  revalidatePath("/resources/prompt-chain-steps");
}
