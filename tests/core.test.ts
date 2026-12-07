import { describe, it, expect, beforeEach } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  generateSixDigitOtp,
  hashOtp,
  signEmailVerificationToken,
  verifyEmailVerificationToken,
} from "@/lib/auth";
import { signMediaToken, verifyMediaToken } from "@/lib/media-token";
import {
  checkRateLimit,
  isBotHoneypotTriggered,
  resetRateLimitStoreForTests,
} from "@/lib/rate-limit";
import {
  computeLocalSemanticVector,
  cosineSimilarity,
  tokenizeText,
} from "@/lib/rag";
import { formatProgrammePrice, localizeProgramme } from "@/lib/i18n";

describe("AIEA Security & Authentication Primitives", () => {
  it("hashes and verifies passwords with timing-safe scrypt", () => {
    const hash = hashPassword("AieaStrongPass2026!");
    expect(hash).toContain(":");
    expect(verifyPassword("AieaStrongPass2026!", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies session tokens and rejects tampering", () => {
    const token = signSessionToken(42, "student");
    const payload = verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.uid).toBe(42);
    expect(payload?.role).toBe("student");

    const tampered = token.slice(0, -4) + "AAAA";
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("binds 6-digit OTP hashes and verification tokens to email and purpose", () => {
    const otp = generateSixDigitOtp();
    expect(otp).toMatch(/^\d{6}$/);
    const h1 = hashOtp("learner@example.org", otp);
    const h2 = hashOtp("LEARNER@example.org", otp);
    expect(h1).toBe(h2);
    expect(hashOtp("other@example.org", otp)).not.toBe(h1);

    const vToken = signEmailVerificationToken("learner@example.org", "admissions");
    expect(
      verifyEmailVerificationToken(vToken, "learner@example.org", "admissions")
    ).toBe(true);
    expect(
      verifyEmailVerificationToken(vToken, "attacker@example.org", "admissions")
    ).toBe(false);
    expect(
      verifyEmailVerificationToken(vToken, "learner@example.org", "register")
    ).toBe(false);
  });

  it("issues and validates short-lived signed media tokens", () => {
    const token = signMediaToken(5, 12, 3, "video", 900);
    const parsed = verifyMediaToken(token);
    expect(parsed).not.toBeNull();
    expect(parsed?.uid).toBe(5);
    expect(parsed?.lid).toBe(12);
    expect(parsed?.kind).toBe("video");
    expect(verifyMediaToken(token + "x")).toBeNull();
  });

  it("enforces sliding-window rate limits and bot honeypot traps", () => {
    resetRateLimitStoreForTests();
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("test-bucket", "1.2.3.4", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("test-bucket", "1.2.3.4", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    expect(isBotHoneypotTriggered({ websiteUrl: "http://spam.bot" })).toBe(true);
    expect(isBotHoneypotTriggered({ websiteUrl: "" })).toBe(false);
  });
});

describe("AIEA RAG Vector Retrieval & Localization", () => {
  beforeEach(() => {
    resetRateLimitStoreForTests();
  });

  it("computes higher cosine similarity for semantically related queries", () => {
    const docMl = computeLocalSemanticVector(
      "Applied Machine Learning LLM Engineering Diploma Python RAG evaluation"
    );
    const docGov = computeLocalSemanticVector(
      "AI Governance Risk Regulatory Compliance ISO 42001 audit policy"
    );
    const query = computeLocalSemanticVector("How do you evaluate RAG LLM models?");

    expect(cosineSimilarity(query, docMl)).toBeGreaterThan(
      cosineSimilarity(query, docGov)
    );
    expect(tokenizeText("How does AIEA-301 work?")).toContain("aiea-301");
  });

  it("formats international currencies and localizes programmes across EN/FR/PT/SW", () => {
    expect(formatProgrammePrice(0, true, "NGN")).toBe("Free Open Access");
    expect(formatProgrammePrice(1000, false, "USD")).toBe("$1,000");
    expect(formatProgrammePrice(1000, false, "GBP")).toBe("£790");
    expect(formatProgrammePrice(1000, false, "NGN")).toBe("₦1,550,000");

    const base = {
      code: "AIEA-101",
      title: "Foundations of Artificial Intelligence & Modern Workflows",
      subtitle: "Intro course",
    };
    expect(localizeProgramme(base, "fr").title).toContain("Fondements");
    expect(localizeProgramme(base, "pt").title).toContain("Fundamentos");
    expect(localizeProgramme(base, "sw").title).toContain("Misingi");
  });
});
