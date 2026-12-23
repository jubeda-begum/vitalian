import Sidebar from "./Sidebar";

/**
 * Shared layout for every signed-in page: sidebar on the left,
 * content on the right, correct spacing under the fixed navbar.
 */
export default function AppShell({ children }) {
  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-white">
      <Sidebar />
      <main className="min-w-0 flex-1 px-5 pb-16 pt-24 md:ml-64 md:px-10 md:pt-28">{children}</main>
    </div>
  );
}
