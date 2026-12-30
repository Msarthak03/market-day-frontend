import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  Sun,
  UserRound,
  ChevronDown,
  X,
  ArrowRight,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, client } from "./api";
import { product, amount } from "./model";
import { ProductPhoto } from "./ProductPhoto";
import Cart, { useCart } from "./cart";
import { z } from "zod";

function SearchBox() {
  const nav = useNavigate(),
    loc = useLocation();
  const [value, setValue] = useState(
    new URLSearchParams(loc.search).get("q") || "",
  );
  const [focus, setFocus] = useState(false),
    [term, setTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(value.trim()), 300);
    return () => clearTimeout(timer);
  }, [value]);
  const suggestions = useQuery({
    queryKey: ["products", "suggest", term],
    enabled:
      focus && term.length >= 2 && !term.includes("/") && !/^\.+$/.test(term),
    queryFn: async ({ signal }) =>
      z.array(product).parse(
        (
          await api.get(
            "/public/products/keyword/" + encodeURIComponent(term),
            {
              params: {
                pageNumber: 1,
                pageSize: 4,
                sortBy: "productName",
                sortOrder: "asc",
              },
              signal,
            },
          )
        ).data.content,
      ),
  });
  function go(text: string) {
    setFocus(false);
    setValue(text);
    nav("/products" + (text ? "?q=" + encodeURIComponent(text) : ""));
  }
  return (
    <form
      className="find"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(value.trim());
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setFocus(false);
      }}
    >
      <button aria-label="Search">
        <Search size={20} />
      </button>
      <input
        type="search"
        aria-label="Search products"
        placeholder="Search the market…"
        autoComplete="off"
        value={value}
        onFocus={() => setFocus(true)}
        onChange={(e) => {
          setFocus(true);
          setValue(e.target.value);
        }}
      />
      {focus && term === value.trim() && !!suggestions.data?.length && (
        <div className="popover">
          {suggestions.data.map((p) => (
            <button
              key={p.productId}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(p.productName || term)}
            >
              <ProductPhoto product={p} small />
              {p.productName}
              <span className="ml-auto">{amount(p.specialPrice)}</span>
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
export function StoreHeader({
  user,
  admin,
  logout,
  busy,
}: {
  user?: string;
  admin?: boolean;
  logout: () => void;
  busy: boolean;
}) {
  const loc = useLocation(),
    drawer = useRef<HTMLDialogElement>(null),
    menu = useRef<HTMLDetailsElement>(null);
  const { data } = useCart(!!user);
  const count = data?.products.reduce((n, p) => n + (p.quantity || 0), 0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    drawer.current?.close();
    setOpen(false);
    if (menu.current) menu.current.open = false;
  }, [loc]);
  useEffect(() => {
    if (open) drawer.current?.showModal();
  }, [open]);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (menu.current && !menu.current.contains(e.target as Node))
        menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const [toast, notify] = useState("");
  useEffect(() => {
    let timer: number | undefined;
    const unsub = client.getMutationCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "success" &&
        event.mutation.meta?.notice
      ) {
        notify(String(event.mutation.meta.notice));
        window.clearTimeout(timer);
        timer = window.setTimeout(() => notify(""), 2400);
      }
    });
    return () => {
      unsub();
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <div className="mast">
      {toast && (
        <div role="status" className="toast">
          ✓ {toast}
        </div>
      )}
      <header>
        <Link className="brand" to="/">
          <Sun size={34} strokeWidth={2.5} color="#e97d29" fill="#e97d29" />
          Market Day
        </Link>
        {user && (
          <>
            <Link className="shoplink" to="/products">
              Shop
            </Link>
            {!loc.pathname.startsWith("/admin") && <SearchBox key={loc.key} />}
            <nav aria-label="Account and shopping">
              {admin && <Link to="/admin">Admin</Link>}
              <details
                ref={menu}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget))
                    e.currentTarget.open = false;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && e.currentTarget.open) {
                    e.preventDefault();
                    e.currentTarget.querySelector("summary")?.focus();
                    e.currentTarget.open = false;
                  }
                }}
              >
                <summary aria-label={"Account " + user}>
                  <UserRound size={20} />
                  <span>{user}</span>
                  <ChevronDown size={15} />
                </summary>
                <div className="popover">
                  <Link to="/profile">My profile</Link>
                  <Link to="/addresses">Addresses</Link>
                  <button disabled={busy} onClick={logout}>
                    Sign out
                  </button>
                </div>
              </details>
              <button
                className="bag"
                aria-label="Cart"
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
              >
                <ShoppingBag size={18} />
                <span>Cart</span>
                {count != null && <b>{count}</b>}
              </button>
            </nav>
            <dialog
              className="drawer"
              ref={drawer}
              aria-label="Shopping cart"
              onClose={() => setOpen(false)}
              onClick={(e) => {
                if (e.target === drawer.current) drawer.current?.close();
              }}
            >
              {open && (
                <div className="tray">
                  <button
                    className="light float-right"
                    aria-label="Close cart"
                    onClick={() => drawer.current?.close()}
                  >
                    <X size={18} />
                  </button>
                  <Cart />
                  <Link className="row mt-5" to="/cart">
                    Full cart <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </dialog>
          </>
        )}
      </header>
    </div>
  );
}
