import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  compressFile,
  byteSizeKb,
} from "@/lib/compress";
import {
  DEFAULT_CERTIFICATE_FIELDS,
  normaliseTemplateFields,
  templateRgb,
  templateShowQr,
  founderSignatureSource,
  publicSiteUrl,
} from "@/lib/certificate-template";
import { toCsv, parseCsv } from "@/lib/csv";

describe("Automatic media compression", () => {
  it("caps oversized images and produces a smaller file with no visible quality loss", async () => {
    // A noisy 3200x2200 photograph compresses heavily once capped and re-encoded.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="3200" height="2200">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#111827"/><stop offset="1" stop-color="#2457C5"/>
      </linearGradient></defs>
      <rect width="3200" height="2200" fill="url(#g)"/>
      ${Array.from({ length: 400 }, (_, i) => `<circle cx="${(i * 37) % 3200}" cy="${(i * 53) % 2200}" r="${20 + (i % 40)}" fill="#F4F6F9" opacity="0.5"/>`).join("")}
    </svg>`;
    const original = await sharp(Buffer.from(svg)).png().toBuffer();
    expect(original.length).toBeGreaterThan(80_000);

    const result = await compressFile(original, "diagram.png", "image/png");

    expect(result.method).toBe("sharp");
    expect(result.finalBytes).toBeLessThan(result.originalBytes);
    // Longest edge must be capped, preserving the aspect ratio.
    const meta = await sharp(result.buffer).metadata();
    expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBeLessThanOrEqual(2000);
    expect(meta.format).toBe("png");
  });

  it("restructures PDFs with object streams and keeps them readable", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (let i = 0; i < 60; i++) {
      const page = doc.addPage([595, 842]);
      page.drawText(`AIEA compression sample line ${i}`, { x: 50, y: 700 - i * 10, size: 10, font });
    }
    const original = Buffer.from(await doc.save());

    const result = await compressFile(original, "report.pdf", "application/pdf");
    // Either genuinely smaller, or correctly reported as already optimal.
    expect(["pdf-lib", "none"]).toContain(result.method);
    if (result.method === "pdf-lib") {
      expect(result.finalBytes).toBeLessThan(result.originalBytes);
      const reloaded = await PDFDocument.load(result.buffer);
      expect(reloaded.getPageCount()).toBe(60);
    }
    expect(result.contentType).toBe("application/pdf");
  });

  it("passes text files through unchanged rather than corrupting them", async () => {
    const text = Buffer.from("# Study guide\n\nReview the evaluation checklist.\n");
    const result = await compressFile(text, "guide.md", "text/markdown; charset=utf-8");
    expect(result.method).toBe("none");
    expect(result.buffer.equals(text)).toBe(true);
    expect(result.finalBytes).toBe(text.length);
  });

  it("never rejects an upload when compression fails", async () => {
    const result = await compressFile(Buffer.from("not a real image"), "broken.png", "image/png");
    expect(result.method).toBe("none");
    expect(result.buffer.toString()).toBe("not a real image");
  });

  it("formats human-readable sizes", () => {
    expect(byteSizeKb(512)).toBe("1 KB");
    expect(byteSizeKb(5 * 1024 * 1024)).toBe("5.00 MB");
  });
});

describe("Public site URL for QR codes", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and strips trailing slashes", () => {
    const original = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://aiea.academy/";
    expect(publicSiteUrl("http://localhost:3000")).toBe("https://aiea.academy");
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(publicSiteUrl("http://localhost:3000")).toBe("http://localhost:3000");
    expect(publicSiteUrl()).toBe("https://aiea.academy");
    if (original !== undefined) process.env.NEXT_PUBLIC_SITE_URL = original;
  });
});

describe("Admin-editable certificate template", () => {
  it("defaults to the founder's name and title", () => {
    expect(DEFAULT_CERTIFICATE_FIELDS.founderName).toBe("Sam-Olakunle Mobolaji");
    expect(DEFAULT_CERTIFICATE_FIELDS.founderTitle).toBe("Founder & Provost");
    expect(DEFAULT_CERTIFICATE_FIELDS.certificateTitle).toBe("CERTIFICATE OF COMPLETION");
  });

  it("applies administrator overrides while ignoring empty and unknown fields", () => {
    const merged = normaliseTemplateFields({
      founderName: "Adeola Test Founder",
      tagline: "   ", // blank: keep default
      unknownField: "ignored",
      bodyStatement: "custom body statement",
    });
    expect(merged.founderName).toBe("Adeola Test Founder");
    expect(merged.tagline).toBe(DEFAULT_CERTIFICATE_FIELDS.tagline);
    expect(merged.bodyStatement).toBe("custom body statement");
    expect((merged as unknown as Record<string, unknown>).unknownField).toBeUndefined();
  });

  it("parses hex colours and falls back safely", () => {
    const blue = templateRgb("#2457C5");
    expect(blue.r).toBeCloseTo(0.141, 2);
    expect(blue.g).toBeCloseTo(0.341, 2);
    expect(blue.b).toBeCloseTo(0.773, 2);
    expect(templateRgb("2457c5")).toEqual(blue);
    expect(templateRgb("zzz")).toEqual(templateRgb("#111827"));
    expect(templateRgb("abc")).toEqual(templateRgb("#aabbcc"));
    // Every result stays inside the 0-1 range pdf-lib requires.
    for (const hex of ["#000000", "#ffffff", "zzz", "", "12"]) {
      const c = templateRgb(hex);
      for (const channel of [c.r, c.g, c.b]) {
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(1);
      }
    }
  });

  it("honours the QR visibility switch and signature source precedence", () => {
    expect(templateShowQr(DEFAULT_CERTIFICATE_FIELDS)).toBe(true);
    for (const value of ["false", "no", "off", "0", "Hide"]) {
      expect(templateShowQr({ ...DEFAULT_CERTIFICATE_FIELDS, showQr: value })).toBe(false);
    }

    expect(founderSignatureSource(DEFAULT_CERTIFICATE_FIELDS).kind).toBe("file");
    const custom = founderSignatureSource({
      ...DEFAULT_CERTIFICATE_FIELDS,
      signatureImageBase64: "data:image/png;base64,AAAA",
    });
    expect(custom.kind).toBe("base64");
    expect(custom.data).toBe("AAAA");
  });
});

describe("Tutor qualification import round-trip", () => {
  it("round-trips multi-line qualifications through CSV", () => {
    const quals = [
      "PhD, Machine Learning — KNUST",
      'AWS Certified "Machine Learning" – Specialty',
      "14 years in production NLP",
    ];
    const csv = toCsv(
      quals.map((q) => ({ q })),
      [{ key: "q", label: "qualification" }]
    );
    const parsed = parseCsv(csv).slice(1).map((r) => r[0]);
    expect(parsed).toEqual(quals);
  });
});
