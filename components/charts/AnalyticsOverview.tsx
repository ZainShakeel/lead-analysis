"use client";

import { Area, AreaChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const DONUT_COLORS = ["#072929", "#B1FA63", "#FE7733", "#2F2B3D", "#5f9132", "#9abf14"];

export function AnalyticsOverview({
  statusSplit,
  trend,
  funnel,
}: {
  statusSplit: { name: string; count: number }[];
  trend: { day: string; count: number }[];
  funnel: { label: string; value: number }[];
}) {
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.value));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full">
      <div className="flex flex-col items-center justify-center">
        <ResponsiveContainer width="100%" height={140}>
          <PieChart>
            <Pie
              data={statusSplit}
              dataKey="count"
              nameKey="name"
              innerRadius={38}
              outerRadius={60}
              paddingAngle={2}
            >
              {statusSplit.map((entry, i) => (
                <Cell key={entry.name} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E6E6E6", fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
        <p className="text-xs text-gray-500 mt-1">Status split</p>
      </div>

      <div className="flex flex-col justify-center">
        <ResponsiveContainer width="100%" height={80}>
          <AreaChart data={trend} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#B1FA63" stopOpacity={0.7} />
                <stop offset="100%" stopColor="#B1FA63" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="count"
              stroke="#5f9132"
              strokeWidth={2}
              fill="url(#trendFill)"
            />
            <Tooltip
              labelFormatter={(label) => label}
              contentStyle={{ borderRadius: 8, border: "1px solid #E6E6E6", fontSize: 12 }}
            />
          </AreaChart>
        </ResponsiveContainer>
        <p className="text-xs text-gray-500 text-center -mt-1">Daily lead volume (last 14 days)</p>

        <div className="mt-3 space-y-1.5">
          {funnel.map((stage, i) => (
            <div key={stage.label} className="flex items-center gap-2">
              <span className="text-[11px] w-20 shrink-0 text-gray-500">{stage.label}</span>
              <div className="flex-1 h-2 rounded-full bg-[#F0F0EE] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(stage.value / maxFunnel) * 100}%`,
                    backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length],
                  }}
                />
              </div>
              <span className="text-[11px] w-10 text-right font-medium text-[#072929]">{stage.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
