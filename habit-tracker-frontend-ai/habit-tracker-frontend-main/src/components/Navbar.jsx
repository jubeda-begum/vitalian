import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState, useContext, useEffect, useRef } from "react";
import { User, Settings, LogOut } from "lucide-react";
import NotificationCenter from "./NotificationCenter";
import ReminderWatcher from "./ReminderWatcher";
import Logo from "./Logo";
import { AuthContext } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `py-2 font-semibold transition-colors ${
    isActive
      ? "text-indigo-600 dark:text-indigo-300 border-b-2 border-indigo-500 dark:border-indigo-400"
      : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
  }`;

const plainLink =
  "py-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold transition-colors";

const menuItem =
  "flex w-full items-center gap-3 px-5 py-3 text-left font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors";

function Navbar() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout: contextLogout } = useContext(AuthContext);

  // close the menu when you go to another page
  useEffect(() => setIsDropdownOpen(false), [location.pathname]);

  // ...and when you click anywhere else or press Escape
  useEffect(() => {
    if (!isDropdownOpen) return;
    const onDown = (e) => menuRef.current && !menuRef.current.contains(e.target) && setIsDropdownOpen(false);
    const onKey = (e) => e.key === "Escape" && setIsDropdownOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isDropdownOpen]);

  const handleLogout = () => {
    setIsDropdownOpen(false);
    contextLogout();
    navigate("/login");
  };

  // hide navbar on login/register pages to keep them clean
  if (["/login", "/register"].includes(location.pathname)) {
    return null;
  }

  return (
    <nav className="h-16 fixed w-full top-0 z-50 bg-white/70 dark:bg-slate-950/60 backdrop-blur-xl border-b border-slate-200 dark:border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-full flex justify-between items-center">
        <Logo className="hover:opacity-90 transition-opacity" />

        {user?.token ? (
          <div className="flex items-center gap-6">
            <NavLink to="/" end className={linkClass}>Home</NavLink>
            <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>

            <ReminderWatcher />
            <NotificationCenter />

            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setIsDropdownOpen((v) => !v)}
                aria-expanded={isDropdownOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 bg-white/80 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 px-4 py-2 rounded-lg transition-colors border border-slate-200 dark:border-white/10"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline text-slate-800 dark:text-slate-200 font-semibold">Menu</span>
              </button>
              {isDropdownOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl shadow-xl overflow-hidden">
                  <Link to="/profile" role="menuitem" onClick={() => setIsDropdownOpen(false)} className={`${menuItem} border-b border-slate-200 dark:border-white/10`}>
                    <User className="h-4 w-4" aria-hidden="true" /> Profile
                  </Link>
                  <Link to="/settings" role="menuitem" onClick={() => setIsDropdownOpen(false)} className={`${menuItem} border-b border-slate-200 dark:border-white/10`}>
                    <Settings className="h-4 w-4" aria-hidden="true" /> Settings
                  </Link>
                  <button role="menuitem" onClick={handleLogout} className={`${menuItem} !text-red-600 dark:!text-red-300`}>
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-5">
            <Link to="/#how-it-works" className={plainLink}>How it works</Link>
            <Link to="/login" className="text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold transition-colors">
              Login
            </Link>
            <Link to="/register" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-full font-bold transition-colors shadow-lg shadow-indigo-600/20">
              Get Started
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
