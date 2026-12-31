"use client";

import { useEffect } from "react";
import { useToast } from "@/context/ToastContext";
import { DEMO_BLOCKED_MESSAGE } from "@/lib/demo";

/**
 * When a demo account tries something that would change data, the server refuses (see proxy.ts).
 * This shows one friendly message for it, whichever screen the click came from.
 */
export default function DemoModeNotice() {
  const toast = useToast();

  useEffect(() => {
    const original = window.fetch;
    let last = 0;
    window.fetch = async (...args) => {
      const res = await original(...args);
      if (res.status === 403 && res.headers.get("x-demo-blocked") && Date.now() - last > 2500) {
        last = Date.now();
        toast.info("Demo mode", DEMO_BLOCKED_MESSAGE);
      }
      return res;
    };
    return () => {
      window.fetch = original;
    };
  }, [toast]);

  return null;
}
