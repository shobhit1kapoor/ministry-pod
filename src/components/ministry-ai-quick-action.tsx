"use client";

import { MinistryIcon } from "@/components/foundations/ministry-icon";
import { requestMinistryAI, type MinistryAIAction } from "@/lib/ministry-ai-events";

export function MinistryAIQuickAction({
  action,
  label,
  prompt,
  getContext,
}: {
  action: MinistryAIAction;
  label: string;
  prompt: string;
  getContext?: () => Record<string, unknown>;
}) {
  return (
    <button
      className="mp-secondary-button mp-ai-quick-action"
      onClick={() => requestMinistryAI({ action, prompt, autoRun: true, context: getContext?.() })}
      type="button"
    >
      <MinistryIcon name="spark" size={14} />
      {label}
    </button>
  );
}
