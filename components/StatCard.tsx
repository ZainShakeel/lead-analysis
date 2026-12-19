export function StatCard({
  label,
  value,
  accent = "#5f9132",
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#ECECE8] bg-white px-5 py-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
    >
      {/* soft accent-tinted wash in the corner */}
      <span
        className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl opacity-[0.16] transition-opacity duration-300 group-hover:opacity-25"
        style={{ backgroundColor: accent }}
        aria-hidden
      />
      <span
        className="absolute left-0 top-0 h-full w-[3px] rounded-l-2xl"
        style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}66` }}
        aria-hidden
      />

      <p className="relative min-h-[2.2em] text-[11px] font-semibold uppercase leading-tight tracking-wider text-[#072929]/45">
        {label}
      </p>
      <p className="relative text-3xl font-bold text-[#072929]">{value}</p>
    </div>
  );
}
