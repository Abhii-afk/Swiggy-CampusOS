import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Server-side ONLY OAuth 2.1 + PKCE token store.
 * Tokens are never returned to the browser; only an HMAC-signed HttpOnly session cookie is issued.
 */

export interface StoredTokenSet {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  scope?: string;
  expiresAtMs: number;
  clientId: string;
  updatedAtMs: number;
}

export interface StoredPkceState {
  state: string;
  codeVerifier: string;
  clientId: string;
  redirectUri: string;
  createdAtMs: number;
}

interface PersistedAuthDb {
  sessions: Record<string, StoredTokenSet>;
  pkce: Record<string, StoredPkceState>;
  dcrClient?: {
    clientId: string;
    redirectUri: string;
    createdAtMs: number;
  };
}

export const SESSION_COOKIE_NAME = "campusos_sid";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "swiggy-oauth-store.json");

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "campusos-dev-ephemeral-secret-change-in-production-env"
  );
}

declare global {
  // eslint-disable-next-line no-var
  var __campusOsAuthDb: PersistedAuthDb | undefined;
}

function loadDb(): PersistedAuthDb {
  if (global.__campusOsAuthDb) {
    return global.__campusOsAuthDb;
  }
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as PersistedAuthDb;
      global.__campusOsAuthDb = {
        sessions: parsed.sessions ?? {},
        pkce: parsed.pkce ?? {},
        dcrClient: parsed.dcrClient,
      };
      return global.__campusOsAuthDb;
    }
  } catch {
    // Ignore corrupt local file and start clean
  }
  global.__campusOsAuthDb = { sessions: {}, pkce: {} };
  return global.__campusOsAuthDb;
}

function persistDb(db: PersistedAuthDb): void {
  global.__campusOsAuthDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Safe fallback to in-memory only (e.g. read-only FS)
  }
}

export function signSessionId(sid: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(sid)
    .digest("base64url");
  return `${sid}.${sig}`;
}

export function verifySignedSessionCookie(
  rawCookie: string | undefined
): string | null {
  if (!rawCookie) return null;
  const idx = rawCookie.lastIndexOf(".");
  if (idx <= 0) return null;
  const sid = rawCookie.slice(0, idx);
  const sig = rawCookie.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(sid)
    .digest("base64url");

  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;
    return sid;
  } catch {
    return null;
  }
}

export function createSessionId(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function generatePkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
} {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function savePkceState(entry: StoredPkceState): void {
  const db = loadDb();
  // Clean stale PKCE states older than 10 minutes
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [k, v] of Object.entries(db.pkce)) {
    if (v.createdAtMs < cutoff) {
      delete db.pkce[k];
    }
  }
  db.pkce[entry.state] = entry;
  persistDb(db);
}

export function consumePkceState(state: string): StoredPkceState | null {
  const db = loadDb();
  const entry = db.pkce[state] ?? null;
  if (entry) {
    delete db.pkce[state];
    persistDb(db);
  }
  return entry;
}

export function saveSessionTokens(sid: string, tokens: StoredTokenSet): void {
  const db = loadDb();
  db.sessions[sid] = tokens;
  persistDb(db);
}

export function getSessionTokens(sid: string): StoredTokenSet | null {
  const db = loadDb();
  return db.sessions[sid] ?? null;
}

export function deleteSessionTokens(sid: string): void {
  const db = loadDb();
  if (db.sessions[sid]) {
    delete db.sessions[sid];
    persistDb(db);
  }
}

export function getCachedDcrClient(redirectUri: string): string | null {
  if (process.env.SWIGGY_OAUTH_CLIENT_ID?.trim()) {
    return process.env.SWIGGY_OAUTH_CLIENT_ID.trim();
  }
  const db = loadDb();
  if (db.dcrClient && db.dcrClient.redirectUri === redirectUri) {
    return db.dcrClient.clientId;
  }
  return null;
}

export function saveCachedDcrClient(clientId: string, redirectUri: string): void {
  const db = loadDb();
  db.dcrClient = { clientId, redirectUri, createdAtMs: Date.now() };
  persistDb(db);
}
