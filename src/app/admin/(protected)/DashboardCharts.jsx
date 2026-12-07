"use client";

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { useEffect, useState } from "react";

const DONUT_COLORS = {
  New: "#3b82f6",
  "In Progress": "#f59e0b",
  Closed: "#ffffff26",
};

function CustomTooltipTrend({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#241A38] px-3 py-2 text-xs shadow-xl">
      <p className="text-white/50">{label}</p>
      <p className="mt-0.5 font-medium text-brand-light">{payload[0].value} inquiries</p>
    </div>
  );
}

function CustomTooltipDonut({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#241A38] px-3 py-2 text-xs shadow-xl">
      <p className="font-medium text-white">{payload[0].name}</p>
      <p className="mt-0.5 text-white/60">{payload[0].value}</p>
    </div>
  );
}

export default function DashboardCharts({ trendData, statusData }) {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const update = () => setLight(document.documentElement.dataset.theme === "light");
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  const axisColor = light ? "#777187" : "rgba(255,255,255,0.3)";
  const gridColor = light ? "#e4e1f0" : "rgba(255,255,255,0.05)";
  const hasInquiries = statusData.some((s) => s.value > 0);

  return (
    <div className="mb-8 grid gap-6 xl:grid-cols-[1fr_280px]">
      {/* Inquiry Trend */}
      <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
        <div className="border-b border-white/10 px-5 py-4">
          <h2 className="text-sm font-medium text-white">Inquiry trend</h2>
          <p className="mt-0.5 text-xs text-white/40">Last 30 days</p>
        </div>
        <div className="px-2 py-4" style={{ height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 4, right: 16, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#633ee9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#633ee9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: axisColor, fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                interval={4}
              />
              <YAxis
                tick={{ fill: axisColor, fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltipTrend />} cursor={{ stroke: light ? "#cbc5dd" : "rgba(255,255,255,0.1)" }} />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#633ee9"
                strokeWidth={2}
                fill="url(#trendGrad)"
                dot={false}
                activeDot={{ r: 4, fill: "#ac96f4", strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status Donut */}
      <div className="rounded-2xl border border-white/10 bg-[#1D1929] overflow-hidden">
        <div className="border-b border-white/10 px-5 py-4">
          <h2 className="text-sm font-medium text-white">Status breakdown</h2>
          <p className="mt-0.5 text-xs text-white/40">All inquiries</p>
        </div>
        <div className="flex items-center justify-center py-4" style={{ height: 200 }}>
          {hasInquiries ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={DONUT_COLORS[entry.name] ?? "#6b7280"} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltipDonut />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(v) => <span style={{ color: light ? "#4b465c" : "rgba(255,255,255,0.6)", fontSize: 11 }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-white/30">No inquiries yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
