export type MinistryAIAction = "operations-review" | "task-plan" | "event-plan" | "announcement" | "volunteer-followup" | "community-insights";

export type MinistryAIRequest = {
  action: MinistryAIAction;
  prompt: string;
  autoRun?: boolean;
  context?: Record<string, unknown>;
};

export const MINISTRY_AI_OPEN_EVENT = "ministry-ai:open";

export function requestMinistryAI(request: MinistryAIRequest) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<MinistryAIRequest>(MINISTRY_AI_OPEN_EVENT, { detail: request }));
}
