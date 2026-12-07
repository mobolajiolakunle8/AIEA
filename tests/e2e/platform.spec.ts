import { test, expect } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@aiea.academy";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "AieaAdmin2026!";

test.use({ baseURL: BASE_URL });

test("login page shows no instant role-based access panel", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("Demo Portal Accounts")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign In" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();
});

test("administrator signs in through the form and reaches the operations console", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill(ADMIN_EMAIL);
  await page.locator("#password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/admin$/);
  await expect(page.getByText("Admin Operations Portal")).toBeVisible();

  await page.goto("/admin/ops");
  await expect(page.getByRole("button", { name: "Analytics" })).toBeVisible();
  await page.getByRole("button", { name: "Audit, Email & Jobs" }).click();
  await expect(page.getByText("Audit trail")).toBeVisible();
});

test("forgot-password flow starts with an email request", async ({ page }) => {
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByPlaceholder("you@domain.com").fill("someone@example.org");
  await page.getByRole("button", { name: "Send Reset Code" }).click();
  await expect(page.getByPlaceholder("6-digit code")).toBeVisible();
});

test("programme catalogue search filters by keyword", async ({ page }) => {
  await page.goto("/programmes");
  const search = page.getByPlaceholder(/Search programmes/);
  await search.fill("MLOps");
  await expect(page.getByText("Production Data Engineering & Enterprise MLOps").first()).toBeVisible();
  await expect(page.getByText("Executive Certificate in AI Strategy")).toHaveCount(0);
});

test("mobile navigation drawer opens and exposes programme links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await expect(page.getByRole("link", { name: "Programmes" }).first()).toBeVisible();
});

test("public certificate verification shows a verified credential", async ({ page }) => {
  await page.goto("/verify/AIEA-2026-FND-8492");
  await expect(page.getByText("Verified Authentic AIEA Credential")).toBeVisible();
  await expect(page.getByRole("link", { name: /Add to LinkedIn/ })).toHaveCount(1);
});
