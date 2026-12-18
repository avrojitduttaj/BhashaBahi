import { expect, test } from "@playwright/test";

test.describe("BhashaBahi End-to-End Workflows & Two-Shop Isolation", () => {
  test("login, record sale, verify persistence, record repayment, and verify Shop B isolation", async ({
    page,
  }) => {
    // 1. Open login page and sign in to Shop A using email/password
    await page.goto("/login");
    await page.getByLabel("Shopkeeper Email").fill("ramesh@sharmakirana.demo");
    await page.getByLabel("Password").fill("demo-ramesh-2026");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page.getByRole("heading", { name: "Today's Hisaab" })).toBeVisible();
    await expect(page.getByText("Sharma Kirana Store").first()).toBeVisible();

    // 2. Navigate to Voice Counter and run sample sale
    await page.getByRole("link", { name: /Voice Counter|Record a Sale/i }).first().click();
    await expect(page.getByRole("heading", { name: "Your shop runs on conversation." })).toBeVisible();
    await page.getByRole("button", { name: /Record a sale/i }).click();
    await expect(page.getByRole("heading", { name: "BhashaBahi Voice Assistant" })).toBeVisible();

    const sampleUtterance =
      "Ravi ko do atta packet diye, dono ka total 120 rupaye. Ek oil 180 rupaye ka diya. Ravi ne 100 cash diya, baaki udhaar.";
    const textarea = page.locator("textarea");
    await textarea.fill(sampleUtterance);

    await page.getByRole("button", { name: /Understand/i }).click();

    // 3. Review proposed bill (₹300 total, ₹100 cash, ₹200 udhaar) and confirm
    await expect(page.getByText("₹300").first()).toBeVisible();
    await expect(page.getByText("₹100").first()).toBeVisible();
    await expect(page.getByText("₹200").first()).toBeVisible();

    await page.getByRole("button", { name: /Confirm/i }).click();
    await expect(page.getByText("Saved Successfully")).toBeVisible();

    // 4. Navigate to Customers / Khata and verify Ravi's dues, then record ₹50 repayment
    await page.getByRole("link", { name: /Customers|Khata/i }).first().click();
    await expect(page.getByRole("heading", { name: "Customers / Khata" })).toBeVisible();
    await expect(page.getByText("Ravi")).toBeVisible();

    const raviCard = page.locator("div", { hasText: "Ravi" }).filter({ hasText: "Khata & Repay" }).first();
    await raviCard.getByRole("button", { name: "Khata & Repay" }).click();
    await page.getByLabel("Repayment amount for Ravi").fill("50");
    await page.getByRole("button", { name: "Record Repayment" }).click();
    await expect(page.getByText(/Repayment of ₹50 recorded/i)).toBeVisible();

    // 5. Navigate to Transactions and reload to verify persistence
    await page.getByRole("link", { name: /Transactions|History/i }).first().click();
    await expect(page.getByRole("heading", { name: "Transactions" })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Ravi").first()).toBeVisible();

    // 6. Sign out and sign into Shop B; verify Shop A's Ravi & Atta are NOT visible
    await page.getByRole("link", { name: "Settings" }).first().click();
    await page.getByRole("button", { name: "Sign Out" }).click();

    await page.getByLabel("Shopkeeper Email").fill("anita@guptaprovision.demo");
    await page.getByLabel("Password").fill("demo-anita-2026");
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page.getByText("Gupta Provision Store").first()).toBeVisible();
    await page.getByRole("link", { name: /Customers|Khata/i }).first().click();
    await expect(page.getByText("Amit")).toBeVisible();
    await expect(page.getByText("Ravi")).toHaveCount(0);
  });
});
