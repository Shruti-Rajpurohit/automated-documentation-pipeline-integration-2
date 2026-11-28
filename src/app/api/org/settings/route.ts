import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { organizations } from "@/db/schema";
import { encryptSecret } from "@/lib/crypto";
import { resolveRequestActor } from "@/lib/identity";

export const dynamic = "force-dynamic";

function optionalString(value: unknown, field: string, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length > maxLength) throw new Error(`${field} is invalid or too long.`);
  return value.trim();
}

export async function GET(req: Request) {
  const actor = await resolveRequestActor(req);
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const [organization] = await db.select({
    encryptedGithubToken: organizations.encryptedGithubToken,
    encryptedOpenrouterKey: organizations.encryptedOpenrouterKey,
    ollamaUrl: organizations.ollamaUrl,
    slackWebhookUrl: organizations.slackWebhookUrl,
    notificationEmail: organizations.notificationEmail,
  }).from(organizations).where(eq(organizations.id, actor.organizationId));
  if (!organization) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  return NextResponse.json({
    hasGithubToken: Boolean(organization.encryptedGithubToken),
    hasOpenrouterKey: Boolean(organization.encryptedOpenrouterKey),
    hasSlackWebhook: Boolean(organization.slackWebhookUrl),
    ollamaUrl: organization.ollamaUrl,
    slackWebhookUrl: "",
    notificationEmail: organization.notificationEmail,
  });
}

export async function PATCH(req: Request) {
  const actor = await resolveRequestActor(req);
  if (!actor) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (actor.role !== "APPROVER") return NextResponse.json({ error: "Only Approvers can change workspace integrations." }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    body = await req.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  try {
    const githubToken = optionalString(body.githubToken, "GitHub token", 4096);
    const openrouterKey = optionalString(body.openrouterKey, "OpenRouter key", 4096);
    const ollamaUrl = optionalString(body.ollamaUrl, "Ollama URL", 2000);
    const slackWebhookUrl = optionalString(body.slackWebhookUrl, "Slack webhook URL", 2000);
    const notificationEmail = optionalString(body.notificationEmail, "Notification email", 320);
    if (ollamaUrl && !/^https?:\/\/\S+$/i.test(ollamaUrl)) throw new Error("Ollama URL must use HTTP or HTTPS.");
    if (slackWebhookUrl) {
      let slackUrl: URL;
      try {
        slackUrl = new URL(slackWebhookUrl);
      } catch {
        throw new Error("Slack webhook URL is invalid.");
      }
      if (slackUrl.protocol !== "https:" || slackUrl.hostname !== "hooks.slack.com" || !slackUrl.pathname.startsWith("/services/")) {
        throw new Error("Slack webhook URL must be a Slack incoming webhook URL.");
      }
    }
    if (notificationEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notificationEmail)) throw new Error("Enter a valid notification email.");
    const updates: Partial<typeof organizations.$inferInsert> = {};
    if (githubToken) updates.encryptedGithubToken = encryptSecret(githubToken);
    if (openrouterKey) updates.encryptedOpenrouterKey = encryptSecret(openrouterKey);
    if (ollamaUrl !== undefined) updates.ollamaUrl = ollamaUrl;
    if (slackWebhookUrl) updates.slackWebhookUrl = slackWebhookUrl;
    if (notificationEmail !== undefined) updates.notificationEmail = notificationEmail;
    if (Object.keys(updates).length) {
      const saved = await db.update(organizations).set(updates)
        .where(eq(organizations.id, actor.organizationId))
        .returning({ id: organizations.id });
      if (!saved[0]) return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid workspace settings." }, { status: 400 });
  }
}
