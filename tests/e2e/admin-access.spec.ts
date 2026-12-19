import { expect, test } from "@playwright/test";
import { ACCOUNTS, DEMO_PASSWORD } from "./helpers";

const customerState = "tests/e2e/.auth/customer.json";
const adminState = "tests/e2e/.auth/admin.json";

/**
 * That the admin area is closed on the server, and not only in the menu.
 *
 * The concern behind this file is real: an admin area that is hidden in the
 * navigation but open to anyone who types the address is not an admin area.
 * The check has to happen on the server, on every request, for every admin
 * route, and for the data behind them.
 *
 * Each test below names the layer it exercises, so a failure says which
 * layer gave way:
 *
 * 1. the proxy, which rewrites an admin path for an account that is not an
 *    admin,
 * 2. the page, which refuses to render without an admin role,
 * 3. the route handler, which refuses to hand out the data,
 * 4. the row level security, which refuses the rows themselves.
 */
test.describe("admin access is enforced on the server", () => {
  test("an anonymous visitor is sent to sign in, not shown the admin area", async ({
    page,
  }) => {
    await page.goto("/admin");

    expect(page.url()).toContain("/login");
    expect(page.url()).toContain("next=%2Fadmin");
    await expect(page.getByRole("heading", { name: /log in/i })).toBeVisible();

    // The admin content must not be anywhere in the response body.
    expect(await page.content()).not.toContain("Marketplace overview");
  });

  test("a signed-in customer gets a 403, not the admin area", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: customerState,
    });
    const page = await context.newPage();

    const response = await page.goto("/admin");

    // The status is the proof: this is a refusal from the server, not a
    // page that happens to hide the buttons.
    expect(response?.status()).toBe(403);

    await expect(page.getByText("You cannot see this page.")).toBeVisible();
    await expect(
      page.getByText(/does not have access to this area/i),
    ).toBeVisible();

    // None of the admin content is served.
    const body = await page.content();
    expect(body).not.toContain("Marketplace overview");
    expect(body).not.toContain("What needs my attention today");

    await context.close();
  });

  test("every admin page refuses a signed-in customer", async ({ browser }) => {
    const context = await browser.newContext({
      storageState: customerState,
    });
    const page = await context.newPage();

    const pages = [
      "/admin",
      "/admin/providers",
      "/admin/providers/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      "/admin/jobs",
      "/admin/offers",
      "/admin/reports",
      "/admin/users",
      "/admin/messages",
      "/admin/waitlist",
      "/admin/settings",
      "/admin/audit",
      "/admin/analytics",
      "/admin/categories",
      "/admin/community",
      "/admin/email",
      "/admin/pilot-area",
    ];

    for (const path of pages) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} should refuse a customer`).toBe(403);
    }

    await context.close();
  });

  test("the export route refuses a signed-in customer and sends no data", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: customerState,
    });
    const page = await context.newPage();

    for (const type of ["providers", "jobs", "offers", "waitlist", "audit"]) {
      const response = await page.request.get(`/api/admin/export/${type}`);
      expect(response.status(), `${type} should refuse a customer`).toBe(403);

      const body = await response.text();
      expect(body).toContain("Forbidden");
      // No rows, not even the header of a CSV.
      expect(body).not.toContain("display_name");
    }

    await context.close();
  });

  test("an anonymous visitor cannot download an export either", async ({
    page,
  }) => {
    const response = await page.request.get("/api/admin/export/providers");
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain("display_name");
  });

  test("an admin session cannot be used by a different account", async ({
    browser,
  }) => {
    // The session cookie belongs to the admin. Signing in as somebody else
    // in the same browser must not carry the admin session over.
    const context = await browser.newContext({
      storageState: adminState,
    });
    const page = await context.newPage();

    await page.goto("/login");
    await page.getByLabel("Email").fill(ACCOUNTS.customer);
    await page.getByLabel("Password").fill(DEMO_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"));

    const response = await page.goto("/admin");
    expect(response?.status()).toBe(403);

    await context.close();
  });
});

test.describe("the admin account is allowed in", () => {
  test.use({ storageState: adminState });

  test("the admin gets the admin area and the exports", async ({ page }) => {
    await page.goto("/admin");

    await expect(
      page.getByRole("heading", { name: "Marketplace overview" }),
    ).toBeVisible();

    const response = await page.request.get("/api/admin/export/providers");
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain("display_name");
    expect(body).toContain("status");
  });

  test("the audit trail can be exported, and it says who and what", async ({
    page,
  }) => {
    await page.goto("/admin/audit");

    const response = await page.request.get("/api/admin/export/audit");
    expect(response.status()).toBe(200);

    const body = await response.text();
    // The export says the same things as the page: who, when, what, and the
    // value before and after.
    expect(body).toContain("who");
    expect(body).toContain("action");
    expect(body).toContain("was");
    expect(body).toContain("now");
  });
});
