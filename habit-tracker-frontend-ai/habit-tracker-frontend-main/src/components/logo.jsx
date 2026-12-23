import { Link } from "react-router-dom";
import { Activity } from "lucide-react";
import { BRAND } from "@/lib/brand";

export default function Logo({ className = "" }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label={`${BRAND.name} home`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/30 transition group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
        <Activity className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{BRAND.name}</span>
    </Link>
  );
}