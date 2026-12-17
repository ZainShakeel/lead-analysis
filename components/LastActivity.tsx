import { Badge } from "@/components/Badge";

// Manual/batch HubSpot activity check — a human periodically checks HubSpot
// via the Claude Code session's MCP access and updates these fields. This
// component only displays whatever was last stored; it never checks live.
export function LastActivity({
  notePushed,
  pushRequestedAt,
  hasActivitySincePush,
}: {
  notePushed: boolean;
  pushRequestedAt: string | null;
  hasActivitySincePush: boolean | null;
}) {
  if (!notePushed && !pushRequestedAt) return <span className="text-gray-300">—</span>;
  if (hasActivitySincePush === null) return <Badge tone="neutral">Not checked yet</Badge>;
  if (hasActivitySincePush) return <Badge tone="success">Activity Done</Badge>;
  return <Badge tone="warning">No Activity</Badge>;
}
