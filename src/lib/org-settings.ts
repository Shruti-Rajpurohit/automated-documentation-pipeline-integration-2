import { eq } from "drizzle-orm";
import { db } from "@/db";
import { organizations } from "@/db/schema";
import { decryptSecret } from "@/lib/crypto";

export async function credentialsForOrganization(organizationId: string) {
  const [organization] = await db.select({
    encryptedGithubToken: organizations.encryptedGithubToken,
    encryptedOpenrouterKey: organizations.encryptedOpenrouterKey,
    ollamaUrl: organizations.ollamaUrl,
    slackWebhookUrl: organizations.slackWebhookUrl,
    notificationEmail: organizations.notificationEmail,
  }).from(organizations).where(eq(organizations.id, organizationId));

  return {
    githubToken: organization?.encryptedGithubToken
      ? decryptSecret(organization.encryptedGithubToken)
      : process.env.GITHUB_TOKEN || "",
    openrouterApiKey: organization?.encryptedOpenrouterKey
      ? decryptSecret(organization.encryptedOpenrouterKey)
      : process.env.OPENROUTER_API_KEY || "",
    ollamaUrl: organization?.ollamaUrl || process.env.OLLAMA_URL || "http://127.0.0.1:11434",
    slackWebhookUrl: organization?.slackWebhookUrl || process.env.SLACK_WEBHOOK_URL || "",
    notificationEmail: organization?.notificationEmail || process.env.NOTIFICATION_EMAIL || "",
  };
}
