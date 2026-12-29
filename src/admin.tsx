import { product, amount } from "./model";
import { ProductPhoto } from "./ProductPhoto";
import { z } from "zod";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, client } from "./api";
import { Status } from "./ui";
export function Admin() {
  return (
    <div className="workspace">
      <nav>
        <strong>Store manager</strong>
        {["", "categories", "products", "inventory"].map((s) => (
          <NavLink
            key={s}
            end
            to={"/admin" + (s ? "/" + s : "")}
            className="capitalize"
          >
            {s || "Overview"}
          </NavLink>
        ))}
      </nav>
      <div className="stack min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
export function Dashboard() {
  const q = useQuery({
    queryKey: ["products", "count"],
    queryFn: async () =>
      z.object({ totalElements: z.number(), content: z.array(product) }).parse(
        (
          await api.get("/public/products", {
            params: {
              pageNumber: 1,
              pageSize: 4,
              sortBy: "quantity",
              sortOrder: "asc",
            },
          })
        ).data,
      ),
  });
  return (
    <>
      <h1>Store overview</h1>
      <Status q={q} />
      {q.isSuccess && (
        <section className="panel stack">
          <h2>{q.data.totalElements} products</h2>
          <Link to="/admin/products">Manage catalog →</Link>
        </section>
      )}
      {q.data && q.data.content.length > 0 && (
        <section className="panel stack">
          <h2>Lowest stock</h2>
          {q.data.content.map((p) => (
            <div className="row" key={p.productId}>
              <ProductPhoto product={p} small />
              <div className="mr-auto">
                <h3>{p.productName}</h3>
                {amount(p.specialPrice)}
              </div>
              <strong>{p.quantity} left</strong>
            </div>
          ))}
          <Link to="/admin/inventory">Manage inventory →</Link>
        </section>
      )}
    </>
  );
}
export async function refresh() {
  await Promise.all(
    ["products", "categories", "cart"].map((k) =>
      client.invalidateQueries({ queryKey: [k] }),
    ),
  );
}
