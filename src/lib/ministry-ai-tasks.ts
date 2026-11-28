import { CHURCH_PEOPLE, type MinistryTask } from "@/lib/church-demo-data";

export const MINISTRY_AI_TASKS_KEY = "ministry-ai-task-drafts-v1";
export const MINISTRY_AI_TASKS_UPDATED_EVENT = "ministry-ai-task-drafts-updated";

export type MinistryAIActionItem = {
  title: string;
  owner: string | null;
  team?: string | null;
  when: string | null;
  reason: string;
};

export function readMinistryAITasks(): MinistryTask[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(MINISTRY_AI_TASKS_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    let migrated = false;
    const teams = [...new Set(CHURCH_PEOPLE.map((person) => person.team))].sort((a, b) => b.length - a.length);
    const tasks = saved.filter((item): item is MinistryTask =>
      item && typeof item === "object" && typeof item.key === "string" && typeof item.title === "string" && item.origin === "ai-draft",
    ).map((task) => {
      const inferredTeam = teams.find((team) => `${task.title} ${task.description}`.toLowerCase().includes(team.toLowerCase()));
      const team = task.team === "Church team" && inferredTeam ? inferredTeam : task.team;
      if (task.assignee !== "Unassigned" || team !== task.team) migrated = true;
      const suggestedOwner = task.suggestedOwner || (task.assignee !== "Unassigned" ? task.assignee : undefined);
      return { ...task, assignee: "Unassigned", initials: "—", team, suggestedOwner };
    });
    if (migrated) window.localStorage.setItem(MINISTRY_AI_TASKS_KEY, JSON.stringify(tasks));
    return tasks;
  } catch {
    return [];
  }
}

export function addMinistryAITasks(items: MinistryAIActionItem[], options: { team: string; projectKey?: string }): MinistryTask[] {
  if (typeof window === "undefined") return [];
  const existing = readMinistryAITasks();
  const seen = new Set(existing.map((task) => `${task.title.trim().toLowerCase()}\u0000${task.team.trim().toLowerCase()}\u0000${task.due.trim().toLowerCase()}\u0000${task.projectKey ?? "general"}`));
  const uniqueItems = items.slice(0, 7).filter((item) => {
    const title = item.title.trim().slice(0, 140);
    if (!title) return false;
    const requestedTeam = CHURCH_PEOPLE.find((person) => person.team === item.team)?.team;
    const team = (requestedTeam ?? options.team) || "Church team";
    const fingerprint = `${title.toLowerCase()}\u0000${team.trim().toLowerCase()}\u0000${(item.when || "Not set").trim().toLowerCase()}\u0000${options.projectKey ?? "general"}`;
    if (seen.has(fingerprint)) return false;
    seen.add(fingerprint);
    return true;
  });
  const timestamp = Date.now().toString(36).toUpperCase();
  const tasks = uniqueItems.map((item, index): MinistryTask => {
    const person = CHURCH_PEOPLE.find((candidate) => candidate.name === item.owner);
    const team = (CHURCH_PEOPLE.find((candidate) => candidate.team === item.team)?.team ?? options.team) || "Church team";
    return {
      key: `AI-${timestamp}-${index + 1}`,
      title: item.title.trim().slice(0, 140),
      description: item.reason || "Suggested by Ministry AI. Review with the ministry lead before assigning.",
      status: "To do",
      priority: "Medium",
      assignee: "Unassigned",
      initials: "—",
      team,
      due: item.when || "Not set",
      comments: 0,
      origin: "ai-draft",
      projectKey: options.projectKey,
      suggestedOwner: person?.name,
    };
  });

  if (tasks.length === 0) return [];
  const updated = [...tasks, ...existing].slice(0, 100);
  window.localStorage.setItem(MINISTRY_AI_TASKS_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event(MINISTRY_AI_TASKS_UPDATED_EVENT));
  return tasks;
}
