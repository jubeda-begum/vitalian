import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { getCategory } from "@/lib/categories";

const dayLabel = (dateStr) =>
  new Date(`${dateStr}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

function ChartTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-white/10 dark:bg-slate-900">
      <p className="font-semibold">{d.date}</p>
      <p className="mt-0.5 text-slate-600 dark:text-slate-400">
        {d.completed} of {d.total} habits
      </p>
    </div>
  );
}

export default function WeekChart({ daily = [], categories = [], todayStr }) {
  const data = daily.map((d) => ({ ...d, day: dayLabel(d.date), isToday: d.date === todayStr }));
  const hasAny = data.some((d) => d.completed > 0);
  const cats = [...categories].sort((a, b) => b.completionRate - a.completionRate);

  return (
    <section className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-white/10 dark:bg-white/10 lg:grid-cols-5">
      <div className="bg-white/90 p-6 dark:bg-slate-900/80 lg:col-span-3">
        <h2 className="text-xl font-semibold">Last 7 days</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Habits completed each day</p>

        <div className="mt-4 h-48 text-slate-500 dark:text-slate-400">
          {hasAny ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "currentColor", fontSize: 12 }} />
                <YAxis hide allowDecimals={false} domain={[0, (max) => Math.max(max, 1)]} />
                <Tooltip cursor={{ fill: "currentColor", fillOpacity: 0.07 }} content={<ChartTip />} />
                <Bar dataKey="completed" radius={[8, 8, 8, 8]} minPointSize={4}>
                  {data.map((d) => (
                    <Cell key={d.date} fill="#818cf8" fillOpacity={d.isToday ? 1 : 0.45} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm">
              Complete a habit to see your week take shape.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white/90 p-6 dark:bg-slate-900/80 lg:col-span-2">
        <h2 className="text-xl font-semibold">By category</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Share of this week's target met</p>

        {cats.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Add habits to compare categories.</p>
        ) : (
          <ul className="mt-5 space-y-4">
            {cats.slice(0, 5).map((c) => {
              const cat = getCategory(c.name);
              const pct = Math.min(100, c.completionRate || 0);
              return (
                <li key={c.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <cat.icon className="h-4 w-4" style={{ color: cat.hex }} aria-hidden="true" />
                      {cat.label === "General" && c.name !== "general" ? c.name : cat.label}
                    </span>
                    <span className="tabular-nums text-slate-600 dark:text-slate-400">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div className={`h-full rounded-full ${cat.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
