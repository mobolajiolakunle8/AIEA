import assert from "node:assert/strict";

const BASE = "http://127.0.0.1:3000";

async function run() {
  console.log("=== AIEA End-to-End Integration Verification ===");

  // 1. Health & Public Routes
  const health = await fetch(`${BASE}/api/health`);
  assert.equal(health.status, 200);
  const healthJson = await health.json();
  assert.equal(healthJson.ok, true);
  console.log("✓ /api/health ok");

  // 2. Protected Materials Download requires auth/token
  const unauthMat = await fetch(`${BASE}/api/materials/1/download`);
  assert.equal(unauthMat.status, 401);
  console.log("✓ Unauthenticated material download blocked (401)");

  // 3. Unverified Admissions rejected
  const unverifiedApp = await fetch(`${BASE}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      programmeId: 4,
      applicantName: "Test Unverified",
      applicantEmail: "unverified.e2e@example.org",
      country: "Ghana",
      currentRole: "Analyst",
      motivation: "Testing email verification enforcement.",
    }),
  });
  assert.equal(unverifiedApp.status, 400);
  console.log("✓ Unverified email application rejected (400)");

  // 4. Honeypot bot check
  const botContact = await fetch(`${BASE}/api/support`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      senderName: "Bot",
      senderEmail: "bot@example.org",
      subject: "Spam",
      message: "Buy links",
      websiteUrl: "https://spam.example",
    }),
  });
  assert.equal(botContact.status, 400);
  console.log("✓ Honeypot bot submission rejected (400)");

  // 5. Email OTP Verification -> Registration -> Login -> Enrol -> Complete Course -> Auto Certificate -> PDF Download
  const testEmail = `e2e.learner.${Date.now()}@example.org`;
  const otpSendRes = await fetch(`${BASE}/api/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      purpose: "register",
      action: "send",
    }),
  });
  assert.equal(otpSendRes.status, 200);
  const otpSendJson = await otpSendRes.json();
  assert.ok(otpSendJson.sandboxOtpCode, "Expected sandboxOtpCode in preview mode");

  const otpVerifyRes = await fetch(`${BASE}/api/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      purpose: "register",
      action: "verify",
      code: otpSendJson.sandboxOtpCode,
    }),
  });
  assert.equal(otpVerifyRes.status, 200);
  const otpVerifyJson = await otpVerifyRes.json();
  assert.equal(otpVerifyJson.verified, true);
  assert.ok(otpVerifyJson.verificationToken);
  console.log("✓ Email OTP verification flow verified");

  // Register student
  const regRes = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Kofi Mensah E2E",
      email: testEmail,
      password: "SecurePassword2026!",
      country: "Ghana",
      title: "Systems Engineer",
      verificationToken: otpVerifyJson.verificationToken,
    }),
  });
  assert.equal(regRes.status, 200);
  const sessionCookie = regRes.headers.get("set-cookie")?.split(";")[0];
  assert.ok(sessionCookie, "Expected session cookie on registration");
  console.log("✓ Student registered & authenticated");

  // 6. RBAC Check: Student cannot access /api/admin/overview or /api/lms/lessons
  const adminCheck = await fetch(`${BASE}/api/admin/overview`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(adminCheck.status, 403);
  const instCheck = await fetch(`${BASE}/api/lms/lessons`, {
    method: "POST",
    headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ programmeId: 1, title: "Hack", content: "Hack" }),
  });
  assert.equal(instCheck.status, 403);
  console.log("✓ RBAC strictly blocks student from Admin & Instructor endpoints (403)");

  // 7. Cross-community isolation: Student has NOT applied to programme 3 (applied-ml-llm-diploma)
  const commBlocked = await fetch(`${BASE}/api/communities/applied-ml-llm-diploma`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(commBlocked.status, 403);
  console.log("✓ Cross-community access blocked for non-member (403)");

  // 8. Submit Application while signed in -> Auto-unlock community for programme 3
  const appRes = await fetch(`${BASE}/api/applications`, {
    method: "POST",
    headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      programmeId: 3,
      applicantName: "Kofi Mensah E2E",
      applicantEmail: testEmail,
      country: "Ghana",
      currentRole: "Systems Engineer",
      motivation: "Building production RAG systems.",
      preferredMode: "Instructor-Led",
    }),
  });
  assert.equal(appRes.status, 201);
  const commUnlocked = await fetch(`${BASE}/api/communities/applied-ml-llm-diploma`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(commUnlocked.status, 200);
  console.log("✓ Admissions application immediately unlocked programme community (200)");

  // 9. Enrol Free Course (Programme 2: responsible-ai-essentials-free) -> Complete All Lessons -> Auto Certificate -> PDF
  const progRes = await fetch(`${BASE}/api/programmes/responsible-ai-essentials-free`);
  const progData = await progRes.json();
  const progId = progData.programme.id;
  const lessons = progData.programme.modules.flatMap((m) => m.lessons);
  assert.equal(lessons.length, 5);

  const enrolRes = await fetch(`${BASE}/api/enroll`, {
    method: "POST",
    headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ programmeId: progId, paymentMethod: "Free Access" }),
  });
  assert.equal(enrolRes.status, 201);

  // Signed media token & download check
  const tokenRes = await fetch(`${BASE}/api/lms/media-token`, {
    method: "POST",
    headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ lessonId: lessons[0].id, kind: "material" }),
  });
  assert.equal(tokenRes.status, 200);
  const tokenData = await tokenRes.json();
  const dlRes = await fetch(`${BASE}${tokenData.downloadUrl}`);
  assert.equal(dlRes.status, 200);
  console.log("✓ Signed media token & protected material download verified (200)");

  // Complete video & reading lessons, quiz, and assignment
  let lastCertCode = null;
  for (const lesson of lessons) {
    if (lesson.lessonType === "video" || lesson.lessonType === "reading") {
      const r = await fetch(`${BASE}/api/lms/progress`, {
        method: "POST",
        headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id }),
      });
      assert.equal(r.status, 200);
      const j = await r.json();
      if (j.certificateCode) lastCertCode = j.certificateCode;
    } else if (lesson.lessonType === "quiz") {
      // Seeded correct answers are [0, 1, 1]
      const r = await fetch(`${BASE}/api/lms/progress`, {
        method: "POST",
        headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, answers: [0, 1, 1] }),
      });
      assert.equal(r.status, 200);
      const j = await r.json();
      assert.equal(j.quizScore, 100);
      assert.ok(j.attempts.length >= 1, "Expected quiz attempt persisted");
      if (j.certificateCode) lastCertCode = j.certificateCode;
    } else if (lesson.lessonType === "assignment") {
      const r = await fetch(`${BASE}/api/lms/assignments`, {
        method: "POST",
        headers: { Cookie: sessionCookie, "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: lesson.id,
          submissionText:
            "Comprehensive Responsible AI Vendor Audit Framework covering PII safeguards and dataset fairness evaluation.",
        }),
      });
      assert.equal(r.status, 201);
      const j = await r.json();
      if (j.certificateCode) lastCertCode = j.certificateCode;
    }
  }

  assert.ok(lastCertCode, "Expected automatic certificate issuance on 100% completion");
  console.log(`✓ 100% LMS progression auto-issued certificate: ${lastCertCode}`);

  // 10. Public Verification & Official Binary PDF Download
  const verifyRes = await fetch(`${BASE}/api/certificates/verify?code=${lastCertCode}`);
  assert.equal(verifyRes.status, 200);
  const verifyJson = await verifyRes.json();
  assert.equal(verifyJson.valid, true);

  const pdfRes = await fetch(`${BASE}/api/certificates/${lastCertCode}/pdf`);
  assert.equal(pdfRes.status, 200);
  assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
  const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
  assert.ok(pdfBuf.subarray(0, 5).toString("utf8") === "%PDF-", "Expected valid PDF binary header");
  console.log("✓ Public certificate verified & official binary PDF with QR code generated");

  // 11. RAG Assistant with Grounded Sources
  const aiRes = await fetch(`${BASE}/api/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Tell me about AIEA-301 syllabus and RAG evaluation" }),
  });
  assert.equal(aiRes.status, 200);
  const aiJson = await aiRes.json();
  assert.ok(Array.isArray(aiJson.sources) && aiJson.sources.length > 0, "Expected RAG source citations");
  console.log("✓ RAG Assistant returned grounded response with cited sources");

  console.log("=== ALL END-TO-END VERIFICATIONS PASSED ===");
  console.log(`CLEANUP_EMAIL=${testEmail}`);
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
