"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";

interface UseInstallPromptReturn {
  /** Whether the native beforeinstallprompt is available (Chrome/Edge/Android) */
  canInstall: boolean;
  /** Whether the app is already installed (running as standalone PWA) */
  isInstalled: boolean;
  /** Call this to trigger the native PWA install prompt */
  triggerInstall: () => Promise<void>;
  /** Whether the browser supports the native PWA install API */
  supportsNativePrompt: boolean;
}

/**
 * Custom hook to manage the PWA install prompt flow.
 *
 * - Listens for the `beforeinstallprompt` event (Chrome/Edge/Android)
 * - Checks `display-mode: standalone` (standard PWA) and
 *   `navigator.standalone` (iOS Safari)
 * - Provides a `triggerInstall` callback to fire the deferred prompt
 * - After a brief timeout, sets `supportsNativePrompt` to false if no event fired
 *   (so the UI can show manual install instructions instead of hiding entirely)
 */
export function useInstallPrompt(): UseInstallPromptReturn {
  const [canInstall, setCanInstall] = useState(false);
  const [supportsNativePrompt, setSupportsNativePrompt] = useState(true);
  const deferredPrompt = useRef<Event | null>(null);
  const installedRef = useRef(false);

  useEffect(() => {
    // Check if already installed (both standard PWA and iOS)
    const isStandalone = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      !!(window.navigator as any).standalone;

    if (isStandalone()) {
      installedRef.current = true;
      setCanInstall(false);
      return;
    }

    // Listen for the beforeinstallprompt event
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault(); // Prevent automatic mini-infobar
      deferredPrompt.current = e;
      setCanInstall(true);
      setSupportsNativePrompt(true);
    };

    // Listen for the app installed event (fired when user accepts the prompt)
    const handleAppInstalled = () => {
      installedRef.current = true;
      setCanInstall(false);
      toast.success("Reading OS installed", {
        description: "Your reading companion is ready. Open it anytime from your home screen.",
        duration: 5000,
      });
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    // If we haven't received beforeinstallprompt within 2 seconds,
    // assume the browser doesn't support the native prompt (Firefox, Safari)
    // or install criteria aren't met. Show manual instructions instead.
    const timeout = setTimeout(() => {
      if (!installedRef.current && !deferredPrompt.current) {
        setSupportsNativePrompt(false);
      }
    }, 2000);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      clearTimeout(timeout);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (!deferredPrompt.current) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prompt = deferredPrompt.current as any;
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;

      if (result.outcome === "accepted") {
        deferredPrompt.current = null;
        setCanInstall(false);
      }
    } catch {
      // Prompt failed or was dismissed — silently handle
    }
  }, []);

  return {
    canInstall,
    isInstalled: installedRef.current,
    triggerInstall,
    supportsNativePrompt,
  };
}
