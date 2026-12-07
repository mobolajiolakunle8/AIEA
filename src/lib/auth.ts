import { cookies } from "next/headers";
import { createHmac, createHash, randomInt, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "aiea_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 24) return envSecret;
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[AIEA Security Warning] SESSION_SECRET env var is missing or under 24 chars. Configure a strong SESSION_SECRET for production."
    );
  }
  return createHmac("sha256", "aiea-institutional-key-2026")
    .update(process.env.DATABASE_URL || "aiea-local")
    .digest("hex");
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return timingSafeEqual(keyBuf, derivedBuf);
}

export function generateSixDigitOtp(): string {
  return String(randomInt(100000, 999999));
}

export function hashOtp(email: string, otp: string): string {
  return createHash("sha256")
    .update(`${email.toLowerCase().trim()}:${otp}:${getSecret()}`)
    .digest("hex");
}

interface TokenPayload {
  uid: number;
  role: string;
  exp: number;
  sv?: number;
}

export function signSessionToken(userId: number, role: string, sessionVersion = 0): string {
  const payload: TokenPayload = {
    uid: userId,
    role,
    sv: sessionVersion,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  try {
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;
    const expectedSig = createHmac("sha256", getSecret()).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    if (!decoded.uid || !decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function signEmailVerificationToken(email: string, purpose: string): string {
  const payload = {
    email: email.toLowerCase().trim(),
    purpose,
    exp: Math.floor(Date.now() / 1000) + 1800, // 30 minutes
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSecret())
    .update(`email-verify:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyEmailVerificationToken(
  token: string,
  expectedEmail: string,
  expectedPurpose: string
): boolean {
  try {
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return false;
    const expectedSig = createHmac("sha256", getSecret())
      .update(`email-verify:${encoded}`)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return false;
    if (!timingSafeEqual(sigBuf, expectedBuf)) return false;

    const decoded = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      email: string;
      purpose: string;
      exp: number;
    };
    if (decoded.exp < Math.floor(Date.now() / 1000)) return false;
    if (decoded.email !== expectedEmail.toLowerCase().trim()) return false;
    if (decoded.purpose !== expectedPurpose) return false;
    return true;
  } catch {
    return false;
  }
}

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: "student" | "instructor" | "admin";
  country: string | null;
  title: string | null;
  bio: string | null;
  preferredLang: string;
  preferredCurrency: string;
  emailVerified: boolean;
  isActive: boolean;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const payload = verifySessionToken(token);
    if (!payload) return null;

    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        country: users.country,
        title: users.title,
        bio: users.bio,
        preferredLang: users.preferredLang,
        preferredCurrency: users.preferredCurrency,
        emailVerified: users.emailVerified,
        isActive: users.isActive,
        sessionVersion: users.sessionVersion,
      })
      .from(users)
      .where(eq(users.id, payload.uid))
      .limit(1);

    if (!user || !user.isActive) return null;
    // Sessions issued before a password change are rejected.
    if ((payload.sv ?? 0) !== user.sessionVersion) return null;

    const { sessionVersion, ...profile } = user;
    void sessionVersion;
    return {
      ...profile,
      role: user.role as "student" | "instructor" | "admin",
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: number, role: string) {
  const [row] = await db
    .select({ sv: users.sessionVersion })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const token = signSessionToken(userId, role, row?.sv ?? 0);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
