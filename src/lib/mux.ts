import { createSign } from "crypto";

/**
 * Mux signed playback. Configure MUX_SIGNING_KEY_ID and MUX_PRIVATE_KEY
 * (the RSA private key, either raw PEM or base64-encoded PEM).
 */
export function isMuxConfigured(): boolean {
  return Boolean(process.env.MUX_SIGNING_KEY_ID && process.env.MUX_PRIVATE_KEY);
}

function privateKeyPem(): string {
  const raw = process.env.MUX_PRIVATE_KEY || "";
  return raw.includes("BEGIN") ? raw : Buffer.from(raw, "base64").toString("utf8");
}

export function signMuxPlaybackUrl(playbackId: string, ttlSeconds = 900): string | null {
  if (!isMuxConfigured() || !playbackId) return null;
  const kid = process.env.MUX_SIGNING_KEY_ID as string;
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

  const header = encode({ alg: "RS256", typ: "JWT", kid });
  const payload = encode({ sub: playbackId, aud: "v", iat: now, exp: now + ttlSeconds, kid });

  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const signature = signer.sign(privateKeyPem(), "base64url");

  return `https://stream.mux.com/${playbackId}.m3u8?token=${header}.${payload}.${signature}`;
}
