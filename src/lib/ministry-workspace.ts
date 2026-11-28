import { SAMPLE_VOLUNTEERS, type RoleId, type VolunteerId } from "@/lib/pod-data";

export const WORKSPACE_STORAGE_KEY = "ministry-pod-workspace-v1";
export const WORKSPACE_UPDATED_EVENT = "ministry-pod-workspace-updated";

export type WorkspaceRoleId = RoleId | "sound-booth" | "sunday-coffee";
export type AssignmentStatus = "open" | "suggested" | "pending" | "confirmed" | "swap-requested" | "served" | "missed";

export type WorkspaceAssignment = {
  roleId: WorkspaceRoleId;
  volunteerId: VolunteerId | null;
  status: AssignmentStatus;
  requestedBy?: VolunteerId;
  response?: "invitation" | "interest";
  invitationDraft?: string;
};

export type WorkspaceState = {
  assignments: Record<string, WorkspaceAssignment[]>;
  availability: Record<string, Record<string, boolean>>;
  rsvps: Record<string, boolean>;
  closeout: Record<string, "served" | "missed">;
  selectedVolunteerId: VolunteerId;
};

export const SERVICE_WEEKS = [
  { date: "2026-11-08", label: "Nov 8", fullDate: "Sunday, November 8, 2026", time: "9:00 AM", past: true },
  { date: "2026-11-15", label: "Nov 15", fullDate: "Sunday, November 15, 2026", time: "9:00 AM", past: true },
  { date: "2026-11-22", label: "Nov 22", fullDate: "Sunday, November 22, 2026", time: "9:00 AM", past: true },
  { date: "2026-11-29", label: "Nov 29", fullDate: "Sunday, November 29, 2026", time: "9:00 AM", past: false },
] as const;

export const ROLE_INFO: Record<WorkspaceRoleId, { title: string; team: string; time: string; skill?: string }> = {
  "kids-check-in": { title: "Kids check-in", team: "Kids team", time: "8:40–10:15 AM", skill: "kids check-in" },
  "welcome-desk": { title: "Welcome desk", team: "Hospitality", time: "8:30–9:30 AM", skill: "welcome desk" },
  "sound-booth": { title: "Sound booth", team: "Production", time: "8:15–10:30 AM", skill: "sound" },
  "sunday-coffee": { title: "Sunday coffee", team: "Hospitality", time: "8:00–10:45 AM", skill: "coffee" },
};

const makeAssignments = (entries: WorkspaceAssignment[]) => entries;

export function defaultWorkspaceState(): WorkspaceState {
  return {
    assignments: {
      "2026-11-08": makeAssignments([
        { roleId: "kids-check-in", volunteerId: "esther", status: "served" },
        { roleId: "welcome-desk", volunteerId: "joel", status: "served" },
        { roleId: "sound-booth", volunteerId: "aaron", status: "served" },
        { roleId: "sunday-coffee", volunteerId: "maya", status: "served" },
      ]),
      "2026-11-22": makeAssignments([
        { roleId: "kids-check-in", volunteerId: null, status: "open" },
        { roleId: "welcome-desk", volunteerId: null, status: "open" },
        { roleId: "sound-booth", volunteerId: "aaron", status: "confirmed" },
        { roleId: "sunday-coffee", volunteerId: "maya", status: "confirmed" },
      ]),
      "2026-11-15": makeAssignments([
        { roleId: "kids-check-in", volunteerId: "esther", status: "served" },
        { roleId: "welcome-desk", volunteerId: "joel", status: "served" },
        { roleId: "sound-booth", volunteerId: "aaron", status: "served" },
        { roleId: "sunday-coffee", volunteerId: "maya", status: "served" },
      ]),
      "2026-11-29": makeAssignments([
        { roleId: "kids-check-in", volunteerId: null, status: "open" },
        { roleId: "welcome-desk", volunteerId: null, status: "open" },
        { roleId: "sound-booth", volunteerId: "aaron", status: "confirmed" },
        { roleId: "sunday-coffee", volunteerId: "maya", status: "confirmed" },
      ]),
    },
    availability: {},
    rsvps: {},
    closeout: {},
    selectedVolunteerId: "esther",
  };
}

export function readWorkspaceState(): WorkspaceState {
  if (typeof window === "undefined") return defaultWorkspaceState();
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return defaultWorkspaceState();
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const defaults = defaultWorkspaceState();
    return {
      ...defaults,
      ...parsed,
      assignments: { ...defaults.assignments, ...(parsed.assignments ?? {}) },
      availability: parsed.availability ?? {},
      rsvps: parsed.rsvps ?? {},
      closeout: parsed.closeout ?? {},
      selectedVolunteerId: SAMPLE_VOLUNTEERS.some((person) => person.id === parsed.selectedVolunteerId)
        ? parsed.selectedVolunteerId as VolunteerId
        : defaults.selectedVolunteerId,
    };
  } catch {
    return defaultWorkspaceState();
  }
}

export function writeWorkspaceState(state: WorkspaceState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event(WORKSPACE_UPDATED_EVENT));
}

export function setApprovedAssignments(date: string, assignments: { roleId: string; volunteerId: string; invitationDraft?: string }[]) {
  if (typeof window === "undefined") return;
  const state = readWorkspaceState();
  const dateAssignments = state.assignments[date] ?? [];
  for (const suggestion of assignments) {
    const role = dateAssignments.find((item) => item.roleId === suggestion.roleId);
    if (role) {
      role.volunteerId = suggestion.volunteerId as VolunteerId;
      role.status = "suggested";
      role.response = undefined;
      role.invitationDraft = suggestion.invitationDraft;
    }
  }
  state.assignments[date] = dateAssignments;
  writeWorkspaceState(state);
}

