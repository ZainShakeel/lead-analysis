"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const BAR_COLORS = ["#072929", "#B1FA63", "#FE7733", "#2F2B3D", "#5f9132", "#9abf14"];

export function CategoryBarChart({ data }: { data: { name: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E6E6" />
        <XAxis dataKey="name" fontSize={12} stroke="#8f9499" tickLine={false} axisLine={{ stroke: "#E0E0E0" }} />
        <YAxis fontSize={12} allowDecimals={false} stroke="#8f9499" tickLine={false} axisLine={false} />
        <Tooltip
          cursor={{ fill: "#F4F2F0" }}
          contentStyle={{ borderRadius: 8, border: "1px solid #E6E6E6", fontSize: 13 }}
        />
        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={BAR_COLORS[i % BAR_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
