import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test.use({ channel: process.env.BROWSER_CHANNEL || "chromium" });
test("catalog setup, account, cart and checkout", async ({ page }) => {
  test.skip(
    process.env.DISPOSABLE_STORE !== "yes",
    "Requires isolated test database",
  );
  test.setTimeout(80000);
  page.setDefaultTimeout(8000);
  page.on("pageerror", (err) => console.log(err.message));
  page.on("response", (res) => {
    if (res.url().includes("/api/"))
      console.log(res.status(), res.url().split("/api/")[1]);
  });
  const id = randomUUID().slice(0, 8),
    username = "shop" + id,
    password = randomUUID(),
    name = "Basket " + id;
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (name: string, value: string) =>
    page.getByLabel(new RegExp(name, "i")).first().fill(value);
  const link = (name: string) =>
    page
      .getByRole("link", { name: new RegExp("^" + name + "$", "i") })
      .first()
      .click();
  const login = async (u: string, p: string) => {
    await fill("Username", u);
    await fill("Password", p);
    await click("Sign in");
  };
  await page.goto(process.env.STORE_URL! + "/login");
  await login(process.env.STORE_ADMIN!, process.env.STORE_PASSWORD!);
  await link("Admin");
  await link("Categories");
  await click("New category");
  await fill("Category name", "Gifts " + id);
  await click("Save category");
  await expect(page.getByText("Gifts " + id)).toBeVisible();
  await link("Products");
  await click("New product");
  await page.getByRole("dialog").getByLabel("Name", { exact: true }).fill(name);
  await fill("Quantity", "6");
  await fill("Price", "30");
  await click("Save changes");
  await expect(page.getByText(name)).toBeVisible();
  await page.locator("summary").click();
  await click("Sign out");
  await page.setViewportSize({ width: 390, height: 844 });
  await link("Create an account");
  await fill("Username", username);
  await fill("Email", id + "@example.invalid");
  await fill("Password", password);
  await click("Create account");
  await expect(page.getByText(/Account created/)).toBeVisible();
  await login(username, password);
  await page.locator("summary").click();
  await link("Addresses");
  await click("Add address");
  for (const label of [
    "street",
    "building name",
    "city",
    "state",
    "country",
    "pin code",
  ])
    await fill(label, label === "pin code" ? "100001" : "Test");
  await click("Save address");
  await expect(page.getByText(/100001/)).toBeVisible();
  await link("Shop");
  await fill("Search products", name);
  await click("Search");
  await expect(page.getByText(name, { exact: true })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(1);
  await click("View details");
  await click("Add to cart");
  await link("Added · View cart →");
  await click("Increase " + name);
  await expect(page.getByText(/Total ₹60/)).toBeVisible();
  await link("Shop");
  await click("Cart");
  await expect(page.getByRole("dialog").getByText(/Total ₹60/)).toBeVisible();
  await link("Checkout →");
  const total = await page
    .getByRole("heading", { name: /^Total / })
    .innerText();
  await fill("Payment method name", "Cash");
  await click("Review order");
  await click("Place order");
  await expect(page.getByRole("heading", { name: /Order #/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: total, exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
