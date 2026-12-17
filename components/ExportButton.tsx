import { IconDownload } from "@/components/icons";

// Plain download link to an export API route — no client JS needed, the
// browser handles the Content-Disposition response as a file download.
export function ExportButton({ href }: { href: string }) {
  return (
    <a
      href={href}
      className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-[#E0E0E0] bg-white text-[#072929] px-3.5 py-2 text-sm font-medium shadow-sm hover:bg-[#F7F9F5] transition"
    >
      <IconDownload />
      Export
    </a>
  );
}
