"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { MinistryIcon } from "@/components/foundations/ministry-icon";
import {
  CHURCH_EVENTS,
  CHURCH_PEOPLE,
  MINISTRY_PROJECTS,
  MINISTRY_PROJECT_TASKS,
  STARTER_MINISTRY_TASKS,
  UPCOMING_SERVICES,
} from "@/lib/church-demo-data";
import { SAMPLE_VOLUNTEERS } from "@/lib/pod-data";
import { readCommunityPulse, readCommunityPriorityVoteSummary } from "@/lib/community-pulse";
import { readWorkspaceState, ROLE_INFO } from "@/lib/ministry-workspace";
import { addMinistryAITasks, readMinistryAITasks } from "@/lib/ministry-ai-tasks";
import { MINISTRY_AI_OPEN_EVENT, type MinistryAIAction, type MinistryAIRequest } from "@/lib/ministry-ai-events";
import styles from "./ministry-ai-assistant.module.css";

type Action = MinistryAIAction;
type ActionItem = { title: string; owner: string | null; team?: string | null; when: string | null; reason: string };
type Result = { summary: string; actions: ActionItem[]; draft: string | null; cautions: string[] };
type StageState = "ready" | "working" | "done" | "error";
type SavedDraft = { id: string; savedAt: string; page: string; action: Action; result: Result };

const ACTIONS: Record<Action, { label: string; description: string; placeholder: string }> = {
  "operations-review": {
    label: "Find gaps & next steps",
    description: "Review visible church work and sort the next few actions.",
    placeholder: "What should the team prioritize or watch for? (optional)",
  },
  "task-plan": {
    label: "Turn notes into tasks",
    description: "Convert a ministry goal or meeting notes into clear work items.",
    placeholder: "Paste notes or describe the goal. Include dates only if you know them.",
  },
  "event-plan": {
    label: "Build an event run sheet",
    description: "Create a practical checklist and sequence for a gathering.",
    placeholder: "What is the gathering, who is it for, and what must happen?",
  },
  announcement: {
    label: "Draft a church update",
    description: "Write a welcoming announcement from the facts you provide.",
    placeholder: "Who is this for, what should they know, and what should they do?",
  },
  "volunteer-followup": {
    label: "Prepare volunteer follow-ups",
    description: "Find fair follow-ups and draft a no-pressure invitation.",
    placeholder: "Which service, role, or team needs a follow-up? (optional)",
  },
  "community-insights": {
    label: "Listen to community needs",
    description: "Find repeated themes in anonymous feedback and suggest grounded ways to respond.",
    placeholder: "What local question or concern should the team keep in mind? (optional)",
  },
};

function actionsForPage(pathname: string): Action[] {
  if (pathname === "/community-pulse") return ["community-insights", "event-plan", "operations-review"];
  if (pathname === "/ministry-council") return ["operations-review", "community-insights", "volunteer-followup"];
  if (pathname === "/announcements") return ["announcement", "event-plan", "operations-review"];
  if (pathname === "/service") return ["operations-review", "volunteer-followup", "task-plan"];
  if (pathname === "/people" || pathname === "/my-serving") return ["volunteer-followup", "operations-review", "task-plan"];
  if (pathname === "/calendar" || pathname === "/church-life") return ["event-plan", "announcement", "operations-review"];
  if (pathname.startsWith("/projects") || pathname === "/tasks") return ["task-plan", "operations-review", "event-plan"];
  if (pathname === "/reports") return ["operations-review", "task-plan", "event-plan"];
  return ["operations-review", "task-plan", "event-plan", "announcement"];
}

function pageContext(pathname: string) {
  const projectSlug = pathname.match(/^\/projects\/([^/]+)/)?.[1];
  const project = projectSlug ? MINISTRY_PROJECTS.find((item) => item.href.split("/")[2] === projectSlug) : undefined;
  const tasks = projectSlug
    ? projectSlug === "sunday-service" ? STARTER_MINISTRY_TASKS : MINISTRY_PROJECT_TASKS[projectSlug] ?? []
    : pathname === "/tasks" ? STARTER_MINISTRY_TASKS : STARTER_MINISTRY_TASKS.filter((item) => item.status !== "Done");
  const aiTasks = readMinistryAITasks().filter((task) => !projectSlug || task.projectKey === project?.key);
  const context: Record<string, unknown> = {
    projects: project ? [project] : pathname.startsWith("/projects") || pathname === "/" ? MINISTRY_PROJECTS : [],
    tasks: [...tasks, ...aiTasks].slice(0, 9).map(({ key, title, description, status, priority, assignee, suggestedOwner, team, due, origin }) => ({ key, title, description, status, priority, assignee, suggestedOwner, team, due, origin })),
  };

  if (pathname === "/calendar" || pathname === "/church-life" || pathname === "/" || pathname === "/reports") {
    context.events = CHURCH_EVENTS.map(({ title, description, date, time, place, team }) => ({ title, description, date, time, place, team }));
    context.services = UPCOMING_SERVICES;
  }

  if (pathname === "/people" || pathname === "/my-serving" || pathname === "/service") {
    context.people = CHURCH_PEOPLE.map(({ name, initials, team, role, status }) => ({ name, initials, team, role, status }));
  }

  if (pathname === "/" || pathname === "/reports") {
    context.coverageSnapshot = [
      { team: "Worship", filled: 16, total: 17 },
      { team: "Hospitality", filled: 9, total: 11 },
      { team: "Kids ministry", filled: 8, total: 11 },
      { team: "Production", filled: 6, total: 6 },
    ];
  }

  if (pathname === "/community-pulse") {
    context.communityPulse = readCommunityPulse().slice(0, 20).map(({ category, note, source }) => ({ category, note: note.slice(0, 250), source }));
    context.communityPulseDemoNote = "Entries marked demo are fictional examples, not real community findings.";
    context.communityPriorityPoll = readCommunityPriorityVoteSummary();
  }

  if (pathname === "/" || pathname === "/service" || pathname === "/my-serving") {
    const state = readWorkspaceState();
    const savedDate = typeof window === "undefined" ? null : window.localStorage.getItem("ministry-selected-service-date-v1");
    const serviceDate = savedDate === "2026-11-29" ? savedDate : "2026-11-29";
    const assignments = state.assignments[serviceDate] ?? [];
    const serviceRoles = assignments.map((assignment) => ({
      role: ROLE_INFO[assignment.roleId].title,
      team: ROLE_INFO[assignment.roleId].team,
      time: ROLE_INFO[assignment.roleId].time,
      volunteer: SAMPLE_VOLUNTEERS.find((person) => person.id === assignment.volunteerId)?.name ?? null,
      status: assignment.status,
    }));
    context.serviceDate = serviceDate;
    context.serviceRoles = serviceRoles;

    if (pathname === "/my-serving") {
      const volunteer = SAMPLE_VOLUNTEERS.find((person) => person.id === state.selectedVolunteerId) ?? SAMPLE_VOLUNTEERS[0];
      context.volunteer = { name: volunteer.name, availability: state.availability[serviceDate]?.[volunteer.id] === undefined ? volunteer.availability : state.availability[serviceDate][volunteer.id] ? "available" : "unavailable" };
      context.myServingRoles = serviceRoles.filter((role) => role.volunteer === volunteer.name);
    }
  }

  return context;
}

function initialStages(): Record<"context" | "agent" | "review", StageState> {
  return { context: "ready", agent: "ready", review: "ready" };
}

function inferMinistryTeam(text: string) {
  const haystack = text.toLowerCase();
  const teams = [...new Set(CHURCH_PEOPLE.map((person) => person.team))].sort((a, b) => b.length - a.length);
  return teams.find((team) => haystack.includes(team.toLowerCase())) ?? null;
}

export default function MinistryAIAssistant({ pageTitle, showLauncher = true }: { pageTitle: string; showLauncher?: boolean }) {
  const pathname = usePathname() || "/";
  const availableActions = useMemo(() => actionsForPage(pathname), [pathname]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<Action>(availableActions[0] ?? "operations-review");
  const [prompt, setPrompt] = useState("");
  const [runState, setRunState] = useState<"idle" | "running" | "complete" | "error">("idle");
  const [stages, setStages] = useState(initialStages);
  const [result, setResult] = useState<Result | null>(null);
  const [model, setModel] = useState("");
  const [tokens, setTokens] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>([]);
  const [addedTaskCount, setAddedTaskCount] = useState(0);
  const [contextOverride, setContextOverride] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const openAssistant = useCallback(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("ministry-ai-drafts-v1") ?? "[]");
      setSavedDrafts(Array.isArray(saved) ? saved.slice(0, 30) : []);
    } catch {
      setSavedDrafts([]);
    }
    setIsOpen(true);
  }, []);

  const executeAction = useCallback(async (action: Action, notes: string, override?: Record<string, unknown> | null) => {
    if (runState === "running") return;
    setRunState("running");
    setError("");
    setNotice("");
    setAddedTaskCount(0);
    setResult(null);
    setModel("");
    setTokens(0);
    setStages({ context: "working", agent: "ready", review: "ready" });

    const context = { ...pageContext(pathname), ...(override === undefined ? contextOverride ?? {} : override ?? {}) };
    setStages({ context: "done", agent: "working", review: "ready" });

    try {
      const response = await fetch("/api/ministry-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          page: pageTitle,
          prompt: notes.trim() || undefined,
          context,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof payload?.error === "string" ? payload.error : "Ministry AI could not complete that action.");
      if (payload?.action !== action || !payload?.result || typeof payload.result.summary !== "string" || !Array.isArray(payload.result.actions)) {
        throw new Error("Ministry AI returned an incomplete result. Try the action again.");
      }

      setStages({ context: "done", agent: "done", review: "working" });
      const checked: Result = {
        summary: payload.result.summary,
        actions: payload.result.actions,
        draft: typeof payload.result.draft === "string" ? payload.result.draft : null,
        cautions: Array.isArray(payload.result.cautions) ? payload.result.cautions : [],
      };
      setResult(checked);
      setModel(typeof payload.model === "string" ? payload.model : "DeepSeek");
      setTokens(Number(payload.usage?.totalTokens) || 0);
      setStages({ context: "done", agent: "done", review: "done" });
      setRunState("complete");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Ministry AI could not complete that action. Try again.";
      setError(message);
      setStages((current) => ({ ...current, agent: "error" }));
      setRunState("error");
    }
  }, [contextOverride, pageTitle, pathname, runState]);

  function runAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executeAction(selectedAction, prompt);
  }

  useEffect(() => {
    function handleAIRequest(event: Event) {
      const request = (event as CustomEvent<MinistryAIRequest>).detail;
      if (!request || !availableActions.includes(request.action)) return;
      const requestContext = request.context ?? null;
      setSelectedAction(request.action);
      setPrompt(request.prompt);
      setContextOverride(requestContext);
      setRunState("idle");
      setStages(initialStages());
      setResult(null);
      setModel("");
      setTokens(0);
      setError("");
      setNotice("");
      setAddedTaskCount(0);
      openAssistant();
      if (request.autoRun) void executeAction(request.action, request.prompt, requestContext);
    }

    window.addEventListener(MINISTRY_AI_OPEN_EVENT, handleAIRequest);
    return () => window.removeEventListener(MINISTRY_AI_OPEN_EVENT, handleAIRequest);
  }, [availableActions, executeAction, openAssistant]);

  async function copyText(text: string, successMessage: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(successMessage);
    } catch {
      setError("The browser could not copy this result.");
    }
  }

  function saveDraft() {
    if (!result) return;
    try {
      const key = "ministry-ai-drafts-v1";
      const existing = JSON.parse(window.localStorage.getItem(key) ?? "[]");
      const drafts = Array.isArray(existing) ? existing : [];
      const entry: SavedDraft = { id: crypto.randomUUID(), savedAt: new Date().toISOString(), page: pageTitle, action: selectedAction, result };
      drafts.unshift(entry);
      const nextDrafts = drafts.slice(0, 30) as SavedDraft[];
      window.localStorage.setItem(key, JSON.stringify(nextDrafts));
      setSavedDrafts(nextDrafts);
      setNotice("Saved as a draft in this browser. It has not changed a church record.");
    } catch {
      setError("Could not save this draft in the browser.");
    }
  }

  function addResultTasks() {
    if (!result?.actions.length) return;
    const projectSlug = pathname.match(/^\/projects\/([^/]+)/)?.[1];
    const project = projectSlug ? MINISTRY_PROJECTS.find((item) => item.href.split("/")[2] === projectSlug) : undefined;
    try {
      const summaryTeam = inferMinistryTeam(result.summary);
      const tasks = addMinistryAITasks(result.actions.map((item) => ({
        ...item,
        team: item.team ?? inferMinistryTeam(`${item.title} ${item.reason}`) ?? summaryTeam,
      })), { team: project?.team ?? summaryTeam ?? "Church team", projectKey: project?.key });
      if (tasks.length === 0) {
        setNotice("These draft tasks are already in the Tasks list.");
        return;
      }
      setAddedTaskCount(tasks.length);
      setNotice(`Added ${tasks.length} reviewable task draft${tasks.length === 1 ? "" : "s"} to Tasks in this browser.`);
    } catch {
      setError("Could not save these task drafts in this browser.");
    }
  }

  const stageLabel: Record<StageState, string> = { ready: "Ready", working: "Working", done: "Done", error: "Needs attention" };
  const actionLabel = ACTIONS[selectedAction].label;
  const resultText = result
    ? [result.summary, ...result.actions.map((item, index) => `${index + 1}. ${item.title}${item.owner ? ` — ${item.owner}` : ""}${item.when ? ` · ${item.when}` : ""}${item.reason ? `: ${item.reason}` : ""}`), result.draft ? `\nDraft:\n${result.draft}` : ""].filter(Boolean).join("\n")
    : "";

  return (
    <>
      {showLauncher && <button aria-expanded={isOpen} aria-haspopup="dialog" className={styles.launch} onClick={openAssistant} type="button">
        <MinistryIcon name="spark" size={15} /> <span>Ministry AI</span>
      </button>}
      {isOpen && <div className={styles.scrim} onMouseDown={(event) => { if (event.target === event.currentTarget) setIsOpen(false); }}>
        <aside aria-labelledby="ministry-ai-title" aria-modal="true" className={styles.panel} role="dialog">
          <header className={styles.header}>
            <span className={styles.mark}><MinistryIcon name="spark" size={18} /></span>
            <div className={styles.headerCopy}>
              <span className={styles.eyebrow}>DEEPSEEK · CHURCH OPERATIONS</span>
              <h2 id="ministry-ai-title">Ministry AI</h2>
              <p>Page: {pageTitle}</p>
            </div>
            <button aria-label="Close Ministry AI" className={styles.close} onClick={() => setIsOpen(false)} type="button">×</button>
          </header>

          <div className={styles.disclosure}>Sends this page’s demo details and your notes to DeepSeek. You can add task drafts to this browser’s Tasks list; nothing is sent to people or written to a real church system.</div>

          <div className={styles.actionList} aria-label="Choose an AI action">
            {availableActions.map((action) => <button aria-pressed={selectedAction === action} className={`${styles.actionChoice}${selectedAction === action ? ` ${styles.actionSelected}` : ""}`} key={action} onClick={() => { setSelectedAction(action); setRunState("idle"); setStages(initialStages()); setResult(null); setError(""); setNotice(""); setAddedTaskCount(0); }} type="button">
              <strong>{ACTIONS[action].label}</strong><span>{ACTIONS[action].description}</span>
            </button>)}
          </div>

          <form className={styles.form} onSubmit={(event) => void runAction(event)}>
            <label htmlFor="ministry-ai-notes">Add the goal or notes</label>
            <textarea id="ministry-ai-notes" onChange={(event) => setPrompt(event.target.value)} placeholder={ACTIONS[selectedAction].placeholder} rows={3} value={prompt} />
            <button className={styles.runButton} disabled={runState === "running"} type="submit"><MinistryIcon name={runState === "running" ? "clock" : "spark"} size={15} />{runState === "running" ? "Working…" : runState === "complete" ? "Run again" : `Run ${actionLabel.toLowerCase()}`}</button>
          </form>

          <div aria-live="polite" className={styles.stages}>
            {([
              ["context", "Page context"],
              ["agent", "DeepSeek agent"],
              ["review", "Output check"],
            ] as const).map(([key, label]) => <div className={`${styles.stage} ${stages[key] === "working" ? styles.stageWorking : ""} ${stages[key] === "done" ? styles.stageDone : ""} ${stages[key] === "error" ? styles.stageError : ""}`} key={key}>
              <strong>{label}</strong><span>{stageLabel[stages[key]]}</span>
            </div>)}
          </div>

          {savedDrafts.length > 0 && <section className={styles.savedDrafts} aria-label="Saved AI drafts">
            <div className={styles.savedDraftsHead}><strong>Saved drafts</strong><span>{savedDrafts.length} in this browser</span></div>
            {savedDrafts.slice(0, 3).map((draft) => <button className={styles.savedDraft} key={draft.id} onClick={() => {
              setSelectedAction(draft.action);
              setResult(draft.result);
              setModel("Saved draft");
              setTokens(0);
              setStages({ context: "done", agent: "done", review: "done" });
              setRunState("complete");
              setError("");
              setNotice("");
            }} type="button"><strong>{draft.result.summary}</strong><span>{draft.page} · {ACTIONS[draft.action].label}</span></button>)}
          </section>}

          {error && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p className={styles.notice} role="status">{notice}</p>}

          {runState === "complete" && result && <section className={styles.result} aria-label="AI result">
            <div className={styles.resultHead}><div><span className={styles.eyebrow}>REVIEW BEFORE APPLYING</span><h3>{actionLabel}</h3></div><small>{model}{tokens ? ` · ${tokens} tokens` : ""}</small></div>
            <p className={styles.summary}>{result.summary}</p>
            {result.actions.length > 0 && <ol className={styles.resultList}>{result.actions.map((item, index) => <li key={`${item.title}-${index}`}><strong>{item.title}</strong><span>{[item.owner, item.when].filter(Boolean).join(" · ") || "No owner or date assumed"}</span>{item.reason && <p>{item.reason}</p>}</li>)}</ol>}
            {result.draft && <div className={styles.messageDraft}><span className={styles.eyebrow}>DRAFT · NOT SENT</span><p>{result.draft}</p><button onClick={() => void copyText(result.draft!, "Draft copied. Nothing was sent.")} type="button">Copy draft</button></div>}
            {result.cautions.length > 0 && <div className={styles.cautions}><strong>Review these details</strong>{result.cautions.map((item, index) => <p key={`${item}-${index}`}>{item}</p>)}</div>}
            <div className={styles.resultActions}>
              <span>Generated by {model || "DeepSeek"}. Review before using.</span>
              {result.actions.length > 0 && <button disabled={addedTaskCount > 0} onClick={addResultTasks} type="button">{addedTaskCount ? `Added ${addedTaskCount} task drafts` : `Add ${result.actions.length} task drafts`}</button>}
              <button onClick={saveDraft} type="button">Save AI draft</button>
              <button onClick={() => void copyText(resultText, "Plan copied to the clipboard.")} type="button">Copy plan</button>
            </div>
          </section>}

          <footer className={styles.footer}>AI prepares work for people to review. Pastoral care, safeguarding, and final decisions stay with church leaders.</footer>
        </aside>
      </div>}
    </>
  );
}
