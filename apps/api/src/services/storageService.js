import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultUploadDirectory = path.resolve(
  currentDirectory,
  "../../uploads/medical-records"
);

const REQUIRED_OBJECT_STORAGE_VARS = [
  "STORAGE_BUCKET",
  "STORAGE_REGION",
  "STORAGE_ENDPOINT",
  "STORAGE_ACCESS_KEY_ID",
  "STORAGE_SECRET_ACCESS_KEY",
];

function getStorageProvider() {
  return (process.env.STORAGE_PROVIDER || "local").trim().toLowerCase();
}

function getLocalUploadDirectory() {
  return process.env.UPLOAD_DIR?.trim()
    ? path.resolve(process.env.UPLOAD_DIR.trim())
    : defaultUploadDirectory;
}

function resolveSafeLocalPath(storedName) {
  if (!storedName || typeof storedName !== "string") {
    throw new Error("Invalid stored filename.");
  }

  const uploadDirectory = getLocalUploadDirectory();
  const safeFilename = path.basename(storedName);

  if (!safeFilename || safeFilename !== storedName) {
    throw new Error("Invalid stored filename path.");
  }

  const filePath = path.resolve(uploadDirectory, safeFilename);
  if (!filePath.startsWith(uploadDirectory + path.sep)) {
    throw new Error("Resolved file path escapes upload directory.");
  }

  return { uploadDirectory, filePath };
}

function assertObjectStorageConfigured() {
  const missing = REQUIRED_OBJECT_STORAGE_VARS.filter(
    (name) => !process.env[name]?.trim()
  );

  if (missing.length > 0) {
    throw new Error(
      `Object storage provider "${getStorageProvider()}" is missing required configuration: ${missing.join(", ")}.`
    );
  }

  throw new Error(
    `Object storage provider "${getStorageProvider()}" requires installing and wiring an S3-compatible client adapter before use.`
  );
}

export function validateStorageConfiguration() {
  const provider = getStorageProvider();

  if (provider === "local") {
    return {
      provider,
      uploadDirectory: getLocalUploadDirectory(),
    };
  }

  if (provider === "s3" || provider === "r2") {
    assertObjectStorageConfigured();
  }

  throw new Error(`Unsupported STORAGE_PROVIDER: ${provider}`);
}

export async function saveRecordFile({ storedName, buffer }) {
  const provider = getStorageProvider();

  if (provider !== "local") {
    assertObjectStorageConfigured();
  }

  const { uploadDirectory, filePath } = resolveSafeLocalPath(storedName);
  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(filePath, buffer, { flag: "wx" });

  return { provider, filePath };
}

export async function readRecordFile(storedName) {
  const provider = getStorageProvider();

  if (provider !== "local") {
    assertObjectStorageConfigured();
  }

  const { filePath } = resolveSafeLocalPath(storedName);
  const stats = await fs.stat(filePath);

  if (!stats.isFile()) {
    const error = new Error("Stored document is not a regular file.");
    error.code = "ENOENT";
    throw error;
  }

  const buffer = await fs.readFile(filePath);
  return { buffer, size: stats.size };
}

export async function deleteRecordFile(storedName) {
  const provider = getStorageProvider();

  if (provider !== "local") {
    assertObjectStorageConfigured();
  }

  const { filePath } = resolveSafeLocalPath(storedName);
  await fs.unlink(filePath);
}
