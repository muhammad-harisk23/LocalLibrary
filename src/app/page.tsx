"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/pdf-store";
import { ThemeProvider } from "next-themes";
import AppShell from "@/components/app/AppShell";

export default function Page() {
  const initialize = useAppStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Register service worker for PWA offline support.
  // Skip in development to prevent SW from interfering with HMR / chunk loading.
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) =>
        console.warn('[SW] Registration failed:', err)
      );
    }
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <AppShell />
    </ThemeProvider>
  );
}
