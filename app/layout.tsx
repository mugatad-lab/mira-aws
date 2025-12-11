import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { AppStateProvider } from "@/hooks/use-app-state";
import { ClientOnly } from "@/components/ui/client-only";
import { Toaster } from "@/components/ui/toaster";
import PointerEventsGuard from "@/components/ui/pointer-events-guard";
import { QueryProvider } from "@/providers/query-provider";

export const metadata: Metadata = {
  title: "Mira",
  description: "Mira",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" sizes="any" type="image/svg+xml" />
        <style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              /** ===== Run bootstrap (sets run_id) ===== */
              const RUN_ID_KEY = "current_run_id"; // we'll store under this key; also expose window.RUN_ID
              
              async function bootstrapRun() {
                const url = new URL(window.location.href);
                const urlRun = url.searchParams.get("run_id"); // may be null
                const storedRun = localStorage.getItem(RUN_ID_KEY); // may be null
                
                if (url.pathname.startsWith("/api/v1")) {
                  return;
                }
                
                // Decide the run_id to use:
                let runId = urlRun || storedRun || "00000000-0000-0000-0000-000000000000";
                
                // If URL provided a run_id and it's different from stored, start fresh
                // Only clear localStorage in testing scenarios (when run_id looks like a test UUID)
                if (urlRun && urlRun !== storedRun) {
                  // Only clear if this looks like a test run (UUID format) or explicit test mode
                  const isTestRun = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(urlRun) || 
                                   urlRun.startsWith('test-') || 
                                   window.location.search.includes('clear=true');
                  
                  if (isTestRun) {
                    localStorage.clear();
                    console.log('🧹 Cleared localStorage for test run:', urlRun);
                  }
                  localStorage.setItem(RUN_ID_KEY, urlRun);
                  runId = urlRun;
                } else {
                  // Ensure it's persisted when coming from storedRun or default
                  localStorage.setItem(RUN_ID_KEY, runId);
                }
                
                // Make it visible globally if you want to read it elsewhere quickly
                window.RUN_ID = runId;
                
                // Idempotent registration on the server (safe to fail and continue)
                try {
                  await fetch("/api/v1/run/init", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ run_id: runId }),
                  });
                  console.log('✅ Run registered with server:', runId);
                } catch (e) {
                  // Non-fatal: the app can still run; mirror writes will retry later
                  console.warn("run/init failed:", e);
                }
                
                // Clean the URL (remove run_id param, keep other params/hash)
                if (urlRun) {
                  url.searchParams.delete("run_id");
                  const newQuery = url.searchParams.toString();
                  const cleaned = url.pathname + (newQuery ? \`?\${newQuery}\` : "") + (url.hash || "");
                  window.history.replaceState({}, "", cleaned);
                }
              }
              
              // Run bootstrap when DOM is ready
              if (document.readyState === "loading") {
                document.addEventListener("DOMContentLoaded", bootstrapRun);
              } else {
                bootstrapRun();
              }
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <ClientOnly
          fallback={
            <div className="flex h-screen items-center justify-center">
              Loading...
            </div>
          }
        >
          <QueryProvider>
            <AppStateProvider>
              {children}
              <Toaster />
              <PointerEventsGuard />
            </AppStateProvider>
          </QueryProvider>
        </ClientOnly>
      </body>
    </html>
  );
}
