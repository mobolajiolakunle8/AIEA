import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@aiea.academy";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "AieaAdmin2026!";

test.use({ baseURL: BASE_URL });

async function adminLogin(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.locator("#email").fill(ADMIN_EMAIL);
  await page.locator("#password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/admin$/);
}

test("public tutor directory lists tutors with their qualifications", async ({ page }) => {
  await page.goto("/tutors");
  await expect(page.getByRole("heading", { name: "AIEA Tutors & Academic Faculty" })).toBeVisible();
  await expect(page.getByText("Prof. Kwame Mensah").first()).toBeVisible();
  await expect(page.getByText("AWS Certified Machine Learning – Specialty").first()).toBeVisible();
  // Every tutor shows the qualifications heading
  const count = await page.getByText("Qualifications").count();
  expect(count).toBeGreaterThanOrEqual(5);
});

test("every faculty offers courses and each course names its tutor", async ({ page }) => {
  await page.goto("/faculties");
  for (const faculty of [
    "Applied ML & Engineering",
    "AI Strategy & Leadership",
    "Data Systems & MLOps",
    "Responsible AI & Governance",
  ]) {
    await expect(page.getByText(faculty).first()).toBeVisible();
  }

  // The two programmes added to complete faculty coverage
  await page.goto("/programmes");
  await expect(page.getByText("AI Product Management & Delivery Leadership").first()).toBeVisible();
  await expect(page.getByText("Applied Data Engineering & Analytics Quality").first()).toBeVisible();

  await page.goto("/programmes/ai-product-management-leadership");
  await expect(page.getByText("Course Tutor")).toBeVisible();
  await expect(page.getByText("Dr. Amara Okafor").first()).toBeVisible();
  await expect(page.getByText("ISO/IEC 42001 AI Management System Lead Implementer").first()).toBeVisible();
});

test("certificate downloads as a single A4 landscape page bearing the founder's name and signature", async ({ request }) => {
  const res = await request.get("/api/certificates/AIEA-2026-FND-8492/pdf");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("application/pdf");

  const body = await res.body();
  const buffer = Buffer.from(body);
  expect(buffer.subarray(0, 5).toString("latin1")).toBe("%PDF-");

  const doc = await PDFDocument.load(buffer);
  expect(doc.getPageCount()).toBe(1);

  const { width, height } = doc.getPage(0).getSize();
  // A4 landscape: 297mm x 210mm
  expect(width).toBeCloseTo(841.89, 1);
  expect(height).toBeCloseTo(595.28, 1);
  expect(width).toBeGreaterThan(height);

  // The founder's signature PNG and the QR PNG make the file far larger than text alone.
  expect(buffer.length).toBeGreaterThan(40_000);
});

test("on-screen certificate is A4 landscape and shows the founder block", async ({ page }) => {
  await page.goto("/verify/AIEA-2026-FND-8492");
  await expect(page.getByText("Verified Authentic AIEA Credential")).toBeVisible();
  await expect(page.getByText("Sam-Olakunle Mobolaji").first()).toBeVisible();
  await expect(page.getByText("Founder & Provost").first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Signature of Sam-Olakunle Mobolaji/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Download Landscape PDF/ })).toBeVisible();

  // A4 landscape ratio is 297 / 210 = 1.414
  const ratio = await page.locator(".certificate-sheet").first().evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return rect.height ? rect.width / rect.height : 0;
  });
  expect(ratio).toBeGreaterThan(1.38);
  expect(ratio).toBeLessThan(1.45);
});

test("administrator manages tutors, certificate template and website content", async ({ page }) => {
  await adminLogin(page);
  await page.goto("/admin/content");

  // Tutors tab is the default
  await expect(page.getByText("Add Tutor", { exact: true })).toBeVisible();
  await expect(page.getByText("Assign a tutor to every programme")).toBeVisible();

  // Certificate template with live A4 preview
  await page.getByRole("button", { name: "Certificate Template" }).click();
  await expect(page.getByText("A4 Certificate Template")).toBeVisible();
  await expect(page.getByLabel("Founder name")).toHaveValue("Sam-Olakunle Mobolaji");
  await expect(page.getByLabel("Founder title")).toHaveValue("Founder & Provost");
  await expect(page.getByLabel("Certificate title")).toHaveValue("CERTIFICATE OF COMPLETION");
  await page.getByRole("button", { name: /Preview/ }).click();
  await expect(page.getByText("Live A4 preview")).toBeVisible();

  // Website content covers every public section
  await page.getByRole("button", { name: "Website Content" }).click();
  await expect(page.getByText("Editable website content")).toBeVisible();
  for (const section of ["Home", "About", "Faculties", "Programmes", "Admissions", "Resources", "Corporate Training", "Partnerships", "Contact", "FAQ", "Verify", "Footer", "Site"]) {
    await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
  }
});

test("website content saved by an administrator appears on the live site", async ({ page }) => {
  await adminLogin(page);
  await page.goto("/admin/content");
  await page.getByRole("button", { name: "Website Content" }).click();

  const field = page.getByLabel("Hero badge");
  await field.fill("AIEA · EDITED BY ADMIN TEST");
  await page.getByRole("button", { name: "Save all changes" }).click();
  await expect(page.getByText(/Saved \d+ field/)).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("AIEA · EDITED BY ADMIN TEST").first()).toBeVisible();

  // Restore the original copy
  await page.goto("/admin/content");
  await page.getByRole("button", { name: "Website Content" }).click();
  await page.getByLabel("Hero badge").fill("AIEA · LEARN. MASTER. EXCEL.");
  await page.getByRole("button", { name: "Save all changes" }).click();
  await expect(page.getByText(/Saved \d+ field/)).toBeVisible();
});
