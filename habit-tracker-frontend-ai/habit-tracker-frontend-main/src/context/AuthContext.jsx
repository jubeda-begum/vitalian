import { createContext, useState, useEffect } from "react";
import api from "../services/api";

// lightweight JWT decode (no external dependency) — only decodes payload
const decodeToken = (token) => {
  try {
    const payload = token.split('.')[1];
    const base = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(decodeURIComponent(escape(window.atob(base))));
    return json;
  } catch (err) {
    return null;
  }
};

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // we keep the token alongside any decoded user info
  const [user, setUser] = useState(null);

  // initialize from localStorage when app first loads
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = decodeToken(token);
        // make sure the token isn't expired (exp is in seconds)
        const now = Date.now() / 1000;
        if (decoded && decoded.exp && decoded.exp > now) {
          // decoded contains at least the user id and exp
          setUser({ token, ...decoded });
        } else {
          // token has expired, remove it and leave user null
          localStorage.removeItem("token");
        }
      } catch (err) {
        // invalid token, clear it
        localStorage.removeItem("token");
      }
    }
  }, []);

  const login = (userData, token) => {
    // userData may or may not contain token; always store both
    localStorage.setItem("token", token);
    try {
      const decoded = decodeToken(token);
      setUser({ token, ...decoded, ...userData });
    } catch (err) {
      setUser({ token, ...userData });
    }
  };

  const register = async (name, email, password) => {
    // call backend and return the parsed payload so callers can act on it
    const res = await api.post("/api/auth/register", { name, email, password });
    // return the data object (contains user + token)
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};