import { ArrowRight, LayoutGrid, SlidersHorizontal, Leaf } from "lucide-react";
import { Add } from "./cart";
import { z } from "zod";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ProductPhoto } from "./ProductPhoto";
import { api } from "./api";
import { Status, Modal } from "./ui";
import { product, type Product, amount, listing } from "./model";
export function useProducts() {
  const [sp, set] = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") || "1") || 1),
    keyword = sp.get("q") || "",
    category = sp.get("category")?.match(/^\d+$/)?.[0] || "";
  const sort =
      ["productName", "specialPrice", "productId"].find(
        (v) => v === sp.get("sort"),
      ) || "productId",
    order = sp.get("order") === "desc" ? "desc" : "asc";
  const { path, params } = listing(page, keyword, category, sort, order);
  const query = useQuery({
    queryKey: ["products", path, params],
    queryFn: async () =>
      z
        .object({
          content: z.array(product),
          totalElements: z.number(),
          totalPages: z.number(),
        })
        .parse((await api.get(path, { params })).data),
  });
  function change(fields: Record<string, string>) {
    const next = new URLSearchParams(sp);
    next.delete("page");
    for (const [k, v] of Object.entries(fields))
      if (v) next.set(k, v);
      else next.delete(k);
    set(next);
  }
  return { query, page, change, category, keyword, sort, order };
}
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const items: { id: number; categoryName: string }[] = [];
      for (let pageNumber = 0; ; pageNumber++) {
        try {
          const rows = z
            .array(z.object({ id: z.number(), categoryName: z.string() }))
            .parse(
              (
                await api.get("/public/categories", {
                  params: {
                    pageNumber,
                    pageSize: 50,
                    sortBy: "categoryId",
                    sortOrder: "asc",
                  },
                })
              ).data.contents,
            );
          items.push(...rows);
          if (rows.length < 50) return items;
        } catch (e) {
          if (e instanceof Error && e.message.includes("No category is presnt"))
            return items;
          throw e;
        }
      }
    },
  });
}
export function Filters({
  list,
  store = false,
}: {
  list: ReturnType<typeof useProducts>;
  store?: boolean;
}) {
  const cats = useCategories();
  const { change, keyword, category, sort, order } = list;
  return (
    <>
      <Status q={cats} />
      <div
        className={store ? "sorter" : "grid gap-3 md:grid-cols-[2fr_1fr_1fr]"}
      >
        {store ? (
          <SlidersHorizontal size={16} />
        ) : (
          <>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                change({
                  q: String(new FormData(e.currentTarget).get("q")).trim(),
                  category: "",
                });
              }}
            >
              <input
                key={keyword}
                name="q"
                defaultValue={keyword}
                aria-label="Search products"
                placeholder="Search products"
              />
              <button>Search</button>
            </form>
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => change({ category: e.target.value, q: "" })}
            >
              <option value="">All categories</option>
              {cats.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.categoryName}
                </option>
              ))}
            </select>
          </>
        )}
        <select
          aria-label="Sort"
          value={sort + ":" + order}
          onChange={(e) => {
            const [sort, order] = e.target.value.split(":");
            change({ sort, order });
          }}
        >
          <option value="productId:asc">Featured</option>
          <option value="productId:desc">Newest first</option>
          <option value="productName:asc">Name A–Z</option>
          <option value="specialPrice:asc">Price low to high</option>
          <option value="specialPrice:desc">Price high to low</option>
        </select>
      </div>
      {!store && <Status q={list.query} />}
      {list.query.data && !list.query.data.content.length && (
        <p>
          No products here.{" "}
          <button
            className="light"
            onClick={() => change({ q: "", category: "" })}
          >
            Reset filters
          </button>
        </p>
      )}
    </>
  );
}
export function Pager({ list }: { list: ReturnType<typeof useProducts> }) {
  const { page, change, query } = list;
  return query.data && query.data.totalPages > 0 ? (
    <div className="row justify-center">
      <button
        disabled={page <= 1}
        onClick={() => change({ page: String(page - 1) })}
      >
        Previous
      </button>
      Page {page} of {query.data.totalPages}
      <button
        disabled={page >= query.data.totalPages}
        onClick={() => change({ page: String(page + 1) })}
      >
        Next
      </button>
    </div>
  ) : null;
}
const covers: Record<string, string> = {
  "Fresh Produce": "cherry-tomatoes",
  Bakery: "croissants",
  Pantry: "honey-jar",
  Beverages: "mango-juice",
  "Home Goods": "pottery-mug",
};
export default function Catalog({ home = false }: { home?: boolean }) {
  const list = useProducts(),
    cats = useCategories();
  const [item, show] = useState<Product>();
  const selected = cats.data?.find((c) => String(c.id) === list.category);
  const choose = (category: string) => list.change({ category, q: "" });
  return (
    <div className="market">
      {home && !list.category && !list.keyword && list.page === 1 && (
        <section className="hero">
          <div>
            <p className="eyebrow">
              <Leaf size={16} /> The fresh collection
            </p>
            <h1>
              Fresh from
              <br />
              <em>the market.</em>
            </h1>
            <Link className="btn" to="/products">
              Shop all products <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      )}
      <nav className="aisles" aria-label="Shop by category">
        <button
          aria-pressed={!list.category && !list.keyword}
          onClick={() => choose("")}
        >
          <LayoutGrid size={18} />
          All products
        </button>
        {cats.data?.map((c) => (
          <button
            key={c.id}
            aria-pressed={c === selected}
            onClick={() => choose(String(c.id))}
          >
            {covers[c.categoryName] ? (
              <img
                alt=""
                src={"/products/" + covers[c.categoryName] + ".webp"}
              />
            ) : (
              <Leaf size={18} />
            )}
            {c.categoryName}
          </button>
        ))}
      </nav>
      <div className="shelf">
        <h2>
          {list.keyword
            ? "Results for “" + list.keyword + "”"
            : selected?.categoryName ||
              (home ? "Market picks" : "All products")}
          {list.query.data && <sup>{list.query.data.totalElements}</sup>}
        </h2>
        <Filters list={list} store />
      </div>
      {list.query.isPending ? (
        <div className="goods" role="status" aria-label="Loading products">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton" />
          ))}
        </div>
      ) : (
        <Status q={list.query} />
      )}
      <div className="goods">
        {list.query.data?.content.map((p) => (
          <article className="tile" key={p.productId}>
            <button
              className="photo"
              aria-label="View details"
              onClick={() => show(p)}
            >
              <ProductPhoto product={p} />
              {p.discount > 0 && (
                <span className="deal">{p.discount}% off</span>
              )}
            </button>
            <div className="caption">
              <div>
                <h3 onClick={() => show(p)}>{p.productName}</h3>
                <p>
                  {amount(p.specialPrice)}{" "}
                  {p.discount > 0 && <del>{amount(p.price)}</del>}
                </p>
                {(p.quantity || 0) <= 5 && (
                  <small>
                    {p.quantity
                      ? "Only " + p.quantity + " left"
                      : "Out of stock"}
                  </small>
                )}
              </div>
              <Add item={p} quick />
            </div>
          </article>
        ))}
      </div>
      <Pager list={list} />
      {item && (
        <Modal
          close={() => show(undefined)}
          title={item.productName || "Product"}
        >
          <div className="stack">
            <ProductPhoto product={item} />
            <p>{item.description}</p>
            <strong>{amount(item.specialPrice)}</strong>
            <p>{item.quantity || 0} available</p>
            <Add item={item} />
          </div>
        </Modal>
      )}
    </div>
  );
}
