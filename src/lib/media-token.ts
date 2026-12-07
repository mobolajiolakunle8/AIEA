import { createHmac, timingSafeEqual } from "crypto";

function getMediaSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    createHmac("sha256", "aiea-media-signing-key-2026")
      .update(process.env.DATABASE_URL || "aiea-local")
      .digest("hex")
  );
}

export interface MediaTokenPayload {
  uid: number;
  lid: number;
  pid: number;
  kind: "video" | "material";
  exp: number;
}

export function signMediaToken(
  userId: number,
  lessonId: number,
  programmeId: number,
  kind: "video" | "material",
  ttlSeconds = 900
): string {
  const payload: MediaTokenPayload = {
    uid: userId,
    lid: lessonId,
    pid: programmeId,
    kind,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getMediaSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyMediaToken(token: string): MediaTokenPayload | null {
  try {
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;
    const expectedSig = createHmac("sha256", getMediaSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as MediaTokenPayload;
    if (!decoded.uid || !decoded.lid || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
