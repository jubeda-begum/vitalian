import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { Rocket } from "lucide-react";

function Register() {
  const navigate = useNavigate();
  const { register: contextRegister, login } = useContext(AuthContext);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { user, token } = await contextRegister(name, email, password);
      login(user, token);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err.response) {
        setError(err.response.data?.message || "Registration failed");
      } else {
        setError("Cannot connect to server.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-white px-6 relative">

      <div className="absolute w-[500px] h-[500px] bg-indigo-600/20 blur-3xl rounded-full -z-10"></div>

      <form
        onSubmit={handleRegister}
        className="w-full max-w-md bg-white/80 dark:bg-white/5 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-3xl p-10 shadow-2xl"
      >
        <div className="text-center mb-8">
          <Rocket className="mx-auto w-12 h-12 text-indigo-400 mb-4" />
          <h1 className="text-3xl font-bold">
            Start Your <span className="text-indigo-400">Journey</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2 text-sm">
            Build habits that transform your life
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/20 border border-red-500/40 rounded-xl p-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-5">

          <input
            type="text"
            placeholder="Full Name"
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Email Address"
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/10 border border-slate-200 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 py-3 rounded-xl font-semibold transition transform hover:scale-[1.02]"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </div>

        <p className="text-center text-slate-600 dark:text-slate-400 text-sm mt-6">
          Already registered?{" "}
          <Link to="/login" className="text-indigo-400 hover:underline">
            Sign In
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Register;