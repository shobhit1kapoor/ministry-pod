import type { MinistryTask } from "@/lib/church-demo-data";

export const MINISTRY_PLANS_KEY = "ministry-plans-v1";
export const MINISTRY_PLANS_UPDATED_EVENT = "ministry-plans-updated";

export type MinistryPlanTask = {
  title: string;
  team: string;
  owner: string | null;
  due: string | null;
  priority: "High" | "Medium" | "Low";
  reason: string;
  done: boolean;
};

export type MinistryPlanRole = {
  title: string;
  team: string;
  count: number;
  arrival: string | null;
  note: string;
};

export type MinistryPlan = {
  id: string;
  title: string;
  purpose: string;
  date: string;
  time: string;
  location: string;
  audience: string;
  summary: string;
  roles: MinistryPlanRole[];
  tasks: MinistryPlanTask[];
  announcement: string;
  questions: string[];
  careNotes: string[];
  createdAt: string;
};

export function readMinistryPlans(): MinistryPlan[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(MINISTRY_PLANS_KEY) || "[]");
    return Array.isArray(value) ? value.filter((item): item is MinistryPlan => Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.title === "string" && Array.isArray(item.tasks))) : [];
  } catch {
    return [];
  }
}

function writeLocalPlans(plans: MinistryPlan[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MINISTRY_PLANS_KEY, JSON.stringify(plans));
  window.dispatchEvent(new Event(MINISTRY_PLANS_UPDATED_EVENT));
}

export async function loadMinistryPlans(): Promise<MinistryPlan[]> {
  if (typeof window === "undefined") return [];
  try {
    const response = await fetch("/api/ministry-plans", { cache: "no-store" });
    if (!response.ok) throw new Error("Storage unavailable");
    const payload = await response.json();
    if (payload.source !== "local-demo" && Array.isArray(payload.plans)) writeLocalPlans(payload.plans);
    return payload.source === "local-demo" ? readMinistryPlans() : Array.isArray(payload.plans) ? payload.plans : [];
  } catch {
    return readMinistryPlans();
  }
}

export async function saveMinistryPlan(plan: MinistryPlan): Promise<"blob" | "local"> {
  if (typeof window === "undefined") return "local";
  const plans = readMinistryPlans();
  const next = [plan, ...plans.filter((item) => item.id !== plan.id)].slice(0, 40);
  writeLocalPlans(next);
  const response = await fetch("/api/ministry-plans", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plans: next }) });
  if (!response.ok) throw new Error("Saved on this device, but could not sync to the shared workspace.");
  const payload = await response.json();
  return payload.source === "blob" ? "blob" : "local";
}

export function planTasksToMinistryTasks(plans: MinistryPlan[]): MinistryTask[] {
  return plans.flatMap((plan) => plan.tasks.map((task, index) => ({
    key: `${plan.id}-${index + 1}`,
    title: task.title,
    description: `${task.reason || "AI suggested task"} · Plan: ${plan.title}`,
    status: task.done ? "Done" : "To do",
    priority: task.priority,
    assignee: "Unassigned",
    initials: "—",
    team: task.team || "Church team",
    due: task.due || plan.date || "Not set",
    comments: 0,
    origin: "ai-draft",
    suggestedOwner: task.owner || undefined,
  })) as MinistryTask[]);
}
