import { test, expect, vi, afterEach } from "vitest";
import { signup } from "./App";
import { listing } from "./model";
import { checkout, makeReceipt, order } from "./checkout";
import { quantityChange } from "./cart";
import { api } from "./api";
afterEach(() => vi.restoreAllMocks());
test("receipt uses the submitted checkout total for absent or null totals", () => {
  expect(makeReceipt({ orderId: 1 }, 674).totalPrice).toBe(674);
  expect(makeReceipt({ orderId: 2, totalPrice: null }, 12.5).totalPrice).toBe(
    12.5,
  );
});
test("receipt preserves server totals including zero", () => {
  for (const totalPrice of [0, 49.95]) {
    expect(makeReceipt({ orderId: 3, totalPrice }, 70).totalPrice).toBe(
      totalPrice,
    );
  }
});
test("customer signup omits roles and validates usernames", () => {
  const values = {
    username: "shopper",
    email: "test@example.invalid",
    password: "test",
    roles: ["admin"],
  };
  expect(signup.parse(values)).not.toHaveProperty("roles");
  expect(
    signup.safeParse({ ...values, username: " ".repeat(16) }).success,
  ).toBe(false);
});
test("page offsets and keyword encoding match the catalog", () => {
  expect(listing(1, "", "4", "productId", "asc").params.pageNumber).toBe(0);
  expect(listing(1, "a b", "", "productId", "asc").path).toContain("a%20b");
  expect(listing(1, "", "", "productId", "asc").params.pageNumber).toBe(1);
});
test("cart removes last unit with DELETE and increments via PUT", async () => {
  const del = vi.spyOn(api, "delete").mockResolvedValue({});
  const put = vi.spyOn(api, "put").mockResolvedValue({});
  await quantityChange(7, 3, 1, false);
  expect(del).toHaveBeenCalledWith("/carts/7/product/3");
  await quantityChange(7, 3, 1, true);
  expect(put).toHaveBeenCalledWith("/cart/product/3/quantity/add");
});
test("checkout rejects invalid addresses and payment details", () => {
  expect(checkout.safeParse({ addressId: 0, method: "Cash" }).success).toBe(
    false,
  );
  expect(
    checkout.safeParse({ addressId: 2, method: "123456789" }).success,
  ).toBe(false);
  expect(checkout.safeParse({ addressId: 2, method: "Cash" }).success).toBe(
    true,
  );
  expect(order.parse({ orderId: 1, totalPrice: null }).totalPrice).toBeNull();
});
