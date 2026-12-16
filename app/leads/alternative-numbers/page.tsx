import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AlternativeNumbersPage() {
  const results = await prisma.alternateNumber.findMany({
    include: { lead: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="max-w-6xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-semibold mb-1">Alternative Numbers</h1>
      <p className="text-sm text-gray-500 mb-4">
        Unresponsive leads, and NI leads with a number/contact issue, that
        have a researched alternate number. {results.length} lead(s).
      </p>

      {results.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No alternate numbers found yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Original Number</th>
                <th className="px-3 py-2">Alternate Number</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Verification</th>
                <th className="px-3 py-2">Remark</th>
                <th className="px-3 py-2">HubSpot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2">
                    {r.lead.firstName} {r.lead.lastName}
                  </td>
                  <td className="px-3 py-2">{r.originalNumber ?? "—"}</td>
                  <td className="px-3 py-2">{r.alternateNumber}</td>
                  <td className="px-3 py-2">{r.source}</td>
                  <td className="px-3 py-2">{r.verificationStatus}</td>
                  <td className="px-3 py-2 max-w-xs truncate">{r.researchRemark}</td>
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
