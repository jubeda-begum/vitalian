import { Link, useLocation } from "react-router-dom";
import { useContext, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, Flame, BarChart2, Smile, Bell, Target, Check, ArrowRight, Activity } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import Logo from "@/components/Logo";
import { BRAND } from "@/lib/brand";
import { CATEGORIES } from "@/lib/categories";

// sample data for the preview card only
const WEEK = [
  { day: "M", value: 55 },
  { day: "T", value: 70 },
  { day: "W", value: 62 },
  { day: "T", value: 88 },
  { day: "F", value: 76 },
  { day: "S", value: 96 },
  { day: "S", value: 82 },
];

function ScoreRing({ value = 82, size = 190 }) {
  const reduce = useReducedMotion();
  const stroke = 16;
  const c = size / 2;
  const r = c - stroke / 2 - 2;
  const circ = 2 * Math.PI * r;
  const target = circ * (1 - value / 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={`Wellness score ${value} percent`}>
        <defs>
          <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#e879f9" />
          </linearGradient>
        </defs>
        <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" className="text-white/15" strokeWidth={stroke} />
        <motion.circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="url(#scoreGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: reduce ? target : circ }}
          animate={{ strokeDashoffset: target }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          transform={`rotate(-90 ${c} ${c})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-5xl font-semibold tabular-nums leading-none">
          {value}
          <span className="text-2xl text-white/50">%</span>
        </p>
        <p className="mt-2 text-sm text-white/60">wellness score</p>
      </div>
    </div>
  );
}

function Reveal({ children, delay = 0, className = "" }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
}

function Aurora() {
  const reduce = useReducedMotion();
  const drift = (x, y, d) =>
    reduce ? {} : { animate: { x: [0, x, 0], y: [0, y, 0] }, transition: { duration: d, repeat: Infinity, ease: "easeInOut" } };
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem] overflow-hidden" aria-hidden="true">
      <motion.div className="absolute -left-24 top-0 h-[30rem] w-[30rem] rounded-full bg-indigo-500/25 blur-3xl" {...drift(60, 40, 18)} />
      <motion.div className="absolute right-0 top-10 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/20 blur-3xl" {...drift(-50, 60, 22)} />
      <motion.div className="absolute left-1/3 top-64 h-[24rem] w-[24rem] rounded-full bg-sky-400/20 blur-3xl" {...drift(40, -40, 20)} />
    </div>
  );
}

function Home() {
  const { user } = useContext(AuthContext);
  const { hash, key } = useLocation();
  const signedIn = Boolean(user?.token);

  // scroll to a section such as /#how-it-works once the page has rendered
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" }), 100);
    return () => clearTimeout(t);
  }, [hash, key]);

  const primary = signedIn ? { to: "/dashboard", label: "Go to Dashboard" } : { to: "/register", label: "Get started" };
  const secondary = signedIn ? { to: "/habits", label: "My Habits" } : { to: "/#how-it-works", label: "See how it works" };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-white">
      <Aurora />

      {/* ===== Hero ===== */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-32 lg:grid-cols-2 lg:pt-40">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-indigo-300/50 bg-white/70 px-4 py-1.5 text-sm font-medium text-indigo-700 backdrop-blur dark:border-indigo-400/30 dark:bg-white/5 dark:text-indigo-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            AI-powered habit coaching
          </p>

          <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] md:text-7xl">
            Small habits.
            <br />
            <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
              A stronger you.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300 md:text-xl">
            {BRAND.name} brings your habits, streaks and mood into one place, and an AI coach that reads your real
            progress and tells you what to do next.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link
              to={primary.to}
              className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-8 py-4 font-semibold text-white shadow-xl shadow-indigo-600/30 transition hover:bg-indigo-700 motion-reduce:transition-none"
            >
              {primary.label}
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
            </Link>
            <Link
              to={secondary.to}
              className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white/60 px-8 py-4 font-semibold backdrop-blur transition hover:bg-white dark:border-white/20 dark:bg-white/5 dark:hover:bg-white/10"
            >
              {secondary.label}
            </Link>
          </div>

          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600 dark:text-slate-400">
            {["Streak tracking", "Mood insights", "AI coach", "Smart reminders"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Product preview */}
        <Reveal delay={0.1} className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative rounded-[2rem] bg-slate-900 p-8 text-white shadow-2xl shadow-indigo-900/30 ring-1 ring-white/10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-white/60">Overview</p>
                <p className="text-xl font-semibold">Your wellness at a glance</p>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70">Sample data</span>
            </div>

            <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row">
              <ScoreRing value={82} />
              <div className="w-full flex-1">
                <p className="text-sm text-white/60">Last 7 days</p>
                <div className="mt-3 flex h-28 items-end gap-2" aria-hidden="true">
                  {WEEK.map((d, i) => (
                    <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="w-full rounded-t-md bg-indigo-400/80" style={{ height: `${d.value * 0.78}%` }} />
                      <span className="text-xs text-white/50">{d.day}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/70">
              {["fitness", "nutrition", "mindfulness", "sleep"].map((key) => (
                <li key={key} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORIES[key].hex }} aria-hidden="true" />
                  {CATEGORIES[key].label}
                </li>
              ))}
            </ul>
          </div>

          <div className="absolute -bottom-6 -right-3 hidden w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-slate-800 sm:block">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Flame className="h-4 w-4 text-orange-500" aria-hidden="true" />
              12-day streak
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Morning walk. Keep the chain going.</p>
          </div>

          <div className="absolute -right-3 -top-5 hidden w-60 rounded-2xl bg-gradient-to-br from-indigo-400/70 via-fuchsia-400/40 to-sky-400/70 p-px shadow-xl sm:block">
            <div className="rounded-[15px] bg-white p-4 dark:bg-slate-800">
              <p className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                AI insight
              </p>
              <p className="mt-1 text-sm font-semibold">Your mood is higher on workout days.</p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===== Features (bento) ===== */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-6 pb-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-bold md:text-5xl">Everything you need to stay consistent</h2>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
            Simple to use every day, with insight underneath when you want it.
          </p>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-6">
          {/* AI coach */}
          <Reveal className="md:col-span-3 md:row-span-2">
            <div className="flex h-full flex-col rounded-3xl bg-gradient-to-br from-indigo-400/70 via-fuchsia-400/40 to-sky-400/70 p-px">
              <div className="flex h-full flex-col rounded-[23px] bg-white p-8 dark:bg-slate-900">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-2xl font-semibold">An AI coach that knows your data</h3>
                <p className="mt-2 text-slate-600 dark:text-slate-400">
                  Ask why you keep missing a habit and get an answer based on your own streaks and mood, not generic advice.
                </p>
                <div className="mt-6 space-y-3 text-sm">
                  <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-white">
                    Why do I skip my evening walk?
                  </p>
                  <p className="w-fit max-w-[90%] rounded-2xl rounded-bl-md bg-slate-100 px-4 py-2.5 dark:bg-white/10">
                    You complete it 6 of 7 days when it's before 6 pm, but only 2 of 7 after. Try moving it earlier this week.
                  </p>
                </div>
                <p className="mt-4 text-xs text-slate-500">Example conversation</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.05} className="md:col-span-3">
            <div className="h-full rounded-3xl border border-slate-200 bg-white/70 p-8 backdrop-blur dark:border-white/10 dark:bg-white/5">
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-500">
                  <Flame className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="flex gap-1.5" aria-hidden="true">
                  {[1, 1, 1, 1, 0, 1, 1].map((on, i) => (
                    <span key={i} className={`h-7 w-3 rounded-full ${on ? "bg-orange-400" : "bg-slate-200 dark:bg-white/10"}`} />
                  ))}
                </div>
              </div>
              <h3 className="mt-5 text-xl font-semibold">Streaks that motivate</h3>
              <p className="mt-2 text-slate-600 dark:text-slate-400">Watch your streaks grow and see which habit to protect today.</p>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-3">
            <div className="grid h-full gap-6 rounded-3xl border border-slate-200 bg-white/70 p-8 backdrop-blur dark:border-white/10 dark:bg-white/5 sm:grid-cols-2">
              <div>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500">
                  <BarChart2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-xl font-semibold">Clear analytics</h3>
                <p className="mt-2 text-slate-600 dark:text-slate-400">See your week at a glance.</p>
              </div>
              <div className="flex items-end gap-2" aria-hidden="true">
                {[40, 65, 50, 85, 70, 95, 60].map((h, i) => (
                  <span key={i} className="w-full rounded-t-lg bg-indigo-400/70" style={{ height: `${h}px` }} />
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.05} className="md:col-span-2">
            <div className="h-full rounded-3xl border border-slate-200 bg-white/70 p-8 backdrop-blur dark:border-white/10 dark:bg-white/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                <Smile className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-semibold">Mood tracking</h3>
              <p className="mt-2 text-slate-600 dark:text-slate-400">Log how you feel and see how it connects to your habits.</p>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-2">
            <div className="h-full rounded-3xl border border-slate-200 bg-white/70 p-8 backdrop-blur dark:border-white/10 dark:bg-white/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
                <Bell className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-semibold">Smart reminders</h3>
              <p className="mt-2 text-slate-600 dark:text-slate-400">Pick the days and time for each habit and get nudged when it counts.</p>
            </div>
          </Reveal>

          <Reveal delay={0.15} className="md:col-span-2">
            <div className="h-full rounded-3xl border border-slate-200 bg-white/70 p-8 backdrop-blur dark:border-white/10 dark:bg-white/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-500/10 text-pink-500">
                <Target className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-xl font-semibold">Wellness score</h3>
              <p className="mt-2 text-slate-600 dark:text-slate-400">One number that shows how your habits add up.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== How it works ===== */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-24 px-6 pb-28">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-bold md:text-5xl">Up and running in three steps</h2>
        </Reveal>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            ["Add your habits", "Create your own, or tell the AI your goal and pick from its ideas."],
            ["Check them off daily", "One tap per habit. Or type what you did and let AI log it for you."],
            ["Get guidance", "Review your week, spot patterns, and ask your coach what to do next."],
          ].map(([title, text], i) => (
            <Reveal key={title} delay={i * 0.08}>
              <div className="h-full rounded-3xl border border-slate-200 bg-white/70 p-8 backdrop-blur dark:border-white/10 dark:bg-white/5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">{i + 1}</span>
                <h3 className="mt-5 text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-slate-600 dark:text-slate-400">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ===== Final call to action ===== */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-8 py-16 text-center text-white shadow-2xl shadow-indigo-600/30 md:py-20">
            <Activity className="absolute -right-6 -top-6 h-48 w-48 text-white/10" aria-hidden="true" />
            <h2 className="relative text-4xl font-bold md:text-5xl">Start your first streak today</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/85">
              Pick one small habit. {BRAND.name} will help you keep it going.
            </p>
            <Link
              to={primary.to}
              className="relative mt-8 inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-4 font-semibold text-indigo-700 shadow-lg transition hover:bg-indigo-50 motion-reduce:transition-none"
            >
              {primary.label}
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ===== Footer ===== */}
      <footer className="border-t border-slate-200 dark:border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-slate-600 dark:text-slate-400 sm:flex-row">
          <Logo />
          <p>© {new Date().getFullYear()} {BRAND.name}. {BRAND.tagline}.</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;