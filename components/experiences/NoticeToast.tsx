"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import clsx from "clsx";

export type Notice = { text: string; tone: "success" | "error" } | null;

/**
 * 底部居中悬浮胶囊提示，视觉对齐落地页 HeroEditorMockup 的 toast 语言。
 * 只负责展示；自动消失由调用方控制。
 */
export function NoticeToast({ notice }: { notice: Notice }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!notice) {
      setVisible(false);
      return;
    }
    setVisible(false);
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [notice]);

  if (!notice) return null;

  return (
    <div
      role="status"
      className={clsx(
        "fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-landing-dark px-4 py-2 text-[13px] text-white shadow-[0_12px_32px_rgba(42,29,94,0.35)] transition-all duration-300",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      <span
        className={clsx(
          "flex h-4 w-4 items-center justify-center rounded-full",
          notice.tone === "success" ? "bg-signal" : "bg-red-500"
        )}
      >
        {notice.tone === "success" ? (
          <Check size={10} strokeWidth={3.5} />
        ) : (
          <AlertTriangle size={10} strokeWidth={2.5} />
        )}
      </span>
      {notice.text}
    </div>
  );
}
