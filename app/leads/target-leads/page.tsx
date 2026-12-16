import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TargetLeadsPage() {
  const results = await prisma.analysisResult.findMany({
    include: { lead: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="max-w-6xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-semibold mb-1">Target Leads</h1>
      <p className="text-sm text-gray-500 mb-4">
        NI/NQL leads flagged for re-approach — the SDR&apos;s status marking did
        not hold up against call-transcript evidence. {results.length} lead(s).
      </p>

      {results.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No re-approach candidates yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Original Status</th>
                <th className="px-3 py-2">Verdict</th>
                <th className="px-3 py-2">Evidence</th>
                <th className="px-3 py-2">Re-approach remark</th>
                <th className="px-3 py-2">HubSpot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2">
                    {r.lead.firstName} {r.lead.lastName}
                  </td>
                  <td className="px-3 py-2">{r.lead.category}</td>
                  <td className="px-3 py-2">{r.verdict}</td>
                  <td className="px-3 py-2 max-w-xs truncate">{r.evidence}</td>
                  <td className="px-3 py-2 max-w-xs truncate">{r.remark}</td>
                  <td className="px-3 py-2">
                    <a
                      href={r.lead.hubspotUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Open
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
