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

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <AppShell />
    </ThemeProvider>
  );
}
