import { renderCategoryPage } from "@/lib/categoryPage";
import type { LeadSearchParams } from "@/lib/leadQuery";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<LeadSearchParams>;
}) {
  return renderCategoryPage("Unresponsive", "Unresponsive", await searchParams);
}
