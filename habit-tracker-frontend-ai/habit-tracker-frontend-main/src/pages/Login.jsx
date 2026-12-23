import { Link, useNavigate } from "react-router-dom";
import { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import API from "../services/api";
import { Target } from "lucide-react";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await API.post("/api/auth/login", { email, password });
      login(res.data.user, res.data.token);
      navigate("/dashboard");
    } catch (err) {
      if (err.response) {
        setError(err.response.data?.message || "Login failed");
      } else {
        setError("Cannot connect to server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-white px-6 relative">

      {/* glow effect */}
      <div className="absolute w-[500px] h-[500px] bg-indigo-600/20 blur-3xl rounded-full -z-10"></div>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white/80 dark:bg-white/5 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-3xl p-10 shadow-2xl"
      >
        <div className="text-center mb-8">
          <Target className="mx-auto w-12 h-12 text-indigo-400 mb-4" />
          <h1 className="text-3xl font-bold">
            Welcome Back
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2 text-sm">
            Continue building your habits
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/20 border border-red-500/40 rounded-xl p-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-5">

          <div>
            <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2">
              Email
            </label>
            <input
              type="email"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2">
              Password
            </label>
            <input
              type="password"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl font-semibold transition transform hover:scale-[1.02]"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </div>

        <p className="text-center text-slate-600 dark:text-slate-400 text-sm mt-6">
          New here?{" "}
          <Link to="/register" className="text-indigo-400 hover:underline">
            Create account
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Login;