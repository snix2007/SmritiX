import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export type UserRole = "student" | "teacher";

export interface ExamTrackDef {
  code: string;
  labelEn: string;
  labelBn: string;
  isShared: boolean;
}

export const EXAM_TRACKS: ExamTrackDef[] = [
  { code: "BASE", labelEn: "Shared Foundation", labelBn: "যৌথ ভিত্তি", isShared: true },
  { code: "MADHYAMIK", labelEn: "Madhyamik", labelBn: "মাধ্যমিক", isShared: false },
  { code: "HS", labelEn: "HS (12th)", labelBn: "উচ্চমাধ্যমিক (দ্বাদশ)", isShared: false },
  { code: "JEE", labelEn: "JEE", labelBn: "JEE", isShared: false },
  { code: "NEET", labelEn: "NEET", labelBn: "NEET", isShared: false },
  { code: "WBJEE", labelEn: "WBJEE", labelBn: "WBJEE", isShared: false },
  { code: "PLACEMENT", labelEn: "Placement", labelBn: "প্লেসমেন্ট", isShared: false },
];

export interface DemoAccount {
  id: string;
  studentCode?: string;
  name: string;
  email: string;
  role: UserRole;
  batchCode: string;
  batchName: string;
  examTrack: string;
  authorizedTracks: string[];
}

export const DEFAULT_BATCH_CODE = "madhyamik_2027_a";
export const DEFAULT_BATCH_NAME = "Madhyamik 2027 · Batch A";
export const DEMO_BATCH_SIZE = 60;

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "student_aarav",
    studentCode: "STU-01",
    name: "Aarav Sen (Demo)",
    email: "aarav@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Madhyamik",
    authorizedTracks: ["MADHYAMIK"],
  },
  {
    id: "student_diya",
    studentCode: "STU-02",
    name: "Diya Roy (Demo)",
    email: "diya@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Madhyamik",
    authorizedTracks: ["MADHYAMIK"],
  },
  {
    id: "student_kabya",
    studentCode: "STU-03",
    name: "Kabya Mondal (Demo)",
    email: "kabya@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "HS · WBJEE",
    authorizedTracks: ["HS", "WBJEE"],
  },
  {
    id: "student_riya",
    studentCode: "STU-04",
    name: "Riya Das (Demo)",
    email: "riya@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Madhyamik",
    authorizedTracks: ["MADHYAMIK"],
  },
  {
    id: "student_sourav",
    studentCode: "STU-05",
    name: "Sourav Pal (Demo)",
    email: "sourav@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "JEE",
    authorizedTracks: ["JEE"],
  },
  {
    id: "student_anisha",
    studentCode: "STU-06",
    name: "Anisha Saha (Demo)",
    email: "anisha@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "NEET",
    authorizedTracks: ["NEET"],
  },
  {
    id: "student_ritam",
    studentCode: "STU-07",
    name: "Ritam Ghosh (Demo)",
    email: "ritam@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Madhyamik",
    authorizedTracks: ["MADHYAMIK"],
  },
  {
    id: "student_tania",
    studentCode: "STU-08",
    name: "Tania Biswas (Demo)",
    email: "tania@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Madhyamik",
    authorizedTracks: ["MADHYAMIK"],
  },
  {
    id: "student_neel",
    studentCode: "STU-09",
    name: "Neel Chatterjee (Demo)",
    email: "neel@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "WBJEE",
    authorizedTracks: ["WBJEE"],
  },
  {
    id: "student_megha",
    studentCode: "STU-10",
    name: "Megha Dutta (Demo)",
    email: "megha@demo.smriti",
    role: "student",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Placement",
    authorizedTracks: ["PLACEMENT"],
  },
  {
    id: "teacher_ananya",
    name: "Ananya Chatterjee (Demo Teacher)",
    email: "teacher@demo.smriti",
    role: "teacher",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: DEFAULT_BATCH_NAME,
    examTrack: "Batch Lead",
    authorizedTracks: ["MADHYAMIK"],
  },
  {
    id: "teacher_hs",
    name: "Debashish Bose (Demo Teacher)",
    email: "hs.teacher@demo.smriti",
    role: "teacher",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: "HS (Class 12)",
    examTrack: "HS (12th)",
    authorizedTracks: ["HS"],
  },
  {
    id: "teacher_jee",
    name: "Arjun Mukherjee (Demo Teacher)",
    email: "jee.teacher@demo.smriti",
    role: "teacher",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: "JEE Track",
    examTrack: "JEE",
    authorizedTracks: ["JEE"],
  },
  {
    id: "teacher_neet",
    name: "Dr. Nandini Roy (Demo Teacher)",
    email: "neet.teacher@demo.smriti",
    role: "teacher",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: "NEET Track",
    examTrack: "NEET",
    authorizedTracks: ["NEET"],
  },
  {
    id: "teacher_wbjee",
    name: "Sayan Banerjee (Demo Teacher)",
    email: "wbjee.teacher@demo.smriti",
    role: "teacher",
    batchCode: DEFAULT_BATCH_CODE,
    batchName: "WBJEE Track",
    examTrack: "WBJEE",
    authorizedTracks: ["WBJEE"],
  },
];

export const SESSION_COOKIE_NAME = "smriti_session";
const DEV_SESSION_SECRET = "smritix-dev-session-secret-2026-fixed";

export function isDemoModeEnabled(): boolean {
  const raw = process.env.DEMO_MODE?.trim().toLowerCase();
  if (raw === "true") return true;
  if (raw === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export function isBearerAllowed(): boolean {
  const raw = process.env.ALLOW_BEARER?.trim().toLowerCase();
  if (raw === "true") return true;
  if (raw === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export function resolveSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (process.env.NODE_ENV === "production") {
    if (!envSecret || envSecret.length < 16) {
      throw new Error(
        "SESSION_SECRET must be set (at least 16 characters) when NODE_ENV=production.",
      );
    }
    return envSecret;
  }
  return envSecret && envSecret.length >= 16 ? envSecret : DEV_SESSION_SECRET;
}

export function getAccountById(id: string): DemoAccount | null {
  return DEMO_ACCOUNTS.find((a) => a.id === id) || null;
}

export function getStudentNameByCode(studentCode: string): string {
  const match = DEMO_ACCOUNTS.find((a) => a.studentCode === studentCode);
  return match ? match.name : studentCode;
}

export const CURATED_DEMO_TEACHER_IDS = ["teacher_ananya", "teacher_jee"] as const;
export const CURATED_DEMO_STUDENT_IDS = [
  "student_aarav",
  "student_kabya",
  "student_sourav",
  "student_anisha",
] as const;

export const CURATED_DEMO_ACCOUNT_IDS: ReadonlySet<string> = new Set([
  ...CURATED_DEMO_TEACHER_IDS,
  ...CURATED_DEMO_STUDENT_IDS,
]);

type AccountResolver = (id: string) => Promise<DemoAccount | null>;
let externalAccountResolver: AccountResolver | null = null;

export function setAccountResolver(resolver: AccountResolver): void {
  externalAccountResolver = resolver;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export const SECURITY_QUESTION_IDS: ReadonlySet<string> = new Set([
  "first_school",
  "favorite_teacher",
  "childhood_city",
  "favorite_subject",
]);

export function createPasswordResetToken(accountId: string, email: string): string {
  const secret = resolveSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: accountId,
      email: email.trim().toLowerCase(),
      purpose: "password_reset",
      exp: Date.now() + 10 * 60 * 1000,
    }),
    "utf8",
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifyPasswordResetToken(
  token: string,
): { accountId: string; email: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [payload, sig] = parts;
  if (!payload || !sig) {
    return null;
  }

  const secret = resolveSessionSecret();
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { sub?: string; email?: string; purpose?: string; exp?: number };

    if (
      decoded.purpose !== "password_reset" ||
      !decoded.sub ||
      !decoded.email ||
      !decoded.exp ||
      decoded.exp < Date.now()
    ) {
      return null;
    }

    return {
      accountId: decoded.sub,
      email: decoded.email.trim().toLowerCase(),
    };
  } catch {
    return null;
  }
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || typeof storedHash !== "string") {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSessionCookieToken(
  account: DemoAccount,
  expiresInMs = 14 * 24 * 60 * 60 * 1000,
): string {
  const secret = resolveSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: account.id,
      role: account.role,
      exp: Date.now() + expiresInMs,
    }),
    "utf8",
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifySessionTokenSubject(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [payload, sig] = parts;
  if (!payload || !sig) {
    return null;
  }

  const secret = resolveSessionSecret();
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { sub?: string; exp?: number; purpose?: string };

    if (decoded.purpose || !decoded.sub || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }

    return decoded.sub;
  } catch {
    return null;
  }
}

export function verifySessionToken(token: string): DemoAccount | null {
  const sub = verifySessionTokenSubject(token);
  if (!sub) {
    return null;
  }
  return getAccountById(sub);
}

export function parseCookieHeader(
  cookieHeader: string | undefined,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) {
    return result;
  }
  for (const pair of cookieHeader.split(";")) {
    const idx = pair.indexOf("=");
    if (idx <= 0) {
      continue;
    }
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

export function extractSessionUser(req: Request): DemoAccount | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const user = verifySessionToken(cookieToken);
    if (user) {
      return user;
    }
  }

  if (isBearerAllowed()) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      return verifySessionToken(authHeader.slice("Bearer ".length).trim());
    }
  }

  return null;
}

export interface AuthedRequest extends Request {
  user?: DemoAccount;
}

export function verifyOriginHost(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    next();
    return;
  }

  const forwardedHost = req.headers["x-forwarded-host"] as string | undefined;
  const directHost = req.headers.host;
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  // Allow direct API calls without Origin/Referer (e.g. curl/CLI verification)
  if (!origin && !referer) {
    next();
    return;
  }

  const allowedHosts = [forwardedHost, directHost]
    .filter((h): h is string => Boolean(h))
    .flatMap((h) => h.split(","))
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  const checkHost = (urlStr: string): boolean => {
    try {
      const parsed = new URL(urlStr);
      if (allowedHosts.length === 0) {
        return true;
      }
      return allowedHosts.includes(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  };

  if (origin && !checkHost(origin)) {
    res.status(403).json({ error: "Cross-origin mutation rejected." });
    return;
  }
  if (!origin && referer && !checkHost(referer)) {
    res.status(403).json({ error: "Cross-origin referer rejected." });
    return;
  }

  next();
}

function extractRawSessionToken(req: Request): string | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return cookieToken;
  }

  if (isBearerAllowed()) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      return authHeader.slice("Bearer ".length).trim();
    }
  }

  return null;
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractRawSessionToken(req);
  const sub = token ? verifySessionTokenSubject(token) : null;
  if (!sub) {
    res.status(401).json({ error: "Please sign in first." });
    return;
  }

  let user: DemoAccount | null = getAccountById(sub);
  if (!user && externalAccountResolver) {
    try {
      user = await externalAccountResolver(sub);
    } catch {
      user = null;
    }
  }
  if (!user) {
    res.status(401).json({ error: "Your session is no longer valid. Please sign in again." });
    return;
  }

  req.user = user;
  next();
}

export function requireTeacher(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user || req.user.role !== "teacher") {
    res.status(403).json({ error: "Teacher access is required for this view." });
    return;
  }
  next();
}
