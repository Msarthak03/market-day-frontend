import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "./api";
import { refresh } from "./admin";
import { amount, type Product } from "./model";
import { Filters, Pager, useProducts, useCategories } from "./catalog";
import { ErrorNote, Modal, Status } from "./ui";
const fields = z.object({
  productName: z.string().trim().min(1),
  description: z.string(),
  quantity: z.number().int().nonnegative(),
  price: z.number().nonnegative(),
  discount: z.number().min(0).max(100),
  category: z.string().optional(),
});
function Editor({
  item,
  close,
  stock,
}: {
  item?: Product;
  close: () => void;
  stock: boolean;
}) {
  const cats = useCategories();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(fields),
    defaultValues: {
      productName: item?.productName || "",
      description: item?.description || "",
      quantity: item?.quantity ?? 0,
      price: item?.price,
      discount: item?.discount ?? 0,
    },
  });
  const save = useMutation({
    mutationFn: async ({ category, ...v }: z.infer<typeof fields>) => {
      await (item
        ? api.put("/admin/products/" + item.productId, {
            ...v,
            specialPrice: v.price * (1 - v.discount / 100),
          })
        : api.post("/admin/categories/" + category + "/product", v));
    },
    onSuccess: async () => {
      close();
      await refresh();
    },
  });
  const upload = useMutation({
    mutationFn: (file: File) => {
      const data = new FormData();
      data.append("image", file);
      return api.put("/products/" + item!.productId + "/image", data);
    },
    onSuccess: async () => {
      close();
      await refresh();
    },
  });
  return (
    <>
      <form onSubmit={handleSubmit((v) => save.mutate(v))}>
        {!item && (
          <>
            <Status q={cats} />
            <label>
              Category
              <select required {...register("category")}>
                {cats.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <label>
          Name
          <input readOnly={stock} {...register("productName")} />
          <small>{errors.productName?.message}</small>
        </label>
        <label>
          Description
          <textarea readOnly={stock} {...register("description")} />
        </label>
        {(["quantity", "price", "discount"] as const).map((k) => (
          <label key={k} className="capitalize">
            {k}
            {k === "discount" ? " (%)" : ""}
            <input
              readOnly={stock && k !== "quantity"}
              type="number"
              step={k === "quantity" ? 1 : "any"}
              {...register(k, { valueAsNumber: true })}
            />
            <small>{errors[k]?.message}</small>
          </label>
        ))}
        <ErrorNote error={save.error} />
        <button
          disabled={
            upload.isPending || save.isPending || (!item && !cats.data?.length)
          }
        >
          Save changes
        </button>
      </form>
      {item && !stock && (
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget).get("image");
            if (f instanceof File && /\.(png|jpe?g|webp)$/i.test(f.name))
              upload.mutate(f);
            else alert("Choose a PNG, JPEG or WebP image");
          }}
        >
          <label>
            Current image · {item.image}
            <input
              required
              type="file"
              accept="image/png,image/jpeg,image/webp"
              name="image"
            />
          </label>
          <ErrorNote error={upload.error} />
          <button
            disabled={save.isPending || upload.isPending}
            className="light"
          >
            Replace image separately
          </button>
        </form>
      )}
    </>
  );
}
export default function Products({ stock = false }: { stock?: boolean }) {
  const list = useProducts(),
    cats = useCategories();
  const [item, set] = useState<Product | null>();
  const del = useMutation({
    mutationFn: (id: number) => api.delete("/admin/products/" + id),
    onSuccess: refresh,
  });
  return (
    <>
      <div className="row justify-between">
        <h1>{stock ? "Inventory" : "Products"}</h1>
        {!stock && (
          <button disabled={!cats.data?.length} onClick={() => set(null)}>
            New product
          </button>
        )}
      </div>
      {!stock && cats.data?.length === 0 && <p>Create a category first.</p>}
      <Filters list={list} />
      <ErrorNote error={del.error} />
      {list.query.data?.content.map((p) => (
        <article className="panel row" key={p.productId}>
          <div className="mr-auto">
            <h3>{p.productName}</h3>
            {amount(p.specialPrice)} · {p.quantity ?? 0} in stock
          </div>
          <button onClick={() => set(p)}>
            {stock ? "Adjust stock" : "Edit"}
          </button>
          {!stock && (
            <button
              className="light"
              disabled={del.isPending}
              onClick={() => {
                if (
                  confirm(
                    "Delete " + p.productName + " from the catalog and carts?",
                  )
                )
                  del.mutate(p.productId);
              }}
            >
              Delete
            </button>
          )}
        </article>
      ))}
      <Pager list={list} />
      {item !== undefined && (
        <Modal
          title={stock ? "Adjust stock" : item ? "Edit product" : "New product"}
          close={() => set(undefined)}
        >
          <Editor
            item={item || undefined}
            stock={stock}
            close={() => set(undefined)}
          />
        </Modal>
      )}
    </>
  );
}
