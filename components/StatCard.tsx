export function StatCard({
  label,
  value,
  accent = "#072929",
}: {
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm">
      <span
        className="absolute left-0 top-0 h-full w-1"
        style={{ backgroundColor: accent }}
        aria-hidden
      />
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-semibold mt-1.5 text-[#072929]">{value}</p>
    </div>
  );
}
