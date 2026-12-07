import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { generateKeyPairSync, createVerify, createHmac } from "crypto";
import { parseCsv, toCsv, escapeCsvCell } from "@/lib/csv";
import { parseQuizCsv, parseQuizJson, QUIZ_CSV_TEMPLATE } from "@/lib/quiz-import";
import { signMuxPlaybackUrl, isMuxConfigured } from "@/lib/mux";
import { createLiveKitToken, isLiveKitConfigured } from "@/lib/livekit";
import { sanitizeDetails } from "@/lib/audit";
import { isS3Configured } from "@/lib/storage";

describe("CSV import & export", () => {
  it("parses quoted fields, escaped quotes, and embedded newlines", () => {
    const rows = parseCsv('name,notes\r\n"Doe, Jane","She said ""hi""\nline two"\r\n');
    expect(rows).toEqual([
      ["name", "notes"],
      ["Doe, Jane", 'She said "hi"\nline two'],
    ]);
  });

  it("neutralises spreadsheet formula injection on export", () => {
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
  });

  it("exports rows with labelled headers and ISO dates", () => {
    const csv = toCsv(
      [{ name: "Amina", when: new Date("2026-04-01T00:00:00Z") }],
      [
        { key: "name", label: "Learner" },
        { key: "when", label: "Date" },
      ]
    );
    expect(csv.split("\r\n")[0]).toBe("Learner,Date");
    expect(csv).toContain("2026-04-01T00:00:00.000Z");
  });
});

describe("Quiz authoring import", () => {
  it("imports CSV rows with letter answers and flags invalid rows", () => {
    const result = parseQuizCsv(
      QUIZ_CSV_TEMPLATE +
        '"Which is a supervised task?","Clustering","Classification","","",B,"Classification uses labels."\n' +
        '"Broken question","Only one option","","","",9,""\n'
    );
    expect(result.questions).toHaveLength(2);
    expect(result.questions[0].correctIndex).toBe(1);
    expect(result.questions[1].options).toEqual(["Clustering", "Classification"]);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("imports JSON in array or object form and rejects malformed input", () => {
    const ok = parseQuizJson(
      JSON.stringify({
        questions: [{ question: "2 + 2?", options: ["3", "4"], correctIndex: 1, explanation: "Arithmetic." }],
      })
    );
    expect(ok.errors).toEqual([]);
    expect(ok.questions[0].correctIndex).toBe(1);

    const bad = parseQuizJson("{not json");
    expect(bad.questions).toHaveLength(0);
    expect(bad.errors[0]).toMatch(/valid JSON/);
  });
});

describe("Streaming and live-room providers", () => {
  beforeAll(() => {
    delete process.env.MUX_SIGNING_KEY_ID;
    delete process.env.MUX_PRIVATE_KEY;
  });

  it("returns no signed URL when Mux is not configured", () => {
    expect(isMuxConfigured()).toBe(false);
    expect(signMuxPlaybackUrl("abc123")).toBeNull();
  });

  it("produces a Mux playback URL whose RS256 token verifies against the public key", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    process.env.MUX_SIGNING_KEY_ID = "test-kid";
    process.env.MUX_PRIVATE_KEY = privateKey;

    const url = signMuxPlaybackUrl("playback123", 900);
    expect(url).toMatch(/^https:\/\/stream\.mux\.com\/playback123\.m3u8\?token=/);

    const token = new URL(url as string).searchParams.get("token") as string;
    const [header, payload, signature] = token.split(".");
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${header}.${payload}`);
    expect(verifier.verify(publicKey, Buffer.from(signature, "base64url"))).toBe(true);

    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    expect(claims.sub).toBe("playback123");
    expect(claims.aud).toBe("v");
    expect(claims.exp).toBeGreaterThan(Date.now() / 1000);

    delete process.env.MUX_SIGNING_KEY_ID;
    delete process.env.MUX_PRIVATE_KEY;
  });

  it("issues an HS256 LiveKit token scoped to one room with publish rights only when requested", () => {
    process.env.LIVEKIT_URL = "wss://example.livekit.cloud";
    process.env.LIVEKIT_API_KEY = "APItest";
    process.env.LIVEKIT_API_SECRET = "secret-for-tests-only-1234567890";
    expect(isLiveKitConfigured()).toBe(true);

    const token = createLiveKitToken({
      identity: "user-7",
      name: "Learner",
      room: "AIEA-ML-301-LIVE1",
      canPublish: false,
    });
    const [header, payload, signature] = token.split(".");
    const expected = createHmac("sha256", process.env.LIVEKIT_API_SECRET as string)
      .update(`${header}.${payload}`)
      .digest("base64url");
    expect(signature).toBe(expected);

    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    expect(claims.iss).toBe("APItest");
    expect(claims.video.room).toBe("AIEA-ML-301-LIVE1");
    expect(claims.video.canPublish).toBe(false);
    expect(claims.video.roomJoin).toBe(true);

    delete process.env.LIVEKIT_URL;
    delete process.env.LIVEKIT_API_KEY;
    delete process.env.LIVEKIT_API_SECRET;
  });

  it("defaults object storage to database mode when S3 is not configured", () => {
    expect(isS3Configured()).toBe(false);
  });
});

describe("Audit trail hygiene", () => {
  it("strips credentials and one-time codes before logging a request body", () => {
    const details = sanitizeDetails({
      entity: "create_instructor",
      name: "Faculty Member",
      email: "faculty@aiea.academy",
      password: "SuperSecret123",
      code: "482910",
      passwordHash: "salt:hash",
      nested: { a: 1 },
    });
    expect(details.entity).toBe("create_instructor");
    expect(details).not.toHaveProperty("password");
    expect(details).not.toHaveProperty("code");
    expect(details).not.toHaveProperty("passwordHash");
    expect(details).not.toHaveProperty("nested");
  });
});

afterAll(() => {
  // Leave the environment as found.
});
