import { expect, test, type Page } from "@playwright/test";
import {
  DEMO_PASSWORD,
  adminClient,
  categoryBySlug,
  createJob,
  createOffer,
  createProvider,
  createUser,
  deleteCategory,
  deleteJob,
  deleteUser,
  rowsFor,
} from "./helpers";

/**
 * The admin decisions and tools that the signed-in suite did not cover:
 * provider review, extra checks, categories, moderation, exports, filters,
 * pilot areas and the analytics switch. Every test creates its own rows and
 * removes them again, so the tests can run in parallel and repeat.
 */
const customerState = "tests/e2e/.auth/customer.json";
const adminState = "tests/e2e/.auth/admin.json";

let sequence = 0;

function unique(prefix: string) {
  sequence += 1;
  return `${prefix} ${Date.now()}-${sequence}`;
}

function uniqueEmail(prefix: string) {
  sequence += 1;
  return `${prefix}.${Date.now()}.${sequence}@example.com`;
}

async function providerRow(userId: string) {
  const { data, error } = await adminClient()
    .from("provider_profiles")
    .select(
      "status, display_name, rejection_reason, needs_more_info_note, reviewed_at, suspended_at",
    )
    .eq("user_id", userId)
    .single();

  if (error) throw new Error(`Could not read provider: ${error.message}`);
  return data;
}

async function jobRow(id: string) {
  const { data, error } = await adminClient()
    .from("job_requests")
    .select("status, removed_reason, removed_at")
    .eq("id", id)
    .single();

  if (error) throw new Error(`Could not read job: ${error.message}`);
  return data;
}

async function offerRow(id: string) {
  const { data, error } = await adminClient()
    .from("provider_offers")
    .select("status, removed_at, removed_by")
    .eq("id", id)
    .single();

  if (error) throw new Error(`Could not read offer: ${error.message}`);
  return data;
}

async function auditActions(entityId: string) {
  const rows = await rowsFor("audit_log", "entity_id", entityId);
  return rows.map((row) => row.action);
}

async function deliveryTemplates(email: string) {
  const rows = await rowsFor("notification_deliveries", "to_email", email);
  return rows.map((row) => row.template);
}

function dashAlert(page: Page, text: string) {
  return page.getByText(text, { exact: true });
}

test.describe("admin provider review", () => {
  test.use({ storageState: adminState });

  test("takes a provider through every decision and shows the review history", async ({
    page,
    browser,
  }) => {
    const name = unique("QA Review");
    const email = uniqueEmail("qa.review");
    const detail = `/admin/providers/`;
    let userId: string | undefined;
    const anon = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const publicPage = await anon.newPage();

    try {
      userId = await createUser(name, email);
      await createProvider({
        userId,
        displayName: name,
        categoryIds: [(await categoryBySlug("furniture-repair")).id],
      });
      const providerId = userId;

      await page.goto(`${detail}${providerId}`);
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await expect(page.getByText("Last reviewed")).toBeVisible();
      await expect(page.getByText("Not reviewed yet")).toBeVisible();
      await expect(page.getByText("No photos uploaded.")).toBeVisible();

      // Ask for more information.
      await page
        .getByLabel("What should they change?")
        .fill("Please add a photo of your workbench and a price note.");
      await page.getByRole("button", { name: "Send request" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?ok=/);
      await expect(dashAlert(page, "More information requested.")).toBeVisible();

      let profile = await providerRow(providerId);
      expect(profile.status).toBe("pending");
      expect(profile.needs_more_info_note).toContain("workbench");
      expect(await auditActions(providerId)).toContain(
        "provider.more_info_requested",
      );

      // Reject it with a reason.
      await page.goto(`${detail}${providerId}`);
      await page
        .locator("#reject-reason")
        .fill("We cannot verify the insurance details you supplied.");
      await page.getByRole("button", { name: "Reject application" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?ok=/);
      await expect(dashAlert(page, "Provider not approved.")).toBeVisible();

      profile = await providerRow(providerId);
      expect(profile.status).toBe("rejected");
      expect(profile.rejection_reason).toContain("insurance");
      expect(await auditActions(providerId)).toContain("provider.rejected");

      // Approve it after the rejection so the review dates are recorded.
      await page.goto(`${detail}${providerId}`);
      await page.getByRole("button", { name: "Approve provider" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?ok=/);
      await expect(dashAlert(page, "Provider approved.")).toBeVisible();

      profile = await providerRow(providerId);
      expect(profile.status).toBe("approved");
      expect(profile.reviewed_at).toBeTruthy();
      expect(await auditActions(providerId)).toContain("provider.approved");

      // The public profile is visible while approved, even to a visitor.
      await publicPage.goto(`/providers/${providerId}`);
      await expect(
        publicPage.getByRole("heading", { level: 1, name }),
      ).toBeVisible();

      // Suspend it and confirm the public profile disappears.
      await page.goto(`${detail}${providerId}`);
      await page.getByRole("button", { name: "Suspend provider" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?ok=/);
      await expect(dashAlert(page, "Provider suspended.")).toBeVisible();

      profile = await providerRow(providerId);
      expect(profile.status).toBe("suspended");
      expect(profile.suspended_at).toBeTruthy();
      expect(await auditActions(providerId)).toContain("provider.suspended");

      await publicPage.goto(`/providers/${providerId}`);
      await expect(
        publicPage.getByRole("heading", { name: "We couldn't find that page." }),
      ).toBeVisible();

      // Reinstate it and confirm it is public again.
      await page.goto(`${detail}${providerId}`);
      await page.getByRole("button", { name: "Reinstate provider" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?ok=/);
      await expect(dashAlert(page, "Provider reinstated.")).toBeVisible();

      profile = await providerRow(providerId);
      expect(profile.status).toBe("approved");
      expect(await auditActions(providerId)).toContain("provider.reinstated");

      await publicPage.goto(`/providers/${providerId}`);
      await expect(
        publicPage.getByRole("heading", { level: 1, name }),
      ).toBeVisible();

      const templates = await deliveryTemplates(email);
      for (const template of [
        "provider.more_info_requested",
        "provider.rejected",
        "provider.approved",
        "provider.suspended",
        "provider.reinstated",
      ]) {
        expect(templates).toContain(template);
      }
    } finally {
      await anon.close();
      if (userId) await deleteUser(userId);
    }
  });

  test("refuses to approve a category that needs extra checks until it is confirmed", async ({
    page,
  }) => {
    const name = unique("QA Extra Checks");
    const email = uniqueEmail("qa.extra.checks");
    let userId: string | undefined;

    try {
      userId = await createUser(name, email);
      await createProvider({
        userId,
        displayName: name,
        categoryIds: [(await categoryBySlug("household-repairs")).id],
      });
      const providerId = userId;

      await page.goto(`/admin/providers/${providerId}`);
      const confirmation = page.getByRole("checkbox", {
        name: /extra evidence required/,
      });
      await expect(confirmation).toBeVisible();

      await page.getByRole("button", { name: "Approve provider" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?error=/);
      await expect(
        dashAlert(
          page,
          "Confirm you have seen the evidence required for this category before approving.",
        ),
      ).toBeVisible();
      expect((await providerRow(providerId)).status).toBe("pending");

      await page.goto(`/admin/providers/${providerId}`);
      await confirmation.check();
      await page.getByRole("button", { name: "Approve provider" }).click();
      await expect(page).toHaveURL(/\/admin\/providers\?ok=/);
      await expect(dashAlert(page, "Provider approved.")).toBeVisible();
      expect((await providerRow(providerId)).status).toBe("approved");
    } finally {
      if (userId) await deleteUser(userId);
    }
  });
});

test.describe("admin categories", () => {
  test.use({ storageState: adminState });

  test("adds, renames and deactivates a category everywhere", async ({
    page,
    browser,
  }) => {
    const name = unique("QA Category");
    const renamed = `${name} renamed`;
    const slug = `qa-category-${Date.now()}`;
    let categoryId: string | undefined;

    try {
      await page.goto("/admin/categories");
      const addForm = page.locator("section", {
        has: page.getByRole("heading", { name: "Add a category" }),
      });
      await addForm.getByLabel("Name").fill(name);
      await addForm.getByLabel("Slug").fill(slug);
      await addForm.getByRole("button", { name: "Add category" }).click();
      await expect(dashAlert(page, "Category saved.")).toBeVisible();

      categoryId = (await categoryBySlug(slug)).id;

      // The new category is offered in public search.
      await page.goto("/search");
      await expect(
        page
          .getByLabel("What do you need help with?")
          .locator("option", { hasText: name }),
      ).toHaveCount(1);

      // And on the post-a-job form.
      const customerContext = await browser.newContext({
        storageState: customerState,
      });
      const customerPage = await customerContext.newPage();
      await customerPage.goto("/post-job");
      await expect(
        customerPage
          .getByLabel("What do you need?")
          .locator("option", { hasText: name }),
      ).toHaveCount(1);
      await customerContext.close();

      // Rename it.
      await page.goto("/admin/categories");
      const article = page.locator("article", { hasText: slug });
      await article.getByText("Edit category").click();
      await article.getByLabel("Name").fill(renamed);
      await article.getByRole("button", { name: "Save changes" }).click();
      await expect(dashAlert(page, "Category saved.")).toBeVisible();
      await expect(page.locator("article", { hasText: slug })).toContainText(
        renamed,
      );

      // Deactivate it and confirm it leaves the public dropdown.
      const renamedArticle = page.locator("article", { hasText: slug });
      await renamedArticle.getByRole("button", { name: "Deactivate" }).click();
      await expect(dashAlert(page, "Category deactivated.")).toBeVisible();
      await expect(
        page.locator("article", { hasText: slug }).getByText("Inactive"),
      ).toBeVisible();

      await page.goto("/search");
      await expect(
        page
          .getByLabel("What do you need help with?")
          .locator("option", { hasText: renamed }),
      ).toHaveCount(0);
    } finally {
      if (categoryId) await deleteCategory(categoryId);
    }
  });
});

test.describe("admin moderation", () => {
  test.use({ storageState: adminState });

  test("removes a job with a reason and tells the customer", async ({ page }) => {
    const title = unique("QA Remove job");
    const reason = "This job was posted twice by mistake.";
    const customerEmail = uniqueEmail("qa.job.customer");
    let customerId: string | undefined;

    try {
      customerId = await createUser("QA Job Customer", customerEmail);
      const jobId = await createJob({
        customerId,
        categoryId: (await categoryBySlug("furniture-repair")).id,
        title,
        description:
          "A dining chair with a loose leg that needs re-gluing and a small repair.",
        postcode: "G12 8QQ",
        district: "G12",
      });

      await page.goto(`/admin/jobs?q=${encodeURIComponent(title)}`);
      const article = page.locator("article", { hasText: title });
      await article.getByText("Remove this job").click();
      await article.locator(`#remove-${jobId}`).fill(reason);
      await article.getByRole("button", { name: "Remove job" }).click();

      await expect(page).toHaveURL(/\/admin\/jobs\?ok=/);
      await expect(dashAlert(page, "Job removed.")).toBeVisible();

      const job = await jobRow(jobId);
      expect(job.status).toBe("removed");
      expect(job.removed_reason).toBe(reason);
      expect(job.removed_at).toBeTruthy();
      expect(await auditActions(jobId)).toContain("job.removed");

      const notifications = await rowsFor("notifications", "user_id", customerId);
      expect(
        notifications.some(
          (row) => row.type === "job.removed" && row.body.includes(title),
        ),
      ).toBe(true);
      expect(await deliveryTemplates(customerEmail)).toContain("job.removed");
    } finally {
      if (customerId) await deleteUser(customerId);
    }
  });

  test("removes an offer and records who did it", async ({ page }) => {
    const title = unique("QA Remove offer job");
    const message = unique("QA offer to remove");
    const customerEmail = uniqueEmail("qa.offer.customer");
    const providerEmail = uniqueEmail("qa.offer.provider");
    let customerId: string | undefined;
    let providerId: string | undefined;

    try {
      customerId = await createUser("QA Offer Customer", customerEmail);
      providerId = await createUser("QA Offer Provider", providerEmail);
      await createProvider({
        userId: providerId,
        displayName: unique("QA Offer Provider"),
        categoryIds: [(await categoryBySlug("furniture-repair")).id],
        status: "approved",
      });

      const jobId = await createJob({
        customerId,
        categoryId: (await categoryBySlug("furniture-repair")).id,
        title,
        description:
          "A small wooden shelf that needs a bracket replacing and a fresh coat of wax.",
        postcode: "G12 8QQ",
        district: "G12",
      });

      const offerId = await createOffer({
        jobId,
        providerId,
        message,
        pricePence: 3000,
      });

      await page.goto(`/admin/offers?q=${encodeURIComponent(message)}`);
      const article = page.locator("article", { hasText: message });
      await article.getByText("Remove this offer").click();
      await article
        .locator(`#remove-offer-${offerId}`)
        .fill("The provider asked us to remove this offer.");
      await article.getByRole("button", { name: "Withdraw offer" }).click();

      await expect(page).toHaveURL(/\/admin\/offers\?ok=/);
      await expect(dashAlert(page, "Offer removed.")).toBeVisible();

      const offer = await offerRow(offerId);
      expect(offer.status).toBe("withdrawn");
      expect(offer.removed_at).toBeTruthy();
      expect(offer.removed_by).toBeTruthy();
      expect(await auditActions(offerId)).toContain("offer.removed");
    } finally {
      if (customerId) await deleteUser(customerId);
      if (providerId) await deleteUser(providerId);
    }
  });
});

test.describe("admin exports", () => {
  test.use({ storageState: adminState });

  test("downloads every CSV export with its expected header", async ({ page }) => {
    const exports = [
      {
        type: "providers",
        header:
          '"user_id","display_name","account_name","status","provider_type","pilot_areas","services","created_at"',
      },
      {
        type: "jobs",
        header:
          '"id","title","customer","status","category","district","postcode","offers","created_at","removed_reason"',
      },
      {
        type: "offers",
        header: '"id","job","provider","status","price_pence","timeframe","created_at"',
      },
      {
        type: "waitlist",
        header:
          '"email","postcode","district","service_wanted","created_at"',
      },
    ];

    for (const item of exports) {
      const response = await page.request.get(
        `/api/admin/export/${item.type}`,
      );
      expect(response.status(), item.type).toBe(200);
      expect(response.headers()["content-type"], item.type).toContain("text/csv");
      expect(response.headers()["content-disposition"], item.type).toContain(
        `.csv`,
      );

      const csv = await response.text();
      expect(csv.split("\r\n")[0], item.type).toBe(item.header);
    }

    expect(
      (await page.request.get("/api/admin/export/unknown")).status(),
    ).toBe(404);
  });
});

test.describe("admin overview and filters", () => {
  test.use({ storageState: adminState });

  test("shows counts and filters providers by status and service together", async ({
    page,
  }) => {
    const household = await categoryBySlug("household-repairs");
    const clothing = await categoryBySlug("clothing-alterations");
    const householdName = unique("QA Household");
    const clothingName = unique("QA Clothing");
    let householdUser: string | undefined;
    let clothingUser: string | undefined;

    try {
      householdUser = await createUser(
        householdName,
        uniqueEmail("qa.household"),
      );
      clothingUser = await createUser(clothingName, uniqueEmail("qa.clothing"));

      await createProvider({
        userId: householdUser,
        displayName: householdName,
        categoryIds: [household.id],
      });
      await createProvider({
        userId: clothingUser,
        displayName: clothingName,
        categoryIds: [clothing.id],
      });

      await page.goto("/admin");
      const labels = await page.locator(".dash-kpi-label").allTextContents();
      expect(labels).toEqual(
        expect.arrayContaining([
          "Pending providers",
          "Approved providers",
          "Jobs taking offers",
          "Closed jobs",
          "Offers",
          "Open reports",
        ]),
      );
      const values = await page.locator(".dash-kpi-value").allTextContents();
      expect(values.length).toBe(6);
      for (const value of values) expect(value).toMatch(/^\d+$/);

      await page.goto(
        `/admin/providers?status=pending&category=${household.id}`,
      );
      await expect(
        page.locator("article", { hasText: householdName }),
      ).toBeVisible();
      await expect(
        page.locator("article", { hasText: clothingName }),
      ).toHaveCount(0);

      await page.goto(
        `/admin/providers?status=approved&category=${household.id}`,
      );
      await expect(
        page.locator("article", { hasText: householdName }),
      ).toHaveCount(0);
    } finally {
      if (householdUser) await deleteUser(householdUser);
      if (clothingUser) await deleteUser(clothingUser);
    }
  });
});

test.describe("admin pilot area", () => {
  test.use({ storageState: adminState });

  test("adds and disables a district, and jobs there are refused", async ({
    page,
    browser,
  }) => {
    const district = "EH1";
    const junk = adminClient()
      .from("locations")
      .delete()
      .eq("postcode_district", district);

    try {
      await junk;

      await page.goto("/admin/pilot-area");
      const addForm = page.locator("section", {
        has: page.getByRole("heading", { name: "Add a district" }),
      });
      await addForm.getByLabel("Postcode district").fill(district);
      await addForm.getByLabel("Area name").fill("QA Edinburgh");
      await addForm.getByRole("button", { name: "Add district" }).click();
      await expect(dashAlert(page, "Pilot area saved.")).toBeVisible();

      const article = page.locator("article", { hasText: district });
      await expect(article.getByText("Enabled", { exact: true })).toBeVisible();
      await article.getByRole("button", { name: "Disable" }).click();
      await expect(dashAlert(page, "District disabled.")).toBeVisible();
      await expect(article.getByText("Disabled", { exact: true })).toBeVisible();

      const { data: location } = await adminClient()
        .from("locations")
        .select("is_enabled")
        .eq("postcode_district", district)
        .single();
      expect(location?.is_enabled).toBe(false);

      // The audit trail keeps the district's text key now that entity_id is
      // text. Before the migration this insert failed silently.
      expect(await auditActions(district)).toContain("district.created");

      // A customer cannot post a job in a disabled district.
      const customerContext = await browser.newContext({
        storageState: customerState,
      });
      const customerPage = await customerContext.newPage();
      await customerPage.goto("/post-job");
      await customerPage
        .getByLabel("What do you need?")
        .selectOption({ label: "Furniture repair and refurbishment" });
      await customerPage
        .getByLabel("Job title")
        .fill(unique("QA outside pilot"));
      await customerPage
        .getByLabel("Describe the job")
        .fill("A dining chair with a loose leg that needs re-gluing and repair.");
      await customerPage.getByLabel("Postcode").fill("EH1 1AA");
      await customerPage.getByRole("button", { name: "Post job" }).click();
      await expect(
        customerPage.getByText(/We're not in EH1 yet/),
      ).toBeVisible();
      await expect(customerPage).toHaveURL(/\/post-job$/);
      await customerContext.close();
    } finally {
      await adminClient()
        .from("locations")
        .delete()
        .eq("postcode_district", district);
    }
  });
});

test.describe("admin analytics", () => {
  test.use({ storageState: adminState });

  test("records page views, searches, job posts and applications", async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    const customerContext = await browser.newContext({
      storageState: customerState,
    });
    const customerPage = await customerContext.newPage();
    const applicantName = unique("QA Analytics Applicant");
    const applicantEmail = uniqueEmail("qa.analytics.applicant");
    let applicantId: string | undefined;
    let applicantContext: Awaited<ReturnType<typeof browser.newContext>> | undefined;
    let jobId: string | undefined;

    try {
      // A clean window makes the assertions independent of earlier runs.
      await adminClient()
        .from("analytics_events")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      await page.goto("/admin/settings");
      const analyticsForm = page.locator("form", {
        has: page.locator("#setting-analytics_provider"),
      });
      await page.getByLabel("Analytics").selectOption("first-party");
      await analyticsForm.getByRole("button", { name: "Save analytics" }).click();
      await expect(dashAlert(page, "Analytics saved.")).toBeVisible();

      // Settings use their text key as the audit entity id.
      expect(await auditActions("analytics_provider")).toContain(
        "setting.updated",
      );

      // A fresh sessionStorage means the collector asks again and sees "on".
      const pageViewPost = customerPage.waitForResponse(
        (response) =>
          response.url().includes("/api/analytics") &&
          response.request().method() === "POST",
      );
      await customerPage.goto("/");
      await pageViewPost;

      const searchPost = customerPage.waitForResponse(
        (response) =>
          response.url().includes("/api/analytics") &&
          response.request().method() === "POST",
      );
      await customerPage.goto(
        "/search?service=furniture-repair&postcode=G12%208QQ",
      );
      await searchPost;

      await customerPage.goto("/post-job");
      await customerPage
        .getByLabel("What do you need?")
        .selectOption({ label: "Furniture repair and refurbishment" });
      await customerPage
        .getByLabel("Job title")
        .fill(unique("QA analytics job"));
      await customerPage
        .getByLabel("Describe the job")
        .fill("A dining chair with a loose leg that needs re-gluing and repair.");
      await customerPage.getByLabel("Postcode").fill("G12 8QQ");
      await customerPage.getByRole("button", { name: "Post job" }).click();
      await expect(customerPage).toHaveURL(/\/jobs\/[0-9a-f-]+\?created=1/);
      jobId = new URL(customerPage.url()).pathname.split("/").pop()!;

      // A real application records the provider event on the server.
      applicantId = await createUser(applicantName, applicantEmail);
      applicantContext = await browser.newContext({
        storageState: { cookies: [], origins: [] },
      });
      const applicantPage = await applicantContext.newPage();
      await applicantPage.goto("/login");
      await applicantPage.getByLabel("Email").fill(applicantEmail);
      await applicantPage.getByLabel("Password").fill(DEMO_PASSWORD);
      await applicantPage.getByRole("button", { name: "Log in" }).click();
      await applicantPage.waitForURL((url) => !url.pathname.startsWith("/login"));

      await applicantPage.goto("/provide/apply");
      await applicantPage.getByLabel("I am a").selectOption("individual");
      await applicantPage.getByLabel("Name customers will see").fill(applicantName);
      await applicantPage
        .getByLabel("About your work")
        .fill("I repair and refinish wooden furniture carefully and reliably.");
      await applicantPage.getByRole("button", { name: "Continue" }).click();
      await applicantPage
        .getByLabel("Furniture repair and refurbishment")
        .check();
      await applicantPage.getByLabel(/^G12 —/).check();
      await applicantPage.getByRole("button", { name: "Continue" }).click();
      await applicantPage
        .locator('input[type="file"][name="photos"]')
        .setInputFiles({
        name: "work.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
          "base64",
        ),
      });
      await applicantPage.getByRole("button", { name: "Continue" }).click();
      await applicantPage
        .getByLabel(/I confirm this application is accurate/)
        .check();
      await applicantPage
        .getByRole("button", { name: "Send application" })
        .click();
      await expect(applicantPage).toHaveURL(/\/account\?applied=1/);
      await applicantContext.close();
      applicantContext = undefined;

      await page.goto("/admin/analytics");
      await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();
      await expect(page.getByText("Analytics are off.")).toHaveCount(0);

      const total = page.locator(".dash-stat", { hasText: "Total events" });
      const totalValue = Number(await total.locator("strong").textContent());
      expect(totalValue).toBeGreaterThanOrEqual(4);

      await expect(page.getByText("/post-job").first()).toBeVisible();
      await expect(page.getByText("/provide/apply").first()).toBeVisible();
      await expect(page.getByText("/search").first()).toBeVisible();
    } finally {
      if (applicantContext) await applicantContext.close();
      if (jobId) await deleteJob(jobId);
      if (applicantId) {
        const photos = await rowsFor("provider_photos", "provider_id", applicantId);
        if (photos.length > 0) {
          await adminClient()
            .storage.from("provider-photos")
            .remove(photos.map((photo) => photo.storage_path));
        }
        await deleteUser(applicantId);
      }
      await customerContext.close();
      await adminClient()
        .from("site_settings")
        .upsert({ key: "analytics_provider", value: "off" });
    }
  });
});
