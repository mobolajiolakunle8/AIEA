import { ImageResponse } from "next/og";
import { db } from "@/db";
import { certificates, programmes } from "@/db/schema";
import { eq } from "drizzle-orm";

export const alt = "AIEA Verified Certificate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalized = decodeURIComponent(code).trim().toUpperCase();

  const [row] = await db
    .select({
      recipientName: certificates.recipientName,
      programmeTitle: certificates.programmeTitle,
      status: certificates.status,
      code: programmes.code,
    })
    .from(certificates)
    .innerJoin(programmes, eq(certificates.programmeId, programmes.id))
    .where(eq(certificates.verificationCode, normalized))
    .limit(1);

  const recipient = row?.recipientName ?? "Certificate not found";
  const programme = row?.programmeTitle ?? "Verify an AIEA credential at aiea.academy/verify";
  const valid = row?.status === "valid";

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "64px",
          background: "#F4F6F9",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: "#111827" }}>ARTIFICIAL INTELLIGENCE EXCELLENCE ACADEMY</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#2457C5", letterSpacing: 3 }}>LEARN. MASTER. EXCEL.</div>
          </div>
          <div
            style={{
              display: "flex",
              padding: "10px 18px",
              borderRadius: 999,
              background: valid ? "#ECFDF5" : "#FEF2F2",
              color: valid ? "#047857" : "#B91C1C",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {valid ? "Verified credential" : "Not verified"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 22, color: "#64748B" }}>Certificate of Completion awarded to</div>
          <div style={{ fontSize: 68, fontWeight: 800, color: "#090D16", marginTop: 8 }}>{recipient}</div>
          <div style={{ fontSize: 28, color: "#111827", marginTop: 16 }}>{programme}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ fontSize: 20, color: "#64748B" }}>
            {row ? `${row.code} · Verification ID ${normalized}` : "Public verification registry"}
          </div>
          <div style={{ fontSize: 18, color: "#64748B" }}>Formal accreditation pathway under evaluation</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
