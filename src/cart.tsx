import { ProductPhoto } from "./ProductPhoto";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { api, client } from "./api";
import { amount, product, type Product } from "./model";
import { ErrorNote, Status } from "./ui";
const cartOptions = {
  queryKey: ["cart"],
  staleTime: 0,
  queryFn: async () =>
    z
      .object({
        cartId: z.number(),
        totalPrice: z.number(),
        products: z.array(product),
      })
      .parse((await api.get("/carts/users/cart")).data),
};
export function useCart(enabled = true) {
  return useQuery({ ...cartOptions, enabled });
}
export function quantityChange(
  cartId: number,
  pick: number,
  count: number,
  increase: boolean,
) {
  return !increase && count === 1
    ? api.delete("/carts/" + cartId + "/product/" + pick)
    : api.put(
        "/cart/product/" + pick + "/quantity/" + (increase ? "add" : "delete"),
      );
}
export function Add({
  item,
  quick = false,
}: {
  item: Product;
  quick?: boolean;
}) {
  const [qty, set] = useState(1);
  const add = useMutation({
    meta: { notice: (item.productName || "Item") + " added to cart" },
    mutationFn: () =>
      api.post("/carts/products/" + item.productId + "/quantity/" + qty),
    onSuccess: async () => {
      await client.fetchQuery(cartOptions);
    },
  });
  const { data } = useCart(false);
  const line = data?.products.find((p) => p.productId === item.productId);
  if (quick && line)
    return (
      <Link className="inCart" to="/cart">
        {line.quantity} in cart
      </Link>
    );
  if (quick)
    return (
      <>
        <button
          className="quick"
          aria-label={"Add " + item.productName + " to cart"}
          disabled={!item.quantity || add.isPending}
          onClick={() => add.mutate()}
        >
          +
        </button>
        {add.error && <ErrorNote error={add.error} />}
      </>
    );
  return add.isSuccess ? (
    <Link aria-live="polite" className="btn" to="/cart">
      Added · View cart →
    </Link>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <label>
        Quantity
        <input
          required
          type="number"
          min="1"
          max={item.quantity || 0}
          value={qty || ""}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
      <button disabled={add.isPending || !item.quantity || qty < 1}>
        Add to cart
      </button>
      <ErrorNote error={add.error} />
    </form>
  );
}
export default function Cart() {
  const q = useCart(),
    c = q.data;
  const update = useMutation({
    mutationFn: ({ p, op }: { p: Product; op: string }) =>
      quantityChange(
        c!.cartId,
        p.productId,
        op === "remove" ? 1 : p.quantity || 0,
        op === "add",
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }),
  });
  return (
    <section className="stack">
      <h1 className="cartTitle">Your cart</h1>
      <Status q={q} />
      <ErrorNote error={update.error} />
      {q.error && (
        <p>If you haven’t added an item yet, your cart may not exist.</p>
      )}
      {c && !c.products.length && <p>Your cart is empty.</p>}
      {c?.products.map((p) => (
        <article key={p.productId} className="panel row justify-between">
          <ProductPhoto product={p} small />
          <div className="mr-auto">
            <h3>{p.productName}</h3>
            {amount(p.specialPrice)} each
          </div>
          <fieldset className="row" disabled={update.isPending}>
            <button
              aria-label={"Decrease " + p.productName}
              onClick={() => update.mutate({ p, op: "delete" })}
            >
              −
            </button>
            <output>{p.quantity}</output>
            <button
              aria-label={"Increase " + p.productName}
              onClick={() => update.mutate({ p, op: "add" })}
            >
              +
            </button>
            <button
              className="light"
              onClick={() => update.mutate({ p, op: "remove" })}
            >
              Remove
            </button>
          </fieldset>
        </article>
      ))}
      {c && c.products.length > 0 && (
        <div className="summary row justify-between">
          <Savings items={c.products} />
          <h2>Total {amount(c.totalPrice)}</h2>
          {!update.isPending && (
            <Link className="btn" to="/checkout">
              Checkout →
            </Link>
          )}
        </div>
      )}
      <Link to="/products">Continue shopping →</Link>
    </section>
  );
}
export function Savings({ items }: { items: Product[] }) {
  const saving = items.reduce(
    (n, p) => n + (p.price - p.specialPrice) * (p.quantity || 0),
    0,
  );
  return saving > 0 ? (
    <p className="saving">You save {amount(saving)}</p>
  ) : null;
}
