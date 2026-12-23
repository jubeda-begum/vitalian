import { NavLink } from "react-router-dom";
import { Home, List, BarChart2, Smile, Settings, Sparkles } from "lucide-react";
import { openCoach } from "@/services/aiApi";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: Home },
  { to: "/habits", label: "My Habits", icon: List },
  { to: "/analytics", label: "Analytics", icon: BarChart2 },
  { to: "/mood", label: "Mood Tracker", icon: Smile },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col border-r border-slate-200 bg-white/70 pt-16 text-slate-900 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-200 md:flex">
      <nav className="mt-6 flex flex-col gap-1 px-3" aria-label="Main">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
              }`
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto p-3 pb-6">
        <button
          onClick={() => openCoach()}
          className="flex w-full items-center gap-3 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 px-3.5 py-3 text-left text-sm font-medium text-white shadow-sm transition hover:opacity-95"
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Ask your AI coach
            <span className="block text-xs font-normal text-white/80">Get advice from your own data</span>
          </span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
