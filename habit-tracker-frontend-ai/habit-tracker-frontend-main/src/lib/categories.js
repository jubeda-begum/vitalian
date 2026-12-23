import { Activity, Leaf, Brain, Moon, Star } from "lucide-react";

// One source of truth for how each habit category looks.
// Class names are written out in full so Tailwind can see them.
export const CATEGORIES = {
  fitness: {
    label: "Fitness",
    icon: Activity,
    hex: "#fb923c",
    tint: "bg-orange-500/10 text-orange-600 dark:text-orange-300",
    bar: "bg-orange-400",
  },
  nutrition: {
    label: "Nutrition",
    icon: Leaf,
    hex: "#34d399",
    tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
    bar: "bg-emerald-400",
  },
  mindfulness: {
    label: "Mindfulness",
    icon: Brain,
    hex: "#a78bfa",
    tint: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
    bar: "bg-violet-400",
  },
  sleep: {
    label: "Sleep",
    icon: Moon,
    hex: "#38bdf8",
    tint: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
    bar: "bg-sky-400",
  },
  general: {
    label: "General",
    icon: Star,
    hex: "#f472b6",
    tint: "bg-pink-500/10 text-pink-600 dark:text-pink-300",
    bar: "bg-pink-400",
  },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES);

export const getCategory = (key) => CATEGORIES[key] || CATEGORIES.general;
