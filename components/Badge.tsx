import type { LeadCategory } from "@prisma/client";
import { CATEGORY_LABELS } from "@/lib/categoryMap";

// Tints/shades of the brand palette so category badges feel part of the
// same system rather than an unrelated color scheme.
const CATEGORY_STYLES: Record<LeadCategory, string> = {
  NI: "bg-[#EDE9FE] text-[#2F2B3D]",
  NQL: "bg-[#FBE9DD] text-[#9A4A1A]",
  Unresponsive: "bg-[#F3EAEA] text-[#7A3B3B]",
  SentToQA: "bg-[#E6F5EE] text-[#0D6B4A]",
  QAOnHold: "bg-[#FFF3D6] text-[#8A6400]",
  Unapproved: "bg-[#FDE2E2] text-[#9B1C1C]",
};

export function CategoryBadge({ category }: { category: LeadCategory }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ring-black/[0.04] ${CATEGORY_STYLES[category]}`}
    >
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function Badge({
  children,
  tone = "neutral",
  title,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "warning" | "danger" | "success";
  title?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-[#F4F2F0] text-[#072929]",
    accent: "bg-[#EAFBD8] text-[#3C6B10]",
    warning: "bg-[#FFEEE3] text-[#B4490F]",
    danger: "bg-[#FDE2E2] text-[#9B1C1C]",
    success: "bg-[#E7F3DD] text-[#3C6B10]",
  };
  return (
    <span
      title={title}
      className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ring-black/[0.04] ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
