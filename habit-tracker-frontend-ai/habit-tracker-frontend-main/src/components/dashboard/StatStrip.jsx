/** One panel, four figures, hairline dividers: quieter than four separate cards. */
export default function StatStrip({ items }) {
  return (
    <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-white/10 dark:bg-white/10">
      {items.map((item) => (
        <div key={item.label} className="bg-white/90 p-5 dark:bg-slate-900/80">
          <dt className="text-sm text-slate-600 dark:text-slate-400">{item.label}</dt>
          <dd className="mt-2 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold tabular-nums">{item.value}</span>
            {item.unit && <span className="text-sm text-slate-500 dark:text-slate-400">{item.unit}</span>}
          </dd>
          {item.hint && (
            <p className={`mt-1.5 flex items-center gap-1 text-xs ${item.hintClass || "text-slate-500 dark:text-slate-400"}`}>
              {item.hintIcon}
              {item.hint}
            </p>
          )}
        </div>
      ))}
    </dl>
  );
}
