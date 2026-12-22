"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { theme } from "@/lib/theme";
import {
  IconHome,
  IconInbox,
  IconPhoneOff,
  IconSend,
  IconPause,
  IconXCircle,
  IconTarget,
  IconPhoneCall,
  IconRefresh,
  IconCheckCircle,
  IconActivity,
  IconSprout,
  IconClipboardList,
} from "@/components/icons";

const BASE_TABS = [
  { href: "/leads/ni", label: "NI", icon: IconInbox },
  { href: "/leads/nql", label: "NQL", icon: IconInbox },
  { href: "/leads/unresponsive", label: "Unresponsive", icon: IconPhoneOff },
  { href: "/leads/sent-to-qa", label: "Sent to QA", icon: IconSend },
  { href: "/leads/qa-on-hold", label: "QA On Hold", icon: IconPause },
  { href: "/leads/unapproved", label: "Unapproved", icon: IconXCircle },
];

const DERIVED_TABS = [
  { href: "/", label: "Dashboard", icon: IconHome },
  { href: "/leads/target-leads", label: "Target Leads", icon: IconTarget },
  { href: "/leads/alternative-numbers", label: "Alternative Numbers", icon: IconPhoneCall },
  { href: "/leads/lead-nurturing", label: "Lead Nurturing", icon: IconSprout },
  { href: "/leads/d2-checker", label: "D+2 Checker", icon: IconActivity },
  { href: "/leads/re-engagement", label: "Re-Engagement", icon: IconRefresh },
  { href: "/leads/last-activity-check", label: "Last Activity Check", icon: IconActivity },
  { href: "/leads/daily-run-log", label: "Daily Run Log", icon: IconClipboardList },
  { href: "/leads/cf-conversions", label: "CF Conversions", icon: IconCheckCircle },
  { href: "/leads/resolved", label: "Resolved", icon: IconCheckCircle },
];

function NavLink({
  href,
  label,
  icon: IconComp,
  active,
}: {
  href: string;
  label: string;
  icon: (p: React.SVGProps<SVGSVGElement>) => React.JSX.Element;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors border-l-2 ${
        active
          ? "bg-white/10 border-[#B1FA63] text-white font-medium"
          : "border-transparent text-white/70 hover:text-white hover:bg-white/5"
      }`}
    >
      <IconComp className={active ? "text-[#B1FA63]" : "text-white/50 group-hover:text-white/80"} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export function Sidebar({ user }: { user?: { name: string | null; email: string } | null }) {
  const pathname = usePathname();

  return (
    <aside
      className="hidden md:flex md:flex-col w-64 shrink-0 h-screen sticky top-0 overflow-y-auto"
      style={{ backgroundColor: theme.brand.primary }}
    >
      <div className="px-5 pt-6 pb-4 border-b border-white/10">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10 transition-colors hover:bg-white/10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={theme.logo.src} alt={theme.logo.alt} className="h-7 w-auto" />
        </Link>
        <p className="text-[11px] uppercase tracking-wide text-white/40 mt-2.5">Lead Analysis</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-6">
        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-white/35 mb-1.5">
            Analysis
          </p>
          <div className="space-y-0.5">
            {DERIVED_TABS.map((t) => (
              <NavLink key={t.href} {...t} active={pathname === t.href} />
            ))}
          </div>
        </div>

        <div>
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wide text-white/35 mb-1.5">
            Categories
          </p>
          <div className="space-y-0.5">
            <NavLink
              href="/leads/conversions"
              label="Conversions"
              icon={IconCheckCircle}
              active={pathname === "/leads/conversions"}
            />
            {BASE_TABS.map((t) => (
              <NavLink key={t.href} {...t} active={pathname === t.href} />
            ))}
          </div>
        </div>
      </nav>

      {user && (
        <div className="px-5 py-3 border-t border-white/10">
          <p className="text-xs text-white/70 truncate">{user.name ?? user.email}</p>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              // Full reload (not router.push) so no stale client state survives logout.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.href = "/login";
            }}
            className="text-[11px] text-white/40 hover:text-white/70 mt-0.5"
          >
            Log out
          </button>
        </div>
      )}
      <div className="px-5 py-3 border-t border-white/10 text-[11px] text-white/35">
        Software Finder &copy; {new Date().getFullYear()}
      </div>
    </aside>
  );
}
