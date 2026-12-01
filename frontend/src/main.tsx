import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@tokens/fonts.css";
import "@tokens/tokens.css";
import "@tokens/text-styles.css";
import "@tokens/base.css";
import "./styles/components.css";
import "./styles/app.css";
import App from "./App";
import { CartProvider, PrefsProvider, SessionWatcher, ToastProvider } from "./lib/store";
import { ApiError } from "./lib/api";

const qc = new QueryClient({
  defaultOptions: {
    queries: { retry: (n, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 2, refetchOnWindowFocus: false, staleTime: 30_000 },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <ToastProvider>
          <PrefsProvider>
            <CartProvider>
              <SessionWatcher />
              <App />
            </CartProvider>
          </PrefsProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
