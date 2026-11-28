import { NextResponse } from "next/server";
import { resolveRequestActor } from "@/lib/identity";
import { credentialsForOrganization } from "@/lib/org-settings";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const actor = await resolveRequestActor(req);
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const credentials = await credentialsForOrganization(actor.organizationId);
  const ollamaUrl = credentials.ollamaUrl.replace(/\/+$/, "");
  let ollama: { available: boolean; models: string[]; error?: string } = {
    available: false,
    models: [],
  };
  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(2_000) });
    if (!response.ok) throw new Error(`Ollama answered ${response.status}`);
    const result = await response.json() as { models?: { name?: string }[] };
    ollama = { available: true, models: (result.models ?? []).flatMap((model) => model.name ? [model.name] : []) };
  } catch (error) {
    ollama.error = error instanceof Error ? error.message : "Ollama is unreachable.";
  }
  return NextResponse.json({
    ollama,
    openrouter: {
      configured: Boolean(credentials.openrouterApiKey),
      models: ["google/gemini-2.5-flash", "anthropic/claude-3.7-sonnet", "openai/gpt-4.1"],
    },
    deterministic: true,
  });
}
