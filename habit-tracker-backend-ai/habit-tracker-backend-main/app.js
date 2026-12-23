import express from "express";
import cors from "cors";

import authRoutes from "./routes/authRoutes.js";
import habitRoutes from "./routes/habitRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

import { errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

/* ---------------------------
   MIDDLEWARE
---------------------------- */

// In production set FRONTEND_URL (e.g. https://your-app.vercel.app). Comma-separate for several.
const allowedOrigins = (process.env.FRONTEND_URL || "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors(allowedOrigins.length ? { origin: allowedOrigins } : undefined));
app.use(express.json());

/* ---------------------------
   ROOT TEST ROUTE
---------------------------- */

app.get("/", (req, res) => {
  res.json({ message: "HealthyHabits API Running..." });
});

/* ---------------------------
   DEBUG TEST ROUTE (IMPORTANT)
---------------------------- */

app.get("/api/test", (req, res) => {
  res.json({ message: "API route working ✅" });
});

/* ---------------------------
   ROUTES
---------------------------- */

app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);

/* ---------------------------
   404 HANDLER (VERY IMPORTANT)
---------------------------- */

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.originalUrl}`,
  });
});

/* ---------------------------
   ERROR HANDLER
---------------------------- */

app.use(errorHandler);

export default app;