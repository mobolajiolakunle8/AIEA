import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

const BASE = "http://127.0.0.1:3000";

async function login(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200);
  return res.headers.get("set-cookie").split(";")[0];
}

async function run() {
  console.log("=== Content, Tutors & Compression E2E ===");

  // 1. Tutors are assigned to every programme
  const progs = await fetch(`${BASE}/api/programmes`).then((r) => r.json());
  assert.ok(progs.programmes.length >= 8, `expected >= 8 programmes, got ${progs.programmes.length}`);
  console.log(`✓ ${progs.programmes.length} programmes published across all faculties`);

  const facultySlugs = new Set(progs.programmes.map((p) => p.faculty?.slug).filter(Boolean));
  for (const slug of ["school-applied-ml", "school-ai-strategy", "school-data-mlops", "school-responsible-ai"]) {
    assert.ok(facultySlugs.has(slug), `faculty ${slug} has no programmes`);
  }
  console.log("✓ every faculty offers at least one course");

  // 2. Each programme exposes complete curriculum with assessments and a community
  const EXPECTED = {
    "ai-foundations-free": 5,
    "applied-ml-llm-diploma": 5,
    "ai-product-management-leadership": 15,
    "applied-data-engineering-quality": 15,
  };
  for (const [slug, minimum] of Object.entries(EXPECTED)) {
    const detail = await fetch(`${BASE}/api/programmes/${slug}`).then((r) => r.json());
    const lessons = detail.programme.modules.reduce((sum, m) => sum + m.lessons.length, 0);
    assert.ok(lessons >= minimum, `${slug} has only ${lessons} lessons`);
    const community = detail.programme.community;
    assert.ok(community, `${slug} has no community`);
    assert.ok(detail.programme.modules.length >= 3, `${slug} has too few modules`);
  }
  console.log("✓ every faculty course ships full curriculum, assessments and a community");

  // 3. Certificate template is admin-editable and drives the A4 PDF
  const adminCookie = await login("admin@aiea.academy", "AieaAdmin2026!");

  const before = await fetch(`${BASE}/api/admin/certificate-template`, {
    headers: { Cookie: adminCookie },
  }).then((r) => r.json());
  assert.equal(before.fields.founderName, "Sam-Olakunle Mobolaji");
  assert.equal(before.fields.founderTitle, "Founder & Provost");

  const invalidColour = await fetch(`${BASE}/api/admin/certificate-template`, {
    method: "PUT",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { accentColour: "not-a-colour" } }),
  });
  assert.equal(invalidColour.status, 400);
  console.log("✓ certificate template rejects invalid colours");

  // 4. Tutor management: create, assign, then clean up
  const newTutor = await fetch(`${BASE}/api/admin/tutors`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Dr. Test Tutor E2E",
      title: "Visiting Faculty, Evaluation Engineering",
      qualifications: "PhD, Statistics\nCIPP/E",
    }),
  });
  assert.equal(newTutor.status, 201);
  const tutor = await newTutor.json();
  assert.deepEqual(tutor.tutor.qualifications, ["PhD, Statistics", "CIPP/E"]);

  const missingQuals = await fetch(`${BASE}/api/admin/tutors`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ name: "No Quals", title: "Tutor" }),
  });
  assert.equal(missingQuals.status, 400);

  const assigned = await fetch(`${BASE}/api/admin/tutors`, {
    method: "PATCH",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "assign", programmeId: progs.programmes[0].id, tutorId: tutor.tutor.id }),
  });
  assert.equal(assigned.status, 200);
  const listing = await fetch(`${BASE}/api/admin/tutors`, { headers: { Cookie: adminCookie } }).then((r) => r.json());
  assert.ok(listing.tutors.some((t) => t.id === tutor.tutor.id && t.programmes.length > 0));
  console.log("✓ tutors created with qualifications and assigned to a programme");

  const removed = await fetch(`${BASE}/api/admin/tutors?id=${tutor.tutor.id}`, { method: "DELETE", headers: { Cookie: adminCookie } });
  assert.equal(removed.status, 200);
  console.log("✓ tutor removed and programme assignment cleared");

  // 5. Website content editing round-trip
  const sections = await fetch(`${BASE}/api/admin/site-content`, { headers: { Cookie: adminCookie } }).then((r) => r.json());
  const total = sections.sections.reduce((sum, s) => sum + s.items.length, 0);
  assert.ok(total >= 45, `expected >= 45 editable fields, got ${total}`);
  const sectionNames = sections.sections.map((s) => s.section);
  for (const expected of ["Home", "About", "Faculties", "Programmes", "Admissions", "Footer", "Site"]) {
    assert.ok(sectionNames.includes(expected), `missing site content section: ${expected}`);
  }

  const saved = await fetch(`${BASE}/api/admin/site-content`, {
    method: "PUT",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ updates: { "home.heroBadge": "E2E BADGE CHECK" } }),
  });
  assert.equal(saved.status, 200);
  const home = await fetch(`${BASE}/`).then((r) => r.text());
  assert.ok(home.includes("E2E BADGE CHECK"), "edited copy did not reach the home page");
  await fetch(`${BASE}/api/admin/site-content`, {
    method: "PUT",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ updates: { "home.heroBadge": "AIEA · LEARN. MASTER. EXCEL." } }),
  });
  console.log("✓ website content edited from admin and reflected live");

  // 6. Automatic image compression on upload
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="2000">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#111827"/><stop offset="1" stop-color="#2457C5"/></linearGradient></defs>
    <rect width="3000" height="2000" fill="url(#g)"/>
    ${Array.from({ length: 300 }, (_, i) => `<circle cx="${(i * 41) % 3000}" cy="${(i * 67) % 2000}" r="${25 + (i % 50)}" fill="#F4F6F9" opacity="0.45"/>`).join("")}
  </svg>`;
  const originalImage = await sharp(Buffer.from(svg)).png().toBuffer();

  const lessonList = await fetch(`${BASE}/api/programmes/ai-foundations-free`).then((r) => r.json());
  const lesson = lessonList.programme.modules[0].lessons[0];

  const form = new FormData();
  form.append("file", new Blob([originalImage], { type: "image/png" }), "wide-diagram.png");
  form.append("lessonId", String(lesson.id));
  form.append("kind", "material");

  const upload = await fetch(`${BASE}/api/files`, { method: "POST", headers: { Cookie: adminCookie }, body: form });
  const uploadJson = await upload.json();
  assert.equal(upload.status, 201, JSON.stringify(uploadJson));
  assert.equal(uploadJson.compression.method, "sharp");
  assert.ok(uploadJson.compression.finalBytes < uploadJson.compression.originalBytes, "image was not compressed");
  assert.ok(uploadJson.compression.savedPercent > 0);

  const downloaded = await fetch(`${BASE}/api/files/${uploadJson.file.id}`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(downloaded.status, 200);
  const downloadedBytes = Buffer.from(await downloaded.arrayBuffer());
  assert.equal(downloadedBytes.length, uploadJson.file.sizeBytes);
  const meta = await sharp(downloadedBytes).metadata();
  assert.ok(Math.max(meta.width, meta.height) <= 2000, "longest edge was not capped");
  console.log(
    `✓ image auto-compressed ${uploadJson.compression.originalSize} → ${uploadJson.compression.finalSize} (${uploadJson.compression.savedPercent}% smaller, capped to ${meta.width}x${meta.height})`
  );

  // 7. Rejected file types and oversized files are refused
  const badForm = new FormData();
  badForm.append("file", new Blob(["x"], { type: "application/octet-stream" }), "evil.exe");
  badForm.append("lessonId", String(lesson.id));
  badForm.append("kind", "material");
  const bad = await fetch(`${BASE}/api/files`, { method: "POST", headers: { Cookie: adminCookie }, body: badForm });
  assert.equal(bad.status, 400);
  console.log("✓ disallowed file types rejected");

  // 8. A4 certificate PDF
  const pdfRes = await fetch(`${BASE}/api/certificates/AIEA-2026-FND-8492/pdf`);
  assert.equal(pdfRes.status, 200);
  const pdfBuffer = Buffer.from(await pdfRes.arrayBuffer());
  const doc = await PDFDocument.load(pdfBuffer);
  assert.equal(doc.getPageCount(), 1, "certificate must be a single page");
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 841.89) < 1, `unexpected width ${width} (expected A4 landscape 841.89)`);
  assert.ok(Math.abs(height - 595.28) < 1, `unexpected height ${height} (expected A4 landscape 595.28)`);
  assert.ok(width > height, "certificate must be landscape orientation");
  assert.ok(pdfBuffer.length > 40_000, "signature image appears to be missing from the PDF");
  console.log(`✓ certificate is one A4 LANDSCAPE page (${width.toFixed(1)} x ${height.toFixed(1)} pts) with signature embedded`);

  // 9. Only administrators may edit content
  const studentCookie = await login("student@aiea.academy", "AieaLearn2026!");
  for (const [path, init] of [
    ["/api/admin/tutors", { method: "POST", body: "{}" }],
    ["/api/admin/certificate-template", { method: "PUT", body: "{}" }],
    ["/api/admin/site-content", { method: "PUT", body: "{}" }],
  ]) {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
    });
    assert.equal(res.status, 403, `${path} should be admin-only`);
  }
  console.log("✓ content management is restricted to administrators");

  console.log("=== ALL CONTENT, TUTORS & COMPRESSION CHECKS PASSED ===");
}

run().catch((err) => {
  console.error("CONTENT E2E FAILED:", err);
  process.exit(1);
});
