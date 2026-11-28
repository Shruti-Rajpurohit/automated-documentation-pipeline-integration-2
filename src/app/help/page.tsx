import { PageHeader } from "@/components/page-header";
import { HelpGuide } from "@/components/help-guide";

export const dynamic = "force-dynamic";

export default function HelpPage() {
  return (
    <div>
      <PageHeader kicker="documentation" title="Help & Guide" sub="A practical guide to connecting a product, running the pipeline, and publishing reviewed documentation." />
      <HelpGuide />
    </div>
  );
}
