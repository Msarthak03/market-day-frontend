import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api, client } from "./api";
import { ProductPhoto } from "./ProductPhoto";
import { useCart, Savings } from "./cart";
import { amount, segment } from "./model";
import { describe, useAddresses } from "./addresses";
import { ErrorNote, Status } from "./ui";
export const checkout = z.object({
  addressId: z.number().int().positive(),
  method: z
    .string()
    .trim()
    .min(4)
    .max(20)
    .regex(/^[\p{L} -]+$/u, "Enter a method name only"),
});
export const order = z.object({
  orderId: z.number(),
  orderDate: z.string().nullish(),
  orderStatus: z.string().nullish(),
  totalPrice: z.number().nullish(),
  orderItems: z
    .array(
      z.object({
        quantity: z.number(),
        productDTO: z.object({ productName: z.string().nullish() }).nullish(),
      }),
    )
    .nullish(),
});
export function makeReceipt(response: unknown, checkoutTotal: number) {
  const result = order.parse(response);
  return { ...result, totalPrice: result.totalPrice ?? checkoutTotal };
}
export function Confirmation() {
  const receipt = client.getQueryData<z.infer<typeof order>>(["receipt"]);
  return (
    <div className="panel stack max-w-xl mx-auto">
      {receipt ? (
        <>
          <p className="eyebrow">✓ Order received</p>
          <h1>Order #{receipt.orderId}</h1>
          <p>
            {receipt.orderStatus} · {receipt.orderDate}
          </p>
          {receipt.orderItems?.map((v, i) => (
            <p key={i}>
              {v.quantity} × {v.productDTO?.productName || "Item"}
            </p>
          ))}
          {receipt.totalPrice != null && (
            <h2>Total {amount(receipt.totalPrice)}</h2>
          )}
          <p>Save this reference now. No online payment was processed.</p>
        </>
      ) : (
        <p>
          Receipt unavailable. Orders cannot be retrieved after leaving this
          session.
        </p>
      )}
      <Link to="/products">Continue shopping →</Link>
    </div>
  );
}
export default function Checkout() {
  const cart = useCart(),
    addresses = useAddresses(),
    nav = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(checkout) });
  const send = useMutation({
    mutationKey: ["place"],
    mutationFn: async ({
      addressId,
      method,
      checkoutTotal,
    }: z.infer<typeof checkout> & { checkoutTotal: number }) => {
      if (!addresses.data?.some((a) => a.addressId === addressId))
        throw Error("Choose a saved address.");
      return makeReceipt(
        (
          await api.post("/order/users/payments/" + segment(method), {
            addressId,
          })
        ).data,
        checkoutTotal,
      );
    },
    onSuccess: (o) => {
      client.setQueryData(["receipt"], o);
      nav("/checkout/confirmation", { replace: true });
      void client.invalidateQueries({ queryKey: ["products"] });
      void client.invalidateQueries({ queryKey: ["cart"] });
    },
  });
  const [review, setReview] = useState<z.infer<typeof checkout>>();
  const c = cart.data;
  return (
    <div className="stack">
      <h1>Checkout</h1>
      <Status q={cart} />
      <Status q={addresses} />
      {c && !c.products.length && (
        <Link to="/products">Cart empty · Shop products</Link>
      )}
      <Link to="/addresses">Manage delivery addresses →</Link>
      {addresses.data?.length === 0 && <p>Add a delivery address first.</p>}
      {c && c.products.length > 0 && !!addresses.data?.length && (
        <div className="checkout grid gap-6 md:grid-cols-2">
          <article className="panel stack">
            <h2>Order summary</h2>
            {c.products.map((p) => (
              <div className="row" key={p.productId}>
                <ProductPhoto product={p} small />
                <span>
                  {p.quantity} × {p.productName}
                </span>
                <strong className="ml-auto">
                  {amount((p.quantity || 0) * p.specialPrice)}
                </strong>
              </div>
            ))}
            <Savings items={c.products} />
            <h3>Total {amount(c.totalPrice)}</h3>
          </article>
          <form
            className="panel"
            onSubmit={handleSubmit((v) => {
              if (!review) {
                setReview(v);
                return;
              }
              if (
                !send.isPending &&
                !client.isMutating({ mutationKey: ["place"] })
              )
                send.mutate({ ...v, checkoutTotal: c.totalPrice });
            })}
          >
            <p className="eyebrow">Step {review ? 2 : 1} of 2</p>
            <h2>{review ? "Review order" : "Delivery & payment"}</h2>
            <div className={review ? "hidden" : "stack"}>
              <label>
                Delivery address
                <select {...register("addressId", { valueAsNumber: true })}>
                  {addresses.data.map((a) => (
                    <option key={a.addressId} value={a.addressId}>
                      {describe(a)}
                    </option>
                  ))}
                </select>
                <small>{errors.addressId?.message}</small>
              </label>
              <label>
                Payment method name
                <input {...register("method")} autoComplete="off" />
                <small>{errors.method?.message}</small>
              </label>
            </div>
            {review && (
              <div className="stack">
                <p>
                  {addresses.data
                    .filter((a) => a.addressId === review.addressId)
                    .map(describe)}
                </p>
                <strong>Payment method · {review.method}</strong>
                <button
                  className="light"
                  type="button"
                  disabled={send.isPending || send.isError}
                  onClick={() => setReview(undefined)}
                >
                  Edit details
                </button>
              </div>
            )}
            <p>
              This records your preferred method only. Do not enter payment
              details. No payment will be taken.
            </p>
            <ErrorNote error={send.error} />
            {send.error && (
              <p>
                The order may have been recorded. Check with the store before
                trying again.
              </p>
            )}
            <button
              disabled={
                cart.isFetching ||
                send.isPending ||
                send.isError ||
                c.totalPrice < 0 ||
                c.products.some((p) => !p.quantity || p.quantity < 1)
              }
            >
              {send.isPending
                ? "Submitting…"
                : review
                  ? "Place order"
                  : "Review order"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
