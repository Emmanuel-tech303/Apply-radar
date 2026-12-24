"use client";

import { useEffect } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __applyRadarInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {
        /* Ignore SW registration errors in restricted contexts */
      });
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      window.__applyRadarInstallPrompt = event as BeforeInstallPromptEvent;
      window.dispatchEvent(new Event("applyradar:install-ready"));
    };

    const onAppInstalled = () => {
      window.__applyRadarInstallPrompt = null;
      window.dispatchEvent(new Event("applyradar:install-ready"));
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  return null;
}
