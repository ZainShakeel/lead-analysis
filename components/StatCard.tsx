export function StatCard({
  label,
  value,
  accent = "#B1FA63",
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl px-5 py-4 shadow-lg transition-transform duration-300"
      style={{
        background: "linear-gradient(145deg, #0B3B3B 0%, #072929 55%, #041818 100%)",
      }}
    >
      {/* glow orb */}
      <span
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-40 transition-opacity duration-300 group-hover:opacity-60"
        style={{ backgroundColor: accent }}
        aria-hidden
      />
      {/* subtle glass sheen */}
      <span
        className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-white/[0.06] to-transparent"
        aria-hidden
      />
      <span
        className="absolute left-0 top-0 h-full w-[3px] rounded-l-2xl"
        style={{ backgroundColor: accent, boxShadow: `0 0 12px ${accent}` }}
        aria-hidden
      />

      <p className="relative min-h-[2.2em] text-[11px] font-medium uppercase leading-tight tracking-wider text-white/55">
        {label}
      </p>
      <p
        className="relative text-3xl font-bold text-white"
        style={{ textShadow: `0 0 18px ${accent}33` }}
      >
        {value}
      </p>
    </div>
  );
}
