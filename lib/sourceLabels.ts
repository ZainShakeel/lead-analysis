// UI shows short labels (CP) but the DB stores the full HubSpot value
// (Channel Partner) — this is the single place that maps between them so
// the filter buttons and the Prisma `where` clause never drift apart.
export const SOURCE_OPTIONS = ["SMS", "Email", "PPC", "CP"] as const;
export type SourceOption = (typeof SOURCE_OPTIONS)[number];

export const SOURCE_LABEL_TO_DB_VALUE: Record<SourceOption, string> = {
  SMS: "SMS",
  Email: "Email",
  PPC: "PPC",
  CP: "Channel Partner",
};

export function sourceDbValueToLabel(dbValue: string | null): string {
  if (!dbValue) return "Unknown";
  const entry = Object.entries(SOURCE_LABEL_TO_DB_VALUE).find(([, v]) => v === dbValue);
  return entry ? entry[0] : dbValue;
}
