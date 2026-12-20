"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  bootstrapCloudSession,
  ensureAnonymousSession,
} from "@/lib/auth/anonymous";
import { setEnteredCookie } from "@/lib/auth/entered-cookie";

interface EnterSystemButtonProps {
  className?: string;
  children: ReactNode;
}

/** Landing CTA: establish an anonymous session when available, then dashboard. */
export function EnterSystemButton({
  className,
  children,
}: EnterSystemButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const enterDashboard = async () => {
    setBusy(true);
    // Establish the auth cookie before navigation when cloud auth is available;
    // local-only mode returns null immediately and should not block entry.
    await ensureAnonymousSession().catch(() => null);
    // Migration remains in the background; dashboard's EnsureAnonymousSession is
    // also idempotent if this is interrupted by navigation.
    void bootstrapCloudSession().catch(() => undefined);
    setEnteredCookie();
    router.push("/dashboard");
    router.refresh();
  };

  const handleClick = () => {
    if (busy) return;
    void enterDashboard();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={className}
      >
        {children}
      </button>
      {busy && mounted
        ? createPortal(
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" />
              <div
                role="status"
                aria-live="polite"
                className="glass-panel relative flex w-full max-w-sm flex-col items-center gap-3 rounded-[20px] px-6 py-8"
              >
                <Loader2
                  size={28}
                  strokeWidth={2}
                  className="animate-spin text-landing-ink"
                />
                <p className="text-[16px] font-semibold text-landing-ink">
                  正在进入…
                </p>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
