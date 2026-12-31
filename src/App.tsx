const Catalog = lazy(() => import("./catalog"));
import Cart from "./cart";
const Addresses = lazy(() => import("./addresses"));
const Checkout = lazy(() => import("./checkout"));
const Confirmation = lazy(async () => ({
  default: (await import("./checkout")).Confirmation,
}));
import { Admin, Dashboard } from "./admin";
import { lazy } from "react";
const Categories = lazy(() => import("./categories"));
const Products = lazy(() => import("./products"));
import {
  Link,
  Navigate,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { StoreHeader } from "./StoreHeader";
import { ArrowRight } from "lucide-react";
import { api, client, session, user } from "./api";
import { ErrorNote, Status } from "./ui";
const required = z.string().refine((s) => !!s.trim(), "Required");
export const signup = z.object({
  username: required.max(15, "Use 15 characters or fewer."),
  password: required,
  email: z.email("Enter a valid email address."),
});
function Auth({ create = false }: { create?: boolean }) {
  const nav = useNavigate(),
    location = useLocation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(
      create
        ? signup
        : signup.extend({ username: required, email: z.string() }),
    ),
    defaultValues: { username: "", password: "", email: "" },
  });
  const send = useMutation({
    mutationFn: async ({
      username,
      password,
      email,
    }: z.infer<typeof signup>) => {
      if (create) {
        await api.post("/auth/signup", { username, password, email });
        nav("/login", {
          state: { registered: true, from: location.state?.from },
        });
      } else {
        const data = user.parse(
          (await api.post("/auth/signin", { username, password })).data,
        );
        client.clear();
        client.setQueryData(["session"], data);
        const from = location.state?.from;
        nav(
          typeof from === "string" && /^\/(?![\/\\])/.test(from) ? from : "/",
          { replace: true },
        );
      }
    },
  });
  return (
    <div className="grid md:grid-cols-2 gap-8 items-center">
      <div className="bg-[#dce8bb] rounded-3xl overflow-hidden hidden md:block">
        <div className="p-10 pb-0">
          <p className="uppercase tracking-widest text-xs font-bold mb-4">
            Market Day
          </p>
          <h2 className="text-5xl">
            Good things
            <br />
            in the bag.
          </h2>
        </div>
        <img alt="" src="/market.svg" />
      </div>
      <section className="w-full max-w-sm mx-auto">
        <h1 className="text-5xl">
          {create ? "Join Market Day" : "Welcome back"}
        </h1>
        <p className="mb-7">
          {create
            ? "Create an account to start shopping."
            : location.state?.registered
              ? "Account created. Sign in to continue."
              : "Sign in to browse the market."}
        </p>
        <form noValidate onSubmit={handleSubmit((v) => send.mutate(v))}>
          {(["username", "email", "password"] as const).map((k) =>
            k === "email" && !create ? null : (
              <label key={k}>
                <span id={`auth-${k}-label`}>{k[0].toUpperCase() + k.slice(1)}</span>
                <input
                  required
                  aria-labelledby={`auth-${k}-label`}
                  aria-invalid={!!errors[k]}
                  aria-describedby={errors[k] ? `auth-${k}-error` : undefined}
                  type={k === "username" ? "text" : k}
                  autoComplete={
                    k === "password"
                      ? create
                        ? "new-password"
                        : "current-password"
                      : k
                  }
                  {...register(k)}
                />
                <small id={`auth-${k}-error`} aria-live="polite">
                  {errors[k]?.message}
                </small>
              </label>
            ),
          )}
          <ErrorNote error={send.error} />
          <button disabled={send.isPending}>
            {send.isPending
              ? "Please wait…"
              : create
                ? "Create account"
                : "Sign in"}
            <ArrowRight size={18} />
          </button>
        </form>
        <p className="mt-6 text-center">
          {create ? "Already registered?" : "New here?"}{" "}
          <Link
            className="underline font-semibold"
            state={{ from: location.state?.from }}
            to={create ? "/login" : "/register"}
          >
            {create ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </div>
  );
}
export default function App() {
  const me = useQuery({ queryKey: ["session"], queryFn: session });
  const loc = useLocation(),
    nav = useNavigate();
  const logout = useMutation({
    mutationFn: () => api.post("/auth/signout"),
    onSuccess: () => {
      client.clear();
      client.setQueryData(["session"], null);
      nav("/login");
    },
  });
  const u = me.data,
    admin = u?.roles.includes("ROLE_ADMIN");
  return (
    <>
      <StoreHeader
        user={u?.username}
        admin={admin}
        logout={() => logout.mutate()}
        busy={logout.isPending}
      />
      <main>
        <ErrorNote error={logout.error} />
        <Status q={me} />
        {me.isSuccess &&
          (!u ? (
            <Routes>
              <Route path="/login" element={<Auth key="login" />} />
              <Route path="/register" element={<Auth key="signup" create />} />
              <Route
                path="*"
                element={
                  <Navigate
                    replace
                    to="/login"
                    state={{ from: loc.pathname + loc.search }}
                  />
                }
              />
            </Routes>
          ) : (
            <Routes>
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/register" element={<Navigate to="/" replace />} />
              <Route path="/" element={<Catalog home />} />
              <Route path="/products" element={<Catalog />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/addresses" element={<Addresses />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/checkout/confirmation" element={<Confirmation />} />
              <Route
                path="/admin"
                element={
                  admin ? <Admin /> : <Navigate replace to="/unauthorised" />
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="products" element={<Products />} />
                <Route
                  path="inventory"
                  element={<Products key="stock" stock />}
                />
                <Route path="categories" element={<Categories />} />
              </Route>
              <Route
                path="/profile"
                element={
                  <section className="panel stack">
                    <h1>{u.username}</h1>
                    <p>
                      Account #{u.id} · {u.roles.join(", ")}
                    </p>
                    <Link to="/addresses">Manage addresses →</Link>
                  </section>
                }
              />
              <Route path="/unauthorised" element={<h1>Access denied</h1>} />
              <Route
                path="*"
                element={
                  <>
                    <h1>Page not found</h1>
                    <Link to="/">Return home</Link>
                  </>
                }
              />
            </Routes>
          ))}
      </main>
      <footer>
        <Link className="brand" to="/">
          Market Day
        </Link>{" "}
        {u && <Link to="/profile">My account</Link>}
      </footer>
    </>
  );
}
