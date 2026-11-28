/** Browser-only persistence for the fictional, single-device demo workspace. */
export const DEMO_STATE_UPDATED_EVENT = "ministry-demo-state-updated";
export const DEMO_PROJECTS_STORAGE_KEY = "ministry-demo-projects-v1";
export const DEMO_PEOPLE_STORAGE_KEY = "ministry-demo-people-v1";
export const DEMO_SETTINGS_STORAGE_KEY = "ministry-demo-settings-v1";
export const DEMO_ANNOUNCEMENTS_READ_STORAGE_KEY = "ministry-demo-announcements-read-v1";

export function ministryBoardTasksStorageKey(projectKey: string) {
  return `ministry-demo-board-tasks-v1:${projectKey}`;
}

export function readDemoState<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return saved === null ? fallback : saved as T;
  } catch {
    return fallback;
  }
}

export function writeDemoState<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(DEMO_STATE_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}
