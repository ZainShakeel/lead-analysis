import Link from "next/link";
import { theme } from "@/lib/theme";

const BASE_TABS = [
  { href: "/leads/ni", label: "NI" },
  { href: "/leads/nql", label: "NQL" },
  { href: "/leads/unresponsive", label: "Unresponsive" },
  { href: "/leads/sent-to-qa", label: "Sent to QA" },
  { href: "/leads/qa-on-hold", label: "QA On Hold" },
  { href: "/leads/unapproved", label: "Unapproved" },
];

const DERIVED_TABS = [
  { href: "/leads/target-leads", label: "Target Leads" },
  { href: "/leads/alternative-numbers", label: "Alternative Numbers" },
  { href: "/leads/re-engagement", label: "Re-Engagement" },
];

export function NavBar() {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="font-semibold" style={{ color: theme.brand.primary }}>
          {theme.logo.alt} — Lead Analysis
        </Link>
        <Link
          href="/upload"
          className="rounded-md px-3 py-1.5 text-sm text-white"
          style={{ backgroundColor: theme.brand.primary }}
        >
          Upload Export
        </Link>
      </div>
      <nav className="max-w-6xl mx-auto px-4 pb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {BASE_TABS.map((t) => (
          <Link key={t.href} href={t.href} className="text-gray-600 hover:text-gray-900">
            {t.label}
          </Link>
        ))}
        <span className="text-gray-300">|</span>
        {DERIVED_TABS.map((t) => (
          <Link key={t.href} href={t.href} className="text-gray-600 hover:text-gray-900 font-medium">
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
