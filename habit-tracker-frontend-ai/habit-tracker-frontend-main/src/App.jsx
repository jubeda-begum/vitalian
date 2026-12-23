import { Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Analytics from "./pages/Analytics";
import Mood from "./pages/Mood";
import Settings from "./pages/Settings";
import Navbar from "./components/Navbar";
import { useContext } from "react";
import { AuthContext } from "./context/AuthContext";
import Habits from "./pages/Habits";
import AICoach from "./components/ai/AICoach";
function App() {
  const { user } = useContext(AuthContext);

  const isAuthenticated = !!user?.token;

  return (
    <>
      <Navbar />
      <div>
        <Routes>
          <Route path="/" element={<Home />} />

          <Route
            path="/login"
            element={
              !isAuthenticated ? <Login /> : <Navigate to="/dashboard" />
            }
          />

          <Route
            path="/register"
            element={
              !isAuthenticated ? <Register /> : <Navigate to="/dashboard" />
            }
          />

          <Route
            path="/dashboard"
            element={isAuthenticated ? <Dashboard /> : <Navigate to="/" />}
          />

          <Route
            path="/habits"
            element={isAuthenticated ? <Habits /> : <Navigate to="/" />}
          />

          <Route
            path="/analytics"
            element={isAuthenticated ? <Analytics /> : <Navigate to="/" />}
          />

          <Route
            path="/mood"
            element={isAuthenticated ? <Mood /> : <Navigate to="/" />}
          />

          <Route
            path="/settings"
            element={isAuthenticated ? <Settings /> : <Navigate to="/" />}
          />

          <Route
            path="/profile"
            element={isAuthenticated ? <Profile /> : <Navigate to="/" />}
          />

          {/* fallback */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
      <AICoach />
    </>
  );
}

export default App;