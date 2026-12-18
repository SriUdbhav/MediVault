import { IANAZone } from "luxon";

const PLACEHOLDER_SECRETS = new Set([
  "replace-with-a-random-secret",
  "secret",
  "changeme",
  "your-secret-key",
  "jwt-secret",
]);

function normalizeOrigin(origin) {
  return origin.trim().replace(/\/+$/, "");
}

export function getAllowedOrigins() {
  const isProduction = process.env.NODE_ENV === "production";

  const configuredWebOrigins = (process.env.WEB_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  const capacitorOrigins = [
    "http://localhost",
    "https://localhost",
    "capacitor://localhost",
    "ionic://localhost",
  ];

  const devOrigins = isProduction
    ? []
    : ["http://localhost:5173", "http://127.0.0.1:5173"];

  return new Set([
    ...devOrigins,
    ...capacitorOrigins,
    ...configuredWebOrigins,
  ]);
}

export function validateEnvironment() {
  const isProduction = process.env.NODE_ENV === "production";
  const errors = [];
  const warnings = [];

  const portValue = process.env.PORT || "7000";
  const parsedPort = Number(portValue);
  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    errors.push("PORT must be a valid TCP port number between 1 and 65535.");
  }

  const mongoUri = process.env.MONGODB_URI?.trim();
  if (!mongoUri) {
    errors.push("MONGODB_URI is required.");
  } else if (
    !mongoUri.startsWith("mongodb://") &&
    !mongoUri.startsWith("mongodb+srv://")
  ) {
    errors.push("MONGODB_URI must begin with mongodb:// or mongodb+srv://.");
  }

  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    errors.push("JWT_SECRET is required.");
  } else if (isProduction) {
    if (PLACEHOLDER_SECRETS.has(jwtSecret.toLowerCase())) {
      errors.push("JWT_SECRET must not use a placeholder value in production.");
    } else if (jwtSecret.length < 32) {
      errors.push(
        "JWT_SECRET must be at least 32 characters long in production."
      );
    }
  }

  const webOrigins = (process.env.WEB_URL || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  for (const origin of webOrigins) {
    try {
      const parsed = new URL(origin);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        errors.push(`WEB_URL origin must use http or https: ${origin}`);
      } else if (isProduction && parsed.protocol !== "https:") {
        warnings.push(`WEB_URL origin is not HTTPS in production: ${origin}`);
      }
    } catch {
      errors.push(`WEB_URL contains an invalid URL: ${origin}`);
    }
  }

  if (isProduction && webOrigins.length === 0) {
    warnings.push(
      "WEB_URL is not set. Set WEB_URL to your deployed Netlify origin once available."
    );
  }

  const appTimezone = process.env.APP_TIMEZONE?.trim() || "Asia/Kolkata";
  if (!IANAZone.isValidZone(appTimezone)) {
    errors.push(`APP_TIMEZONE is not a valid IANA timezone: ${appTimezone}`);
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    warnings.push(
      "GEMINI_API_KEY is not set. AI chat and automatic document analysis will be unavailable."
    );
  }

  const storageProvider = (
    process.env.STORAGE_PROVIDER || "local"
  )
    .trim()
    .toLowerCase();

  if (storageProvider === "local" && isProduction && !process.env.UPLOAD_DIR) {
    warnings.push(
      "STORAGE_PROVIDER is local without UPLOAD_DIR. Render's ordinary filesystem is ephemeral; configure private persistent object storage or a mounted disk before relying on uploaded medical records in production."
    );
  }

  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n- ${errors.join("\n- ")}`
    );
  }

  for (const warning of warnings) {
    console.warn(`[MediVault Config Warning] ${warning}`);
  }

  return {
    port: parsedPort,
    nodeEnv: process.env.NODE_ENV || "development",
    isProduction,
    appTimezone,
    storageProvider,
  };
}
