import "dotenv/config";
import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

import { getAllowedOrigins, validateEnvironment } from "./config/env.js";
import connectDB, { disconnectDB, getDatabaseStatus } from "./config/database.js";
import { validateStorageConfiguration } from "./services/storageService.js";

import authRoutes from "./routes/authRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import recordRoutes from "./routes/recordRoutes.js";
import medicineRoutes from "./routes/medicineRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";

import {
  startReminderScheduler,
  stopReminderScheduler,
} from "./services/reminderScheduler.js";

const app = express();
const allowedOrigins = getAllowedOrigins();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      console.warn("CORS blocked origin:", origin);
      const corsError = new Error("Origin not allowed by CORS");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept"],
    optionsSuccessStatus: 204,
  })
);

app.use((req, res, next) => {
  if (process.env.NODE_ENV !== "production") {
    console.log(
      `[API REQUEST] ${req.method} ${req.path} | Origin: ${req.headers.origin || "none"}`
    );
  }
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const healthCheckHandler = (req, res) => {
  const dbStatus = getDatabaseStatus();
  const isHealthy = dbStatus.connected;

  return res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? "ok" : "degraded",
    service: "medivault-api",
    database: dbStatus.state,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to MediVault API",
    version: "1.0.0",
  });
});

app.get("/health", healthCheckHandler);
app.get("/api/health", healthCheckHandler);

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  })
);

app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/records", recordRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/profile", profileRoutes);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

app.use((error, req, res, next) => {
  const statusCode =
    Number(error?.statusCode || error?.status) ||
    (error?.type === "entity.parse.failed" ? 400 : 500);

  if (statusCode >= 500) {
    console.error("API middleware error:", error?.message || "Unknown error");
  }

  if (res.headersSent) {
    return next(error);
  }

  if (statusCode === 400) {
    return res.status(400).json({
      success: false,
      message: "Invalid request payload",
    });
  }

  if (statusCode === 403) {
    return res.status(403).json({
      success: false,
      message: "Cross-origin request blocked",
    });
  }

  if (statusCode === 413) {
    return res.status(413).json({
      success: false,
      message: "Request payload too large",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Server request failed",
  });
});

let httpServer = null;
let isStarting = false;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Received ${signal}. Shutting down MediVault API gracefully...`);

  stopReminderScheduler();

  const forceExitTimer = setTimeout(() => {
    console.error("Forced exit after shutdown timeout.");
    process.exit(1);
  }, 10000);
  forceExitTimer.unref?.();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await disconnectDB();
    clearTimeout(forceExitTimer);
    console.log("MediVault API shutdown complete.");
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExitTimer);
    console.error("Error during shutdown:", error?.message || "Unknown error");
    process.exit(1);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error("Unhandled promise rejection:", message);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error?.message || "Unknown error");
  shutdown("uncaughtException");
});

const startServer = async () => {
  if (isStarting || httpServer) return;
  isStarting = true;

  try {
    const config = validateEnvironment();
    validateStorageConfiguration();

    await connectDB();

    startReminderScheduler();

    httpServer = app.listen(config.port, "0.0.0.0", () => {
      console.log(`MediVault API running on port ${config.port}`);
      console.log("Environment:", config.nodeEnv);
      console.log("CORS allowed origins:", [...allowedOrigins]);
      console.log("DNS preference: IPv4 first");
    });

    httpServer.on("error", (error) => {
      console.error("HTTP server error:", error?.message || "Unknown error");
      process.exit(1);
    });
  } catch (error) {
    console.error("Server startup failed:", error?.message || "Unknown error");
    await disconnectDB().catch(() => {});
    process.exit(1);
  } finally {
    isStarting = false;
  }
};

startServer();
