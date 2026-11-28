export const COMMUNITY_NEED_CATEGORIES = [
  "Belonging and friendship",
  "Food and essentials",
  "Youth and families",
  "Practical help",
  "Learning and work",
  "Serving together",
] as const;

export type CommunityNeedCategory = (typeof COMMUNITY_NEED_CATEGORIES)[number];
export type CommunityPulseEntry = {
  id: string;
  category: CommunityNeedCategory;
  note: string;
  createdAt: string;
  source: "demo" | "local";
};

export const COMMUNITY_PRIORITY_POLL = {
  question: "What should New Mercy explore next?",
  options: [
    { id: "pantry-pickup", label: "Monthly pantry pickup", detail: "Make groceries and household basics easier to access.", sampleVotes: 8 },
    { id: "family-evening", label: "Low-cost family evening", detail: "Create an easy, welcoming activity for children and caregivers.", sampleVotes: 6 },
    { id: "neighbor-meal", label: "Community meal", detail: "Bring neighbors together over a shared meal.", sampleVotes: 5 },
  ],
} as const;

export type CommunityPriorityId = (typeof COMMUNITY_PRIORITY_POLL.options)[number]["id"];

export const COMMUNITY_PULSE_STORAGE_KEY = "ministry-community-pulse-v1";
export const COMMUNITY_PULSE_UPDATED_EVENT = "ministry-community-pulse-updated";
export const COMMUNITY_PRIORITY_VOTE_STORAGE_KEY = "ministry-community-priority-vote-v1";
export const COMMUNITY_PRIORITY_VOTE_UPDATED_EVENT = "ministry-community-priority-vote-updated";

export const SAMPLE_COMMUNITY_PULSE: CommunityPulseEntry[] = [
  { id: "sample-1", category: "Food and essentials", note: "A few neighbors could use a reliable place to find groceries and household basics.", createdAt: "2026-11-17T12:00:00.000Z", source: "demo" },
  { id: "sample-2", category: "Youth and families", note: "Parents asked about an affordable evening activity for middle-school students.", createdAt: "2026-11-16T12:00:00.000Z", source: "demo" },
  { id: "sample-3", category: "Belonging and friendship", note: "New people want a low-pressure way to meet others after Sunday service.", createdAt: "2026-11-15T12:00:00.000Z", source: "demo" },
  { id: "sample-4", category: "Practical help", note: "Some neighbors asked whether anyone can help with small household errands.", createdAt: "2026-11-14T12:00:00.000Z", source: "demo" },
  { id: "sample-5", category: "Food and essentials", note: "A monthly pantry pickup would make planning easier for local families.", createdAt: "2026-11-13T12:00:00.000Z", source: "demo" },
  { id: "sample-6", category: "Learning and work", note: "People would value a basic resume and job-search workshop.", createdAt: "2026-11-12T12:00:00.000Z", source: "demo" },
  { id: "sample-7", category: "Youth and families", note: "Families are looking for a welcoming event that younger children can attend together.", createdAt: "2026-11-11T12:00:00.000Z", source: "demo" },
  { id: "sample-8", category: "Serving together", note: "People want a simple way to see one-time volunteer opportunities without joining a committee.", createdAt: "2026-11-10T12:00:00.000Z", source: "demo" },
];

function isCategory(value: unknown): value is CommunityNeedCategory {
  return typeof value === "string" && COMMUNITY_NEED_CATEGORIES.includes(value as CommunityNeedCategory);
}

export function readCommunityPulse(): CommunityPulseEntry[] {
  if (typeof window === "undefined") return SAMPLE_COMMUNITY_PULSE;
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(COMMUNITY_PULSE_STORAGE_KEY) ?? "null");
    if (!Array.isArray(saved)) return SAMPLE_COMMUNITY_PULSE;
    const entries = saved.slice(0, 40).flatMap((item): CommunityPulseEntry[] => {
      if (!item || typeof item !== "object") return [];
      const entry = item as Partial<CommunityPulseEntry>;
      if (!isCategory(entry.category) || typeof entry.note !== "string") return [];
      return [{
        id: typeof entry.id === "string" ? entry.id.slice(0, 80) : crypto.randomUUID(),
        category: entry.category,
        note: entry.note.slice(0, 350),
        createdAt: typeof entry.createdAt === "string" ? entry.createdAt : new Date(0).toISOString(),
        source: entry.source === "local" ? "local" : "demo",
      }];
    });
    if (!entries.length) return SAMPLE_COMMUNITY_PULSE;

    // Keep the clearly fictional starter examples visible even if an older or
    // cleared browser record contains only locally added notes.
    const demoEntries = entries.filter((entry) => entry.source === "demo");
    const localEntries = entries.filter((entry) => entry.source === "local");
    return [...localEntries, ...(demoEntries.length ? demoEntries : SAMPLE_COMMUNITY_PULSE)].slice(0, 40);
  } catch {
    return SAMPLE_COMMUNITY_PULSE;
  }
}

export function addCommunityPulseFeedback(category: CommunityNeedCategory, note: string): CommunityPulseEntry[] {
  if (typeof window === "undefined") return [];
  const entry: CommunityPulseEntry = {
    id: crypto.randomUUID(),
    category,
    note: note.trim().slice(0, 350),
    createdAt: new Date().toISOString(),
    source: "local",
  };
  const next = [entry, ...readCommunityPulse()].slice(0, 40);
  window.localStorage.setItem(COMMUNITY_PULSE_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(COMMUNITY_PULSE_UPDATED_EVENT));
  return next;
}

export function readCommunityPriorityVote(): CommunityPriorityId | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(COMMUNITY_PRIORITY_VOTE_STORAGE_KEY);
    return COMMUNITY_PRIORITY_POLL.options.some((option) => option.id === saved)
      ? saved as CommunityPriorityId
      : null;
  } catch {
    return null;
  }
}

export function saveCommunityPriorityVote(optionId: CommunityPriorityId): boolean {
  if (typeof window === "undefined" || !COMMUNITY_PRIORITY_POLL.options.some((option) => option.id === optionId)) return false;
  try {
    window.localStorage.setItem(COMMUNITY_PRIORITY_VOTE_STORAGE_KEY, optionId);
    window.dispatchEvent(new Event(COMMUNITY_PRIORITY_VOTE_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function readCommunityPriorityVoteSummary() {
  const savedVote = readCommunityPriorityVote();
  return {
    question: COMMUNITY_PRIORITY_POLL.question,
    options: COMMUNITY_PRIORITY_POLL.options.map((option) => ({
      label: option.label,
      sampleVotes: option.sampleVotes + (savedVote === option.id ? 1 : 0),
    })),
    localChoiceSaved: Boolean(savedVote),
    dataLimit: "Fictional starter tally plus at most one choice saved in this browser; not an aggregate or representative community poll.",
  };
}
