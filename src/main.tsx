/**
 * SPA client entry used by the mobile / Capacitor Android build. Boots the
 * same TanStack Router route tree that powers the web build but with a
 * hash-based history so it works from Android's `file://` scheme.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createHashHistory, createRouter } from "@tanstack/react-router";
import { Toaster } from "sonner";

import { routeTree } from "./routeTree.gen";
import { setLanguage } from "./lib/i18n";
import { ensureAppDirectories } from "./services/StorageService";
import { getDatabase } from "./database/provider";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 0 } },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  history: createHashHistory(),
  defaultPreloadStaleTime: 0,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Warm start: initialise storage + database, but never block the first paint.
void ensureAppDirectories().catch((err) => console.error("[boot] mkdir failed", err));
void getDatabase().catch((err) => console.error("[boot] db init failed", err));
setLanguage("en");

const container = document.getElementById("root");
if (!container) throw new Error("#root element not found in index.html");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  </StrictMode>,
);