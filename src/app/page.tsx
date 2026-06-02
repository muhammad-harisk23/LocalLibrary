"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/pdf-store";
import { ThemeProvider } from "next-themes";
import AppShell from "@/components/app/AppShell";

export default function Page() {
  const initialize = useAppStore((s) => s.initialize);
  const isLoading = useAppStore((s) => s.isLoading);
  const error = useAppStore((s) => (s as any)._initError);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Handle global unhandled errors
  useEffect(() => {
    const handler = (event: PromiseRejectionEvent) => {
      console.error("Unhandled promise rejection:", event.reason);
    };
    const errorhandler = (event: ErrorEvent) => {
      console.error("Global error:", event.error);
    };
    window.addEventListener("unhandledrejection", handler);
    window.addEventListener("error", errorhandler);
    return () => {
      window.removeEventListener("unhandledrejection", handler);
      window.removeEventListener("error", errorhandler);
    };
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <AppShell />
    </ThemeProvider>
  );
}
