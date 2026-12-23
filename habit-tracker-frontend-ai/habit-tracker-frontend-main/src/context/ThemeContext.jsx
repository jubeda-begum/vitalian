import { createContext, useContext, useEffect, useMemo, useState } from "react";

const ThemeContext = createContext(null);

const THEME_KEY = "theme";

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY);
    const initial = stored === "light" || stored === "dark" ? stored : "light";
    setTheme(initial);
    applyTheme(initial);
  }, []);

  const value = useMemo(() => {
    const set = (next) => {
      setTheme(next);
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    };
    const toggle = () => set(theme === "dark" ? "light" : "dark");
    return { theme, setTheme: set, toggleTheme: toggle };
  }, [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return { theme: "light", setTheme: () => {}, toggleTheme: () => {} };
  }
  return ctx;
}

