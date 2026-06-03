import { expect, test } from "@playwright/test";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/signin");
  await page.getByLabel("Email").fill("demo@mycalendar.app");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByLabel("Verification Code")).toBeVisible();
  await page.getByLabel("What is your recovery word?").fill("calendar");
  await page.getByRole("button", { name: "Verify And Sign In" }).click();
}

test("user can sign in and reach the dashboard", async ({ page }) => {
  await signIn(page);

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "MyCalendar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Statistics" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Browser Activity" })).toBeVisible();
});

test("user can register and receives USER permissions", async ({ page }) => {
  const unique = Date.now();

  await page.goto("/signup");
  await page.getByLabel("Username").fill(`Registered User ${unique}`);
  await page.getByLabel("Email").fill(`registered-${unique}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByLabel("Confirm Password").fill("password123");
  await page.getByLabel("Recovery Word").fill("calendar");
  await page.getByRole("button", { name: "Create Account" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem("mycalendar-session") ?? "{}"));
  expect(session.token).toContain(".");
  expect(session.user.roles).toContain("USER");
  expect(session.user.permissions).toContain("EVENTS_READ");
});

test("user can recover password from the sign in page", async ({ page }) => {
  const unique = Date.now();
  const email = `recover-ui-${unique}@example.com`;

  await page.goto("/signup");
  await page.getByLabel("Username").fill(`Recover User ${unique}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByLabel("Confirm Password").fill("password123");
  await page.getByLabel("Recovery Word").fill("calendar");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole("button", { name: "Logout" }).click();

  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Account Email").fill(email);
  await page.getByRole("button", { name: "Generate Reset Token" }).click();
  await expect(page.getByText("Reset token:")).toBeVisible();
  await page.getByLabel("New Password").fill("newpass123");
  await page.getByRole("button", { name: "Change Password" }).click();
  await expect(page.getByText("Password changed. Sign in with the new password.")).toBeVisible();

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("newpass123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByLabel("What is your recovery word?").fill("calendar");
  await page.getByRole("button", { name: "Verify And Sign In" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("logout clears local session and protects the dashboard", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Logout" }).click();

  await expect(page).toHaveURL(/\/signin$/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("mycalendar-session"))).toBeNull();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/signin$/);
});

test("inactive local session is removed before protected pages load", async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => {
    localStorage.setItem("mycalendar-last-activity", String(Date.now() - 31 * 60 * 1000));
  });

  await page.goto("/statistics");

  await expect(page).toHaveURL(/\/signin$/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("mycalendar-session"))).toBeNull();
});

test("user can open statistics and return to the dashboard", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Statistics" }).click();

  await expect(page).toHaveURL(/\/statistics$/);
  await expect(page.locator("h2").filter({ hasText: "Monthly Statistics" })).toBeVisible();
  await expect(page.getByText("Attendance Overview")).toBeVisible();

  await page.getByRole("button", { name: "Back to Calendar" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("user can create, edit, and delete an event from the dashboard", async ({ page }) => {
  const eventTitle = `Architecture Review ${Date.now()}`;
  const updatedTitle = `${eventTitle} Updated`;

  await signIn(page);
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByLabel("Event Title").fill(eventTitle);
  await page.getByLabel("Date").fill("2027-06-15");
  await page.getByLabel("Time").fill("15:30");
  await page.getByLabel("Description").fill("Initial technical review");
  await page.getByRole("button", { name: "Add Event" }).click();

  await expect(page.getByRole("heading", { name: eventTitle })).toBeVisible();

  await page.getByRole("button", { name: `Edit ${eventTitle}` }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Event" });
  await editDialog.locator("#edit-title").fill(updatedTitle);
  await editDialog.locator("#edit-description").fill("Updated technical review");
  await editDialog.getByRole("button", { name: "Save Changes" }).click();

  await expect(editDialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: `Edit ${updatedTitle}` })).toBeVisible();
  await expect(page.getByRole("button", { name: `Delete ${updatedTitle}` })).toBeVisible();

  await page.getByRole("button", { name: `Edit ${updatedTitle}` }).click();
  await page.getByRole("dialog", { name: "Edit Event" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("button", { name: `Edit ${updatedTitle}` })).toHaveCount(0);
});

test("user activity and preference are stored in cookies", async ({ context, page }) => {
  await signIn(page);
  await page.getByLabel("Preferred start page").selectOption("/statistics");
  await expect(page.getByLabel("Preferred start page")).toHaveValue("/statistics");

  const cookies = await context.cookies();
  const preferredPage = cookies.find((cookie) => cookie.name === "mycalendar_preferred_page");
  const lastRoute = cookies.find((cookie) => cookie.name === "mycalendar_last_route");
  const lastAction = cookies.find((cookie) => cookie.name === "mycalendar_last_action");

  expect(preferredPage?.value).toBe(encodeURIComponent("/statistics"));
  expect(lastRoute?.value).toBe(encodeURIComponent("/dashboard"));
  expect(lastAction?.value).toContain("preferred_start");
});
