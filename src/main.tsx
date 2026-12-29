import { Suspense } from "react";
import App from "./App";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { client } from "./api";
import "./style.css";
import "./premium.css";
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <Suspense fallback={<main role="status">Loading…</main>}>
        <App />
      </Suspense>
    </BrowserRouter>
  </QueryClientProvider>,
);
