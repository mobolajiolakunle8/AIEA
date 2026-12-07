import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/db";
import { certificates, programmes, tutors } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import {
  getCertificateTemplate,
  templateRgb,
  templateShowQr,
  founderSignatureSource,
} from "@/lib/certificate-template";

// A4 landscape, single page: 297mm x 210mm.
const A4 = { width: 841.89, height: 595.28 };

const MARGIN = 18;
const INNER = 30;
const LEFT = 52;
const RIGHT = A4.width - 52;
const CONTENT_WIDTH = RIGHT - LEFT;

function wrapText(text: string, fontSize: number, maxWidth: number, font: "bold" | "regular"): string[] {
  const avgChar = font === "bold" ? 0.55 : 0.5;
  const maxChars = Math.max(12, Math.floor(maxWidth / (fontSize * avgChar)));
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let current = "";
    for (const word of paragraph.split(/\s+/)) {
      if ((current + " " + word).trim().length <= maxChars) {
        current = (current + " " + word).trim();
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    await ensureSeeded();
    const { code } = await context.params;
    const normalized = decodeURIComponent(code).trim().toUpperCase();

    const [row] = await db
      .select({
        cert: certificates,
        programme: {
          code: programmes.code,
          level: programmes.level,
          durationWeeks: programmes.durationWeeks,
          tutorName: tutors.name,
          tutorTitle: tutors.title,
          tutorQualifications: tutors.qualifications,
        },
      })
      .from(certificates)
      .innerJoin(programmes, eq(certificates.programmeId, programmes.id))
      .leftJoin(tutors, eq(programmes.tutorId, tutors.id))
      .where(eq(certificates.verificationCode, normalized))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }

    const cert = row.cert;
    const tpl = await getCertificateTemplate();
    const bc = templateRgb(tpl.borderColour);
    const border = rgb(bc.r, bc.g, bc.b);
    const ac = templateRgb(tpl.accentColour);
    const accent = rgb(ac.r, ac.g, ac.b);
    const navy = rgb(0.067, 0.094, 0.153);
    const slate = rgb(0.392, 0.455, 0.545);
    const platinum = rgb(0.957, 0.965, 0.976);
    const white = rgb(1, 1, 1);

    // Prefer the configured public URL so QR codes work behind Vercel proxies and custom domains.
    const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
    const verifyUrl = `${origin}/verify/${cert.verificationCode}`;

    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(`${tpl.certificateTitle} — ${cert.recipientName}`);
    pdfDoc.setAuthor(tpl.academyName);
    pdfDoc.setSubject(`${row.programme.code} ${cert.programmeTitle}`);
    pdfDoc.setKeywords(["AIEA", "certificate", cert.verificationCode, tpl.founderName]);
    pdfDoc.setCreator("Artificial Intelligence Excellence Academy");

    const page = pdfDoc.addPage([A4.width, A4.height]);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    // ---------- Frame ----------
    page.drawRectangle({
      x: MARGIN,
      y: MARGIN,
      width: A4.width - MARGIN * 2,
      height: A4.height - MARGIN * 2,
      borderColor: border,
      borderWidth: 6,
      color: white,
    });
    page.drawRectangle({
      x: INNER,
      y: INNER,
      width: A4.width - INNER * 2,
      height: A4.height - INNER * 2,
      borderColor: accent,
      borderWidth: 0.9,
    });
    const corner = 20;
    for (const [cx, cy, dx, dy] of [
      [INNER, A4.height - INNER - corner, 1, -1],
      [A4.width - INNER - corner, A4.height - INNER - corner, -1, -1],
      [INNER, INNER + corner, 1, 1],
      [A4.width - INNER - corner, INNER + corner, -1, 1],
    ] as [number, number, number, number][]) {
      page.drawLine({ start: { x: cx, y: cy }, end: { x: cx + dx * corner, y: cy }, thickness: 1.5, color: accent });
      page.drawLine({ start: { x: cx, y: cy }, end: { x: cx, y: cy + dy * corner }, thickness: 1.5, color: accent });
    }

    // Vertical cursor measured from the top of the page.
    let cursor = 0;
    const step = (amount: number) => {
      cursor += amount;
    };
    const y = () => A4.height - cursor;

    // ---------- Header ----------
    step(62);
    page.drawRectangle({ x: LEFT, y: y() - 30, width: 30, height: 30, color: border });
    page.drawText("A", { x: LEFT + 9.5, y: y() - 22, size: 16, font: fontBold, color: white });

    const academyLines = wrapText(tpl.academyName, 11.5, CONTENT_WIDTH - 300, "bold");
    academyLines.slice(0, 2).forEach((line, i) => {
      page.drawText(line, { x: LEFT + 40, y: y() - 9 - i * 13.5, size: 11.5, font: fontBold, color: navy });
    });
    page.drawText(tpl.tagline, {
      x: LEFT + 40,
      y: y() - 9 - academyLines.slice(0, 2).length * 13.5 - 2,
      size: 7,
      font: fontBold,
      color: accent,
    });

    page.drawText(tpl.verificationLabel.toUpperCase(), { x: RIGHT - 150, y: y() - 6, size: 6.5, font: fontBold, color: slate });
    page.drawText(cert.verificationCode, { x: RIGHT - 150, y: y() - 19, size: 9.5, font: fontBold, color: navy });
    if (cert.status !== "valid") {
      page.drawText("STATUS: REVOKED", { x: RIGHT - 150, y: y() - 31, size: 7, font: fontBold, color: rgb(0.8, 0.1, 0.1) });
    }

    step(32);
    page.drawLine({ start: { x: LEFT, y: y() }, end: { x: RIGHT, y: y() }, thickness: 0.8, color: rgb(0.85, 0.88, 0.92) });

    // ---------- Title ----------
    step(38);
    page.drawText(tpl.certificateTitle, {
      x: A4.width / 2 - fontBold.widthOfTextAtSize(tpl.certificateTitle, 14) / 2,
      y: y(),
      size: 14,
      font: fontBold,
      color: accent,
    });

    step(22);
    page.drawText("— — — — — — — — — — — — — — — — — — — —", {
      x: A4.width / 2 - 105,
      y: y(),
      size: 6.5,
      font: fontRegular,
      color: rgb(0.78, 0.82, 0.87),
    });

    // ---------- Recipient ----------
    step(28);
    for (const line of wrapText(tpl.recipientIntro, 10, CONTENT_WIDTH, "regular")) {
      page.drawText(line, { x: A4.width / 2 - fontRegular.widthOfTextAtSize(line, 10) / 2, y: y(), size: 10, font: fontRegular, color: slate });
      step(13);
    }

    step(14);
    const nameSize = cert.recipientName.length > 38 ? 22 : 28;
    page.drawText(cert.recipientName, {
      x: A4.width / 2 - fontBold.widthOfTextAtSize(cert.recipientName, nameSize) / 2,
      y: y(),
      size: nameSize,
      font: fontBold,
      color: navy,
    });

    step(nameSize + 6);
    page.drawLine({
      start: { x: A4.width / 2 - 140, y: y() },
      end: { x: A4.width / 2 + 140, y: y() },
      thickness: 0.6,
      color: rgb(0.8, 0.84, 0.89),
    });

    // ---------- Programme ----------
    step(22);
    for (const line of wrapText(tpl.programmeIntro, 9, CONTENT_WIDTH - 80, "regular")) {
      page.drawText(line, { x: A4.width / 2 - fontRegular.widthOfTextAtSize(line, 9) / 2, y: y(), size: 9, font: fontRegular, color: slate });
      step(12);
    }

    step(12);
    const showQr = templateShowQr(tpl);
    const qrSize = 76;
    const boxWidth = showQr ? CONTENT_WIDTH - qrSize - 30 : CONTENT_WIDTH;
    const boxHeight = 74;
    page.drawRectangle({
      x: LEFT,
      y: y() - boxHeight,
      width: boxWidth,
      height: boxHeight,
      color: platinum,
      borderColor: rgb(0.85, 0.88, 0.92),
      borderWidth: 0.8,
    });

    const titleLines = wrapText(cert.programmeTitle, 12, boxWidth - 34, "bold").slice(0, 2);
    const titleStart = y() - (boxHeight - (titleLines.length * 16 + 24)) / 2 - 10;
    titleLines.forEach((line, i) => {
      page.drawText(line, { x: LEFT + 17, y: titleStart - i * 16, size: 12, font: fontBold, color: navy });
    });
    const metaLine = `${tpl.standingLabel}: ${cert.distinction}   |   Code: ${row.programme.code}   |   ${row.programme.durationWeeks} Weeks`;
    page.drawText(metaLine, { x: LEFT + 17, y: y() - boxHeight + 13, size: 7.5, font: fontBold, color: accent });

    if (showQr) {
      const qrBuffer = await QRCode.toBuffer(verifyUrl, {
        type: "png",
        width: 240,
        margin: 1,
        color: { dark: "#111827", light: "#FFFFFF" },
      });
      const qrImage = await pdfDoc.embedPng(qrBuffer);
      const qrX = RIGHT - qrSize - 8;
      page.drawRectangle({
        x: qrX - 6,
        y: y() - qrSize - 6,
        width: qrSize + 12,
        height: qrSize + 12,
        borderColor: rgb(0.85, 0.88, 0.92),
        borderWidth: 0.8,
        color: white,
      });
      page.drawImage(qrImage, { x: qrX, y: y() - qrSize, width: qrSize, height: qrSize });
      page.drawText(tpl.qrLabel, { x: qrX + 2, y: y() - qrSize - 13, size: 6, font: fontBold, color: slate });
    }

    step(boxHeight + 18);

    // ---------- Body statement ----------
    for (const line of wrapText(tpl.bodyStatement, 9, CONTENT_WIDTH - 80, "regular")) {
      page.drawText(line, { x: A4.width / 2 - fontOblique.widthOfTextAtSize(line, 9) / 2, y: y(), size: 9, font: fontOblique, color: slate });
      step(12);
    }

    step(16);
    page.drawLine({ start: { x: LEFT, y: y() }, end: { x: RIGHT, y: y() }, thickness: 0.8, color: rgb(0.85, 0.88, 0.92) });

    // ---------- Signatures: Tutor and Founder ----------
    step(14);
    const signWidth = (CONTENT_WIDTH - 60) / 2;
    const rightX = LEFT + signWidth + 60;
    const sigLineY = y() - 46;

    // Lead tutor (left)
    const tutorName = row.programme.tutorName || cert.instructorName;
    page.drawText(tutorName, { x: LEFT, y: sigLineY + 22, size: 10.5, font: fontBold, color: navy });
    page.drawText(tpl.facultyLabel, { x: LEFT, y: sigLineY + 10, size: 7.5, font: fontRegular, color: slate });
    if (row.programme.tutorTitle) {
      page.drawText(row.programme.tutorTitle.slice(0, 52), { x: LEFT, y: sigLineY + 1, size: 6.5, font: fontRegular, color: slate });
    }
    page.drawLine({ start: { x: LEFT, y: sigLineY }, end: { x: LEFT + signWidth, y: sigLineY }, thickness: 0.6, color: rgb(0.8, 0.84, 0.89) });

    // Founder (right) with the signature image above the line
    const sig = founderSignatureSource(tpl);
    let signatureBytes: Buffer | null = null;
    try {
      if (sig.kind === "base64" && sig.data) {
        signatureBytes = Buffer.from(sig.data, "base64");
      } else {
        signatureBytes = await readFile(path.join(process.cwd(), sig.path));
      }
    } catch {
      signatureBytes = null;
    }

    if (signatureBytes) {
      try {
        const signatureImage = await pdfDoc.embedPng(signatureBytes);
        const maxHeight = 30;
        const scale = Math.min((signWidth - 4) / signatureImage.width, maxHeight / signatureImage.height);
        page.drawImage(signatureImage, {
          x: rightX,
          y: sigLineY + 12,
          width: signatureImage.width * scale,
          height: signatureImage.height * scale,
        });
      } catch {
        // Unsupported image format: fall back to the textual signature block.
      }
    }

    page.drawText(tpl.founderName, { x: rightX, y: sigLineY + 22, size: 10.5, font: fontBold, color: navy });
    page.drawText(tpl.founderTitle, { x: rightX, y: sigLineY + 10, size: 7.5, font: fontRegular, color: accent });
    page.drawLine({ start: { x: rightX, y: sigLineY }, end: { x: rightX + signWidth, y: sigLineY }, thickness: 0.6, color: rgb(0.8, 0.84, 0.89) });

    // ---------- Issue date & verification URL ----------
    step(58);
    const issuedDate = new Date(cert.issuedAt).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    page.drawText(tpl.issueLabel, { x: LEFT, y: y(), size: 6.8, font: fontBold, color: slate });
    page.drawText(issuedDate, { x: LEFT, y: y() - 12, size: 9.5, font: fontBold, color: navy });
    page.drawText(verifyUrl, { x: RIGHT - 240, y: y() - 12, size: 6.2, font: fontRegular, color: accent });

    // ---------- Footer notice ----------
    const noticeLines = wrapText(tpl.accreditationNotice, 6.6, CONTENT_WIDTH - 24, "regular");
    const noticeHeight = noticeLines.length * 8.6 + 16;
    const noticeY = INNER + 10;
    page.drawRectangle({
      x: LEFT,
      y: noticeY,
      width: CONTENT_WIDTH,
      height: noticeHeight,
      color: platinum,
      borderColor: rgb(0.85, 0.88, 0.92),
      borderWidth: 0.7,
    });
    noticeLines.forEach((line, i) => {
      page.drawText(line, { x: LEFT + 12, y: noticeY + noticeHeight - 11 - i * 8.6, size: 6.6, font: fontRegular, color: slate });
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="AIEA-Certificate-${cert.verificationCode}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/certificates/[code]/pdf error:", err);
    return NextResponse.json({ error: "Failed to generate certificate PDF" }, { status: 500 });
  }
}
