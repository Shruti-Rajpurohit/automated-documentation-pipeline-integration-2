"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

const GUIDE = [
  {
    title: "How Docline Works",
    body: "Detect changes from a release diff or GitHub webhook. Retrieve the most relevant documentation sections. Draft a per-document patch with a two-pass model workflow, or enable Deep Audit for a third self-audit pass. A human reviews and approves the version-locked patch. Docline then publishes to the database, a local checkout, or a GitHub pull request.",
  },
  {
    title: "Onboarding a Product",
    body: "Open Products and add a product. Configure its source repository and, if different, its documentation repository. For a monorepo, set Docs root to a folder such as docs, packages/site/docs, or ./documentation; leave it blank to scan the repository root. Sync documentation to build the retrieval corpus. Markdown and OpenAPI/Swagger files such as openapi.yaml, openapi.yml, swagger.yaml, and openapi.json are supported.",
  },
  {
    title: "Connecting GitHub",
    body: "Use a fine-grained token scoped to the required repositories. Grant Contents: Read and write for documentation sync and publishing; Pull requests: Read and write to create and inspect PRs; Metadata: Read-only. Store the token under Settings → Workspace Integrations & API Keys. Configure a repository webhook pointing to /api/webhooks/github, with push events for release updates and pull_request closed events so merged Docline proposals can sync back. Configure the webhook secret on the server and keep it private.",
  },
  {
    title: "Choosing Your AI Model",
    body: "Choose an organization-specific Ollama endpoint for local inference or air-gapped privacy (for example, inkling-2-mini), or configure an OpenRouter API key for hosted models. Standard mode runs the impact analysis and per-document writer passes for speed. Deep Audit adds a self-auditor pass to check preservation, literal facts, and house voice. Local engine drafting remains available as a deterministic fallback.",
  },
  {
    title: "Review, Roles & Publishing",
    body: "Writers can create runs and edit proposed drafts. Reviewers and Approvers can also edit, approve, reject, and publish. Editors cannot approve their own run when separation-of-duties is enabled. Editing an approved patch returns it to review. A document version change blocks stale publishing; sync the latest documentation and run again. Publishing to GitHub opens a PR and only a merge event marks the session published.",
  },
  {
    title: "Troubleshooting",
    body: "No products configured: create a product and sync its docs first. GitHub 404: check owner/repository, docs root, token repository access, and Contents permission. Ollama unavailable: confirm its URL is reachable from the Docline server, not just your browser. OpenRouter unavailable: add a workspace key or server fallback. A stale-document publish block: sync the latest docs and rerun. No run credits remaining: open Plans & Credits and contact the team to arrange a top-up.",
  },
];

export function HelpGuide() {
  const [query, setQuery] = useState("");
  const sections = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return GUIDE.filter((section) => !needle || `${section.title} ${section.body}`.toLowerCase().includes(needle));
  }, [query]);
  return (
    <>
      <label className="mb-5 flex items-center gap-2 rounded-xl border border-hairline bg-panel px-3 py-2.5">
        <Search size={15} className="text-fog" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search setup, roles, models, or errors…" className="w-full bg-transparent text-[12px] text-snow outline-none placeholder:text-fog" />
      </label>
      <div className="space-y-3">
        {sections.map((section) => (
          <section key={section.title} className="card p-5">
            <h2 className="text-[15px] font-semibold text-snow">{section.title}</h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-fog">{section.body}</p>
          </section>
        ))}
        {sections.length === 0 && <p className="py-8 text-center text-[12px] text-fog">No guide sections match “{query}”.</p>}
      </div>
    </>
  );
}
