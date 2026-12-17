import Link from "next/link";
import { IconUpload } from "@/components/icons";

export function PageHeader({
  title,
  subtitle,
  showUpload = true,
}: {
  title: string;
  subtitle?: string;
  showUpload?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-[#072929] tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {showUpload && (
        <Link
          href="/upload"
          className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#B1FA63] text-[#072929] px-3.5 py-2 text-sm font-medium shadow-sm hover:brightness-95 transition"
        >
          <IconUpload />
          Upload Export
        </Link>
      )}
    </div>
  );
}
