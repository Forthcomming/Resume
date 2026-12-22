"use client";

import { useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { ConfirmDialog } from "../ConfirmDialog";
import {
  unlinkedPhrasingName,
  type PhrasingTarget,
} from "@/lib/resume/phrasing-usage";

type UsageReference = { id: string; title: string };

type UnlinkRequest = {
  target: PhrasingTarget;
  activeName: string;
  existingNames: readonly string[];
  initialUsedBy: UsageReference[];
  onConfirm: (name: string) => void;
};

type UnlinkDialogState = {
  key: number;
  name: string;
  usedBy: UsageReference[];
  status: "checking" | "ready" | "obsolete";
  onConfirm: (name: string) => void;
};

export function useUnlinkPhrasingConfirmation(
  freshUsageOf: (target: PhrasingTarget) => Promise<UsageReference[]>,
  resumeTitle: string
) {
  const [state, setState] = useState<UnlinkDialogState | null>(null);
  const nextKey = useRef(0);

  const requestUnlink = useCallback(
    (request: UnlinkRequest) => {
      nextKey.current += 1;
      const key = nextKey.current;
      const name = unlinkedPhrasingName(
        request.activeName,
        resumeTitle,
        request.existingNames
      );

      setState({
        key,
        name,
        usedBy: request.initialUsedBy,
        status: "checking",
        onConfirm: request.onConfirm,
      });

      void freshUsageOf(request.target)
        .then((freshUsedBy) => {
          setState((current) =>
            current?.key !== key
              ? current
              : {
                  ...current,
                  usedBy: freshUsedBy,
                  status: freshUsedBy.length > 0 ? "ready" : "obsolete",
                }
          );
        })
        .catch(() => {
          setState((current) =>
            current?.key !== key
              ? current
              : { ...current, usedBy: request.initialUsedBy, status: "ready" }
          );
        });
    },
    [freshUsageOf, resumeTitle]
  );

  const close = useCallback(() => setState(null), []);

  const names = state?.usedBy.map(({ title }) => `「${title}」`).join("、") ?? "";
  const description = state ? (
    state.status === "obsolete" ? (
      <p>这个写法现在没有被其他简历共用，无需取消。</p>
    ) : (
      <>
        <p>
          取消共用后，当前简历改用新写法「{state.name}」，之后的修改不会影响{names}。
          <br />
          原写法仍保留，可随时切回。
        </p>
        {state.status === "checking" ? (
          <p className="mt-2 flex items-center gap-1.5 text-ink-soft">
            <Loader2 size={12} className="animate-spin" />
            正在确认最新共用状态…
          </p>
        ) : null}
      </>
    )
  ) : undefined;

  const dialog = (
    <ConfirmDialog
      open={state !== null}
      title="取消共用写法？"
      description={description}
      confirmLabel="取消共用"
      cancelLabel={state?.status === "obsolete" ? "知道了" : "取消"}
      busy={state?.status === "checking"}
      busyLabel="确认中…"
      onConfirm={
        state?.status === "checking" || state?.status === "ready"
          ? () => {
              if (state.status !== "ready") return;
              state.onConfirm(state.name);
              setState(null);
            }
          : undefined
      }
      onClose={close}
    />
  );

  return { requestUnlink, unlinkDialog: dialog };
}
