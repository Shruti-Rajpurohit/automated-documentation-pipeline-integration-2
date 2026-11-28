import { db } from "@/db";
import { products, toneProfiles } from "@/db/schema";
import { ensureWorkspaceBootstrap } from "@/lib/seed";
import { PageHeader } from "@/components/page-header";
import { ProductManager } from "@/components/product-manager";
import { eq, inArray } from "drizzle-orm";
import { resolvePageActor } from "@/lib/identity";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const actor = await resolvePageActor();
  if (!actor) return null;
  await ensureWorkspaceBootstrap();
  const productRows = await db.select().from(products)
    .where(eq(products.organizationId, actor.organizationId)).orderBy(products.name);
  const tones = productRows.length
    ? await db.select().from(toneProfiles)
        .where(inArray(toneProfiles.productId, productRows.map((product) => product.id)))
    : [];
  return (
    <div>
      <PageHeader
        kicker="workspace configuration"
        title="Products and repositories"
        sub="Connect source and documentation repositories, set drafting defaults, and sync documentation into the review corpus."
      />
      <ProductManager products={productRows.map((product) => {
        const tone = tones.find((item) => item.productId === product.id);
        return {
          ...product,
          voice: tone?.voice ?? "Direct and plain",
          rules: tone?.rules ?? [],
        };
      })} />
    </div>
  );
}
