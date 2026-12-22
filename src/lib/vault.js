import fs from "fs";
import path from "path";

export const VAULT_PATH = path.resolve(
  process.env.OBSIDIAN_VAULT_PATH || "C:/Users/hp/Documents/Nahom-Vault"
);

/**
 * Resolve a vault-relative path safely, preventing directory traversal.
 * Throws an error with status 403 if the resolved path escapes VAULT_PATH.
 */
export function resolveVaultPath(relativePath = "") {
  const normalized = String(relativePath).replace(/\\/g, "/");
  const fullPath = path.resolve(VAULT_PATH, normalized);
  const vaultPrefix = VAULT_PATH.endsWith(path.sep)
    ? VAULT_PATH
    : VAULT_PATH + path.sep;

  if (fullPath !== VAULT_PATH && !fullPath.startsWith(vaultPrefix)) {
    const err = new Error("Forbidden: path escapes vault directory");
    err.status = 403;
    throw err;
  }
  return fullPath;
}

/**
 * Read a UTF-8 file from the vault, returning fallback if missing or unreadable.
 */
export function readVaultFile(relativePath, fallback = "") {
  try {
    const fullPath = resolveVaultPath(relativePath);
    return fs.readFileSync(fullPath, "utf-8");
  } catch {
    return fallback;
  }
}

/**
 * Read and parse a JSON file from the vault, returning fallback on error.
 */
export function readVaultJson(relativePath, fallback = null) {
  try {
    const fullPath = resolveVaultPath(relativePath);
    if (!fs.existsSync(fullPath)) return fallback;
    return JSON.parse(fs.readFileSync(fullPath, "utf-8"));
  } catch {
    return fallback;
  }
}

/**
 * Atomically write JSON to a vault-relative path using a temp file + rename.
 */
export function writeVaultJsonAtomic(relativePath, data) {
  const fullPath = resolveVaultPath(relativePath);
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${fullPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpPath, fullPath);
}
