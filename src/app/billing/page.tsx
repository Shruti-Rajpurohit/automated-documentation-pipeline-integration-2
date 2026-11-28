import { eq } from "drizzle-orm";
import { ArrowUpRight, Check } from "lucide-react";
import { db } from "@/db";
import { organizations } from "@/db/schema";
import { resolvePageActor } from "@/lib/identity";
import { PageHeader } from "@/components/page-header";

export const dynamic = "force-dynamic";

const PLANS = [
  {
    name: "Starter Run Packs",
    description: "Prepaid, non-expiring runs for teams shipping occasionally.",
    bullets: ["Pay for runs as needed", "Human-reviewed documentation patches", "GitHub and local repository workflows"],
  },
  {
    name: "Growth",
    description: "A recurring plan for product teams shipping every month.",
    bullets: ["Platform subscription with monthly runs", "Slack notifications", "GitHub push and merge webhooks"],
  },
  {
    name: "Enterprise Self-Hosted",
    description: "Annual license with deployment and security controls for larger organizations.",
    bullets: ["Unlimited runs", "SSO and private networking", "Bring your own Ollama, VPC, or air-gapped environment"],
  },
];

export default async function BillingPage() {
  const actor = await resolvePageActor();
  if (!actor) return null;
  const [organization] = await db.select({
    name: organizations.name,
    plan: organizations.plan,
    runCredits: organizations.runCredits,
    runsUsed: organizations.runsUsed,
  }).from(organizations).where(eq(organizations.id, actor.organizationId));
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "founder@docline.app";
  const remaining = organization?.runCredits === -1 ? "Unlimited" : String(organization?.runCredits ?? 0);

  return (
    <div>
      <PageHeader kicker="workspace billing" title="Plans & Credits" sub="Understand your run allowance and choose the right Docline plan for your release cadence." />
      <section className="card mb-6 p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div><p className="kicker">Workspace</p><p className="mt-1 text-[15px] font-semibold text-snow">{organization?.name ?? "Workspace"}</p></div>
          <div><p className="kicker">Current plan</p><p className="mt-1 text-[15px] font-semibold capitalize text-snow">{organization?.plan.replaceAll("_", " ") ?? "trial"}</p></div>
          <div className="flex gap-8">
            <div><p className="kicker">Runs remaining</p><p className="mt-1 text-[15px] font-semibold text-mint">{remaining}</p></div>
            <div><p className="kicker">Runs used</p><p className="mt-1 text-[15px] font-semibold text-snow">{organization?.runsUsed ?? 0}</p></div>
          </div>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <article key={plan.name} className="card flex flex-col p-5">
            <h2 className="text-[16px] font-semibold text-snow">{plan.name}</h2>
            <p className="mt-2 min-h-12 text-[12px] leading-relaxed text-fog">{plan.description}</p>
            <ul className="mt-4 flex-1 space-y-3">
              {plan.bullets.map((bullet) => <li key={bullet} className="flex gap-2 text-[12px] text-snow/80"><Check size={14} className="mt-0.5 shrink-0 text-mint" />{bullet}</li>)}
            </ul>
          </article>
        ))}
      </div>
      <section className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-mint/30 bg-mint-dim p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-[16px] font-semibold text-snow">Need a custom plan?</h2>
          <p className="mt-1 text-[12px] text-fog">Talk directly with the Docline team about pricing, deployment, and rollout.</p>
        </div>
        <a href={`mailto:${contactEmail}?subject=${encodeURIComponent("Docline custom plan")}`} className="btn-primary shrink-0">
          Talk to Founder / Request Custom Plan <ArrowUpRight size={14} />
        </a>
      </section>
    </div>
  );
}
