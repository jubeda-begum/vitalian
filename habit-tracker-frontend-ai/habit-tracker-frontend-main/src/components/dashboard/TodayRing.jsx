import { motion, useReducedMotion } from "framer-motion";
import { getCategory } from "@/lib/categories";

const polar = (cx, cy, r, deg) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
};

const arc = (cx, cy, r, start, end) => {
  const [x1, y1] = polar(cx, cy, r, start);
  const [x2, y2] = polar(cx, cy, r, end);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${end - start > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};

/**
 * A ring with one segment per habit. A segment lights up in its category colour
 * once that habit is done today. Past 12 habits it falls back to a plain progress ring.
 */
export default function TodayRing({ habits, size = 220 }) {
  const reduce = useReducedMotion();
  const n = habits.length;
  const done = habits.filter((h) => h.done).length;
  const stroke = 16;
  const c = size / 2;
  const r = c - stroke / 2 - 2;
  const segmented = n > 0 && n <= 12;

  const segments = [];
  if (segmented) {
    const gap = n > 1 ? 9 : 0;
    const span = 360 / n;
    habits.forEach((h, i) => {
      const start = i * span + gap / 2;
      const end = Math.min(start + span - gap, i * span + 359.9);
      segments.push({ ...h, d: arc(c, c, r, start, Math.max(end, start + 0.1)) });
    });
  }

  const transition = (i) => (reduce ? { duration: 0 } : { duration: 0.5, delay: i * 0.06 });

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role="img"
        aria-label={`${done} of ${n} habits done today`}
      >
        {segmented ? (
          segments.map((s, i) => (
            <g key={s.id}>
              <path d={s.d} fill="none" stroke="currentColor" className="text-white/15" strokeWidth={stroke} strokeLinecap="round" />
              {s.done && (
                <motion.path
                  key={`${s.id}-done`}
                  d={s.d}
                  fill="none"
                  stroke={getCategory(s.category).hex}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={transition(i)}
                />
              )}
            </g>
          ))
        ) : (
          <>
            <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" className="text-white/15" strokeWidth={stroke} />
            {n > 0 && done > 0 && (
              <motion.path
                d={arc(c, c, r, 0, Math.min(359.9, (done / n) * 360))}
                fill="none"
                stroke="#818cf8"
                strokeWidth={stroke}
                strokeLinecap="round"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={transition(0)}
              />
            )}
          </>
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-5xl font-semibold tabular-nums leading-none">
          {done}
          <span className="text-2xl text-white/45">/{n}</span>
        </p>
        <p className="mt-2 text-sm text-white/60">{n === 0 ? "No habits yet" : "done today"}</p>
      </div>
    </div>
  );
}
