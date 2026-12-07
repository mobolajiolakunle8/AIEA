import { createHmac } from "crypto";

/**
 * LiveKit live classrooms. Configure LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET.
 */
export function isLiveKitConfigured(): boolean {
  return Boolean(
    process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET
  );
}

export function createLiveKitToken(options: {
  identity: string;
  name: string;
  room: string;
  canPublish: boolean;
  ttlSeconds?: number;
}): string {
  const apiKey = process.env.LIVEKIT_API_KEY as string;
  const apiSecret = process.env.LIVEKIT_API_SECRET as string;
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({
    iss: apiKey,
    sub: options.identity,
    name: options.name,
    nbf: now,
    exp: now + (options.ttlSeconds ?? 3600),
    video: {
      room: options.room,
      roomJoin: true,
      canPublish: options.canPublish,
      canSubscribe: true,
      canPublishData: true,
    },
  });
  const signature = createHmac("sha256", apiSecret)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${signature}`;
}
