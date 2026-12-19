import { expect, test, type Page } from "@playwright/test";
import {
  DEMO_PASSWORD,
  adminClient,
  categoryBySlug,
  createJob,
  createOffer,
  createProvider,
  createUser,
  deleteUser,
  rowsFor,
} from "./helpers";

/**
 * The signed-in account flows: contact details, the password, posting and
 * editing a job, the offer lifecycle, notifications, and the provider
 * application.
 *
 * Every test creates its own users and rows and removes them again, so the
 * suite can run in parallel and repeat without touching the demo data.
 */
let sequence = 0;

function unique(prefix: string) {
  sequence += 1;
  return `${prefix} ${Date.now()}-${sequence}`;
}

function uniqueEmail(prefix: string) {
  sequence += 1;
  return `${prefix}.${Date.now()}.${sequence}@example.com`;
}

/** Signs in through the login form so the session comes from the real flow. */
async function signIn(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

async function profileRow(userId: string) {
  const rows = await rowsFor("profiles", "id", userId);
  expect(rows).toHaveLength(1);
  return rows[0] as Record<string, unknown>;
}

async function providerRow(userId: string) {
  const rows = await rowsFor("provider_profiles", "user_id", userId);
  expect(rows).toHaveLength(1);
  return rows[0] as Record<string, unknown>;
}

test.describe("account details", () => {
  test("saves the phone number, keeps the name and records it", async ({
    page,
  }) => {
    const email = uniqueEmail("qa.account");
    const userId = await createUser("QA Account", email);

    try {
      await signIn(page, email);
      await page.goto("/account");

      // The name comes from the sign-in provider and cannot be edited here.
      await expect(page.getByLabel("Your name")).toHaveAttribute("readonly", "");
      await expect(page.getByLabel("Your name")).toHaveValue("QA Account");

      await page.getByLabel("Phone").fill("07700 900123");
      await page.getByRole("button", { name: "Save details" }).click();
      await expect(page.getByText("Your details are saved.")).toBeVisible();

      await expect
        .poll(async () => (await profileRow(userId)).phone)
        .toBe("07700 900123");

      // Saving the phone must not change the name.
      expect((await profileRow(userId)).full_name).toBe("QA Account");
    } finally {
      await deleteUser(userId);
    }
  });

  test("changes the password, signs out and signs in with the new one", async ({
    page,
  }) => {
    const email = uniqueEmail("qa.password");
    const userId = await createUser("QA Password", email);
    const newPassword = "brandnewpassword123";

    try {
      await signIn(page, email);
      await page.goto("/account");

      await page.getByLabel("New password", { exact: true }).fill(newPassword);
      await page.getByLabel("Confirm new password").fill(newPassword);
      await page.getByRole("button", { name: "Update password" }).click();
      await expect(page.getByText("Your password is updated.")).toBeVisible();

      // The header sign-out button, not the one on the account page.
      await page
        .getByRole("banner")
        .getByRole("button", { name: "Sign out" })
        .click();
      await expect(page).toHaveURL(/\/$/);

      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(DEMO_PASSWORD);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(
        page.getByText("Email or password is incorrect."),
      ).toBeVisible();

      await page.getByLabel("Password").fill(newPassword);
      await page.getByRole("button", { name: "Log in" }).click();
      await page.waitForURL((url) => !url.pathname.startsWith("/login"));
      await expect(page).toHaveURL(/\/jobs/);
    } finally {
      await deleteUser(userId);
    }
  });
});

test.describe("customer jobs", () => {
  test("posts a job, edits the details and closes it", async ({ page }) => {
    const email = uniqueEmail("qa.job");
    const userId = await createUser("QA Job Customer", email);
    const title = unique("QA posted job");
    const editedTitle = unique("QA edited job");

    try {
      await signIn(page, email);
      await page.goto("/post-job");

      await page
        .getByLabel("What do you need?")
        .selectOption({ label: "Furniture repair and refurbishment" });
      await page.getByLabel("Job title").fill(title);
      await page
        .getByLabel("Describe the job")
        .fill("A dining chair has a loose leg that needs re-gluing.");
      await page.getByLabel("Postcode").fill("G12 8QQ");
      await page.getByRole("button", { name: "Post job" }).click();

      await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]+\?created=1/);
      const jobId = new URL(page.url()).pathname.split("/").pop()!;

      await expect.poll(async () => {
        const rows = await rowsFor("job_requests", "id", jobId);
        return rows[0]?.title;
      }).toBe(title);

      // Edit the job while it is open.
      await page.getByText("Edit job details").click();
      await page.getByLabel("Job title").fill(editedTitle);
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page.getByText("Your job is saved.")).toBeVisible();

      await expect
        .poll(async () => {
          const rows = await rowsFor("job_requests", "id", jobId);
          return rows[0]?.title;
        })
        .toBe(editedTitle);

      // Closing it asks for confirmation and records the close. The close
      // form sits inside a disclosure, so it is opened first.
      page.once("dialog", (dialog) => dialog.accept());
      await page.locator("summary").filter({ hasText: "Close job" }).click();
      await page.getByRole("button", { name: "Close job" }).click();

      await expect.poll(async () => {
        const rows = await rowsFor("job_requests", "id", jobId);
        return rows[0]?.status;
      }).toBe("closed");

      const [job] = await rowsFor("job_requests", "id", jobId);
      expect(job.cancelled_at).not.toBeNull();
      await expect(page.getByText("Closed", { exact: true }).first()).toBeVisible();
    } finally {
      await deleteUser(userId);
    }
  });
});

test.describe("provider offers", () => {
  test("refuses a short message, then sends, edits and withdraws an offer", async ({
    page,
  }) => {
    const customerEmail = uniqueEmail("qa.offer.customer");
    const providerEmail = uniqueEmail("qa.offer.provider");
    const customerId = await createUser("QA Offer Customer", customerEmail);
    const providerId = await createUser("QA Offer Provider", providerEmail);
    const category = await categoryBySlug("furniture-repair");

    await createProvider({
      userId: providerId,
      displayName: unique("QA Offer Provider"),
      categoryIds: [category.id],
      districts: ["G12"],
      status: "approved",
    });

    const jobId = await createJob({
      customerId,
      categoryId: category.id,
      title: unique("QA offer job"),
      description: "A chair with a loose leg that needs re-gluing.",
      postcode: "G12 8QQ",
      district: "G12",
    });

    try {
      await signIn(page, providerEmail);
      await page.goto(`/jobs/${jobId}`);

      // A message under 20 characters is refused on the server.
      await page.getByLabel("Your message").fill("Too short");
      await page.getByLabel("Indicative price in pounds").fill("45");
      await page.getByRole("button", { name: "Send offer" }).click();
      await expect(
        page.getByText("Write at least 20 characters about how you can help."),
      ).toBeVisible();
      expect(await rowsFor("provider_offers", "job_id", jobId)).toHaveLength(0);

      // A complete offer is sent and stored. The form resets after the
      // refusal, so every field is filled again.
      await page
        .getByLabel("Your message")
        .fill("I can re-glue the chair and test it for you this weekend.");
      await page.getByLabel("Indicative price in pounds").fill("45");
      await page.getByLabel("When could you do it?").fill("This weekend");
      await page.getByRole("button", { name: "Send offer" }).click();
      await expect(page).toHaveURL(new RegExp(`/jobs/${jobId}\\?offer=sent`));

      await expect.poll(async () => {
        const rows = await rowsFor("provider_offers", "job_id", jobId);
        return rows[0]?.indicative_price_pence;
      }).toBe(4500);

      let [offer] = await rowsFor("provider_offers", "job_id", jobId);
      expect(offer.status).toBe("submitted");
      expect(offer.estimated_timeframe).toBe("This weekend");

      // The provider can still edit the offer before the customer decides.
      await page.getByText("Edit your offer").click();
      await page
        .getByLabel("Your message")
        .fill("I can re-glue the chair properly and test it on site.");
      await page.getByRole("button", { name: "Save offer" }).click();
      await expect(page.getByText("Your offer is saved.")).toBeVisible();

      await expect
        .poll(async () => {
          const rows = await rowsFor("provider_offers", "job_id", jobId);
          return rows[0]?.message;
        })
        .toBe("I can re-glue the chair properly and test it on site.");

      // And withdraw it while it is still open.
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Withdraw offer" }).click();

      await expect.poll(async () => {
        const rows = await rowsFor("provider_offers", "job_id", jobId);
        return rows[0]?.status;
      }).toBe("withdrawn");

      [offer] = await rowsFor("provider_offers", "job_id", jobId);
      expect(offer.status).toBe("withdrawn");
      await expect(page.getByText("Withdrawn", { exact: true }).first()).toBeVisible();
    } finally {
      await deleteUser(customerId);
      await deleteUser(providerId);
    }
  });

  test("declines an offer as the customer and tells the provider", async ({
    page,
  }) => {
    const customerEmail = uniqueEmail("qa.decline.customer");
    const providerEmail = uniqueEmail("qa.decline.provider");
    const customerId = await createUser("QA Decline Customer", customerEmail);
    const providerId = await createUser("QA Decline Provider", providerEmail);
    const category = await categoryBySlug("furniture-repair");

    await createProvider({
      userId: providerId,
      displayName: unique("QA Decline Provider"),
      categoryIds: [category.id],
      districts: ["G12"],
      status: "approved",
    });

    const jobId = await createJob({
      customerId,
      categoryId: category.id,
      title: unique("QA decline job"),
      description: "A chair with a loose leg that needs re-gluing.",
      postcode: "G12 8QQ",
      district: "G12",
    });

    await createOffer({
      jobId,
      providerId,
      message: "I can re-glue the chair and test it for you this weekend.",
      pricePence: 4500,
    });

    try {
      await signIn(page, customerEmail);
      await page.goto(`/jobs/${jobId}`);

      await expect(
        page.getByText("I can re-glue the chair and test it for you this weekend."),
      ).toBeVisible();

      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Decline" }).click();

      await expect.poll(async () => {
        const rows = await rowsFor("provider_offers", "job_id", jobId);
        return rows[0]?.status;
      }).toBe("declined");

      // The provider is told the offer was not chosen.
      await expect
        .poll(async () => {
          const rows = await rowsFor("notifications", "user_id", providerId);
          return rows.some((row) => row.type === "offer.rejected");
        })
        .toBe(true);
    } finally {
      await deleteUser(customerId);
      await deleteUser(providerId);
    }
  });
});

test.describe("notifications", () => {
  test("marks notifications read and saves the email preferences", async ({
    page,
  }) => {
    const email = uniqueEmail("qa.notifications");
    const userId = await createUser("QA Notifications", email);

    const client = adminClient();
    const titles = [unique("QA notice one"), unique("QA notice two")];

    for (const title of titles) {
      const { error } = await client.from("notifications").insert({
        user_id: userId,
        type: "offer.received",
        title,
        body: "Something happened that you should know about.",
      });
      if (error) throw new Error(`Could not add a notification: ${error.message}`);
    }

    try {
      await signIn(page, email);
      await page.goto("/account/notifications");

      await expect(page.getByText("2 unread notifications.")).toBeVisible();

      // One notification at a time.
      await page
        .locator("li", { hasText: titles[0] })
        .getByRole("button", { name: "Mark as read" })
        .click();

      await expect
        .poll(async () => {
          const rows = await rowsFor("notifications", "user_id", userId);
          const row = rows.find((item) => item.title === titles[0]);
          return Boolean(row?.read_at);
        })
        .toBe(true);

      await expect(page.getByText("1 unread notification.")).toBeVisible();

      // Then the rest in one go.
      await page.getByRole("button", { name: "Mark all as read" }).click();
      await expect(page.getByText("You are all caught up.")).toBeVisible();

      await expect
        .poll(async () => {
          const rows = await rowsFor("notifications", "user_id", userId);
          return rows.every((row) => Boolean(row.read_at));
        })
        .toBe(true);

      // The optional email categories follow the account settings.
      await page.getByRole("checkbox", { name: /Email updates/ }).uncheck();
      await page.getByRole("button", { name: "Save notification settings" }).click();
      await expect(
        page.getByText("Your notification settings are saved."),
      ).toBeVisible();

      await expect.poll(async () => {
        const rows = await rowsFor("notification_preferences", "user_id", userId);
        return rows[0]?.email_enabled;
      }).toBe(false);

      const [preferences] = await rowsFor(
        "notification_preferences",
        "user_id",
        userId,
      );
      expect(preferences.job_updates).toBe(true);
      expect(preferences.offer_updates).toBe(true);
    } finally {
      await deleteUser(userId);
    }
  });
});

test.describe("provider application", () => {
  test("refuses an application with no photo and keeps the applicant out", async ({
    page,
  }) => {
    const email = uniqueEmail("qa.apply");
    const userId = await createUser("QA Apply", email);

    try {
      await signIn(page, email);
      await page.goto("/provide/apply");

      await page.getByLabel("I am a").selectOption("individual");
      await page.getByLabel("Name customers will see").fill(unique("QA Applicant"));
      await page
        .getByLabel("About your work")
        .fill("I repair and refinish wooden furniture carefully and reliably.");
      await page.getByRole("button", { name: "Continue" }).click();

      await page.getByLabel("Furniture repair and refurbishment").check();
      await page.getByLabel(/^G12 —/).check();
      await page.getByRole("button", { name: "Continue" }).click();

      // No photo on purpose.
      await page.getByRole("button", { name: "Continue" }).click();

      await page
        .getByLabel(/I confirm this application is accurate/)
        .check();
      await page.getByRole("button", { name: "Send application" }).click();

      await expect(
        page.getByText("Add at least one photo of your work.").first(),
      ).toBeVisible();
      // The form returns to the photo step.
      await expect(
        page.getByRole("heading", { name: "Add photos of your work" }),
      ).toBeVisible();
      expect(await rowsFor("provider_profiles", "user_id", userId)).toHaveLength(
        0,
      );

      // An account with a provider profile never sees the application form.
      const { error } = await adminClient().from("provider_profiles").insert({
        user_id: userId,
        provider_type: "individual",
        display_name: unique("QA Existing Applicant"),
        bio: "QA provider profile used to exercise the account flows.",
        service_districts: ["G12"],
        status: "pending",
        declaration_accepted_at: new Date().toISOString(),
      });
      if (error) throw new Error(`Could not create the provider: ${error.message}`);

      await page.goto("/provide/apply");
      await expect(page).toHaveURL(/\/account/);
      await expect(
        page.getByText("Provider application: pending"),
      ).toBeVisible();
    } finally {
      await deleteUser(userId);
    }
  });

  test("sends an approved provider back for review when the name changes", async ({
    page,
  }) => {
    const email = uniqueEmail("qa.rereview");
    const userId = await createUser("QA Re-review", email);
    const category = await categoryBySlug("furniture-repair");
    const newName = unique("QA Renamed Provider");

    await createProvider({
      userId,
      displayName: unique("QA Approved Provider"),
      categoryIds: [category.id],
      districts: ["G12"],
      status: "approved",
    });

    try {
      await signIn(page, email);
      await page.goto("/provide");

      await page.getByLabel("Name customers will see").fill(newName);
      await page.getByRole("button", { name: "Save profile" }).click();

      await expect.poll(async () => (await providerRow(userId)).status).toBe(
        "pending",
      );
      expect((await providerRow(userId)).display_name).toBe(newName);

      // The provider stays on the provider page. Approval is what opens the
      // provider tools, but an applicant keeps their profile so they can
      // change what they sent while the admin reviews it.
      await expect(page).toHaveURL(/\/provide/);
      await expect(
        page.getByText("We have your application and an admin is checking it."),
      ).toBeVisible();

      // Saving the profile sends the provider back to their application, and
      // that redirect can still be settling when the test moves on. A
      // navigation that overlaps it is aborted, so retry until the account
      // page has loaded.
      await expect(async () => {
        await page.goto("/account");
        await expect(page).toHaveURL(/\/account/);
      }).toPass({ timeout: 15_000 });

      await expect(
        page.getByText("Provider application: pending"),
      ).toBeVisible();
    } finally {
      await deleteUser(userId);
    }
  });
});
