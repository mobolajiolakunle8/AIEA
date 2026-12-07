import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  programmes,
  faculties,
  analyticsEvents,
  supportMessages,
  notifications,
  users,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { generateCode } from "@/lib/lms";
import { ensureSeeded } from "@/lib/seed";
import { retrieveKnowledgeChunks } from "@/lib/rag";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const ip = getClientIp(req);
    const rl = checkRateLimit("assistant", ip, 30, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Assistant rate limit reached. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const session = await getSessionUser();
    const body = await req.json();

    if (body.action === "escalate") {
      const senderName = String(body.name || session?.name || "Website Visitor").trim();
      const senderEmail = String(
        body.email || session?.email || "portal-visitor@aiea.internal"
      ).trim();
      const summary = String(body.transcript || body.message || "").trim();

      if (!summary) {
        return NextResponse.json(
          { error: "Please enter a brief note describing how our team can help." },
          { status: 400 }
        );
      }

      const ticketCode = generateCode("AIEA-ESC");
      await db.insert(supportMessages).values({
        ticketCode,
        userId: session?.id ?? null,
        senderName,
        senderEmail,
        source: "ai_escalation",
        subject: `AI Assistant Escalation (${ticketCode})`,
        message: summary,
        status: "new",
      });

      const admins = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, "admin"));
      for (const adm of admins) {
        await db.insert(notifications).values({
          userId: adm.id,
          title: `AI Support Escalation (${ticketCode})`,
          body: `${senderName} requested human support follow-up.`,
          linkUrl: "/admin?tab=inbox",
        });
      }

      return NextResponse.json({
        escalated: true,
        ticketCode,
        reply: `Your enquiry has been escalated to the AIEA Academic & Admissions Support Team under reference **${ticketCode}**. All support communications remain securely inside AIEA—you can also track updates in your Portal Messaging tab.`,
      });
    }

    const query = String(body.message || "").trim();
    if (!query) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    // Retrieve top grounded RAG knowledge chunks from PostgreSQL
    const [retrievedChunks, allProgrammes] = await Promise.all([
      retrieveKnowledgeChunks(query, 4),
      db
        .select({ prog: programmes, fac: faculties })
        .from(programmes)
        .innerJoin(faculties, eq(programmes.facultyId, faculties.id))
        .where(eq(programmes.published, true)),
    ]);

    await db.insert(analyticsEvents).values({
      eventType: "ai_query",
      path: "/assistant",
      userId: session?.id ?? null,
      meta: { queryPreview: query.slice(0, 80) },
    });

    const citations = retrievedChunks
      .filter((c) => c.score > 0.12)
      .slice(0, 3)
      .map((c) => ({
        title: c.title,
        sourceType: c.sourceType,
        linkUrl: c.linkUrl || "/programmes",
      }));

    const ragContext = retrievedChunks
      .map((c, idx) => `[Source ${idx + 1}: ${c.title} (${c.sourceType})]\n${c.content}`)
      .join("\n\n");

    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.2,
            messages: [
              {
                role: "system",
                content: `You are the official AIEA (Artificial Intelligence Excellence Academy) AI Support Assistant. Tagline: LEARN. MASTER. EXCEL.
Rules:
1. Answer strictly using the retrieved approved AIEA knowledge chunks below. Never invent accreditation claims, fees, or personal email addresses.
2. Always state accurately that AIEA issues verifiable completion certificates while formal institutional accreditation pathways remain under evaluation.
3. Direct users to internal Contact Desk, Admissions, or Support Escalation rather than external email addresses.

Retrieved Knowledge Context:
${ragContext}`,
              },
              { role: "user", content: query },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const llmText = data.choices?.[0]?.message?.content;
          if (llmText) {
            return NextResponse.json({
              reply: llmText,
              sources: citations,
              suggestions: citations.slice(0, 2).map((c) => ({
                label: c.title.slice(0, 36),
                href: c.linkUrl,
              })),
            });
          }
        }
      } catch {
        // Fall through cleanly to grounded RAG synthesizer
      }
    }

    // Grounded RAG Synthesizer using retrieved chunks
    const q = query.toLowerCase();
    let reply = "";
    const suggestions: { label: string; href: string }[] = [];

    if (q.includes("accredit") || q.includes("certif") || q.includes("verify")) {
      reply =
        "Upon completing 100% of required lessons and assessments, AIEA issues a downloadable **Official PDF Certificate of Completion** carrying a unique public verification ID (for example, `AIEA-2026-FND-8492`) and scannable QR code verifiable anytime at `/verify`.\n\n**Transparency Note:** Formal institutional accreditation pathways remain under active evaluation; AIEA does not claim formal state university accreditation at this stage.";
      suggestions.push({ label: "Verify a Certificate", href: "/verify" });
      suggestions.push({ label: "Sample Credential", href: "/verify/AIEA-2026-FND-8492" });
    } else if (
      q.includes("community") ||
      q.includes("forum") ||
      q.includes("discussion") ||
      q.includes("apply") ||
      q.includes("admission")
    ) {
      reply =
        "You can apply anytime via the **Admissions** page or directly from any Programme page. After verifying your email address and submitting your application, AIEA **automatically adds you to that programme's dedicated Student Community**, where you can join discussions, ask instructors questions, and read cohort announcements.\n\nEach course community is strictly restricted to its admitted applicants, enrolled students, and assigned faculty.";
      suggestions.push({ label: "Open Admissions Form", href: "/admissions" });
      suggestions.push({ label: "Explore Communities", href: "/communities" });
    } else if (
      q.includes("fee") ||
      q.includes("price") ||
      q.includes("cost") ||
      q.includes("pay") ||
      q.includes("free")
    ) {
      const freeList = allProgrammes
        .filter((x) => x.prog.isFree)
        .map((x) => `• **${x.prog.code} — ${x.prog.title}** (Free Open Access, ${x.prog.deliveryMode})`)
        .join("\n");
      const paidList = allProgrammes
        .filter((x) => !x.prog.isFree)
        .map(
          (x) =>
            `• **${x.prog.code} — ${x.prog.title}**: $${x.prog.priceUsd.toLocaleString()} USD (${x.prog.durationWeeks} weeks, ${x.prog.deliveryMode})`
        )
        .join("\n");
      reply = `AIEA offers both **Free Open-Access Introductory Courses** and **Paid Professional / Executive Programmes** (with currency previews in USD, GBP, EUR, NGN, KES, and ZAR):\n\n**Free Courses:**\n${freeList}\n\n**Professional & Executive Programmes:**\n${paidList}`;
      suggestions.push({ label: "Compare All Programmes", href: "/programmes" });
    } else if (
      q.includes("self-paced") ||
      q.includes("instructor") ||
      q.includes("live") ||
      q.includes("schedule") ||
      q.includes("lms") ||
      q.includes("learn")
    ) {
      reply =
        "AIEA supports both **Self-Paced** and **Instructor-Led / Hybrid** learning inside our integrated LMS:\n\n• **Self-Paced Programmes** (`AIEA-101`, `AIEA-104`) start immediately with studio lectures, reading guides, downloadable workbooks, quizzes, and auto-issued PDF certificates.\n• **Instructor-Led & Hybrid Cohorts** (`AIEA-301`, `AIEA-402`, `AIEA-320`, `AIEA-250`) combine structured modules with live scheduled seminars (including attendance tracking), faculty-graded assignments, and dedicated cohort communities.";
      suggestions.push({ label: "Explore Programmes", href: "/programmes" });
      suggestions.push({ label: "Learning Portal", href: "/dashboard" });
    } else if (
      q.includes("corporate") ||
      q.includes("enterprise") ||
      q.includes("partner") ||
      q.includes("team")
    ) {
      reply =
        "AIEA delivers customized **Corporate Training** cohorts for enterprise engineering, analytics, and executive teams, as well as **Institutional Partnerships** with universities and public bodies. Enquiries submitted through Corporate Training or Partnerships route directly into the AIEA Admin Portal.";
      suggestions.push({ label: "Corporate Training", href: "/corporate-training" });
      suggestions.push({ label: "Institutional Partnerships", href: "/partnerships" });
    } else if (
      q.includes("technical") ||
      q.includes("bug") ||
      q.includes("login") ||
      q.includes("password") ||
      q.includes("contact") ||
      q.includes("support") ||
      q.includes("human")
    ) {
      reply =
        "All AIEA communication and technical assistance happens securely inside the website—we never expose personal emails publicly. You can message our Academic & Technical Support team via **Student Dashboard → Messages**, the **Contact Page**, or click **Escalate to Admin Support Team** below.";
      suggestions.push({ label: "Open Contact Desk", href: "/contact" });
    } else if (retrievedChunks.length > 0 && retrievedChunks[0].score >= 0.25) {
      const top = retrievedChunks.slice(0, 2);
      reply = `Based on approved AIEA documentation:\n\n${top
        .map((c) => `**${c.title}**\n${c.content}`)
        .join("\n\n")}`;
      for (const c of top) {
        if (c.linkUrl) {
          suggestions.push({ label: c.title.slice(0, 32), href: c.linkUrl });
        }
      }
    } else {
      reply = `Welcome to **Artificial Intelligence Excellence Academy (AIEA)** — *LEARN. MASTER. EXCEL.*\n\nI can answer questions grounded in our approved catalogue regarding:\n• **Free Introductory & Paid Programmes**\n• **Admissions, Email Verification & Private Communities**\n• **Self-Paced vs. Live Instructor-Led LMS**\n• **Verifiable PDF Certificates & QR Registry**\n\nAsk any specific question or escalate to our support desk below.`;
      suggestions.push({ label: "Browse Programmes", href: "/programmes" });
      suggestions.push({ label: "Apply for Admissions", href: "/admissions" });
    }

    return NextResponse.json({
      reply,
      sources: citations,
      suggestions,
    });
  } catch (err) {
    console.error("POST /api/assistant error:", err);
    return NextResponse.json(
      { error: "Assistant is temporarily unavailable." },
      { status: 500 }
    );
  }
}
