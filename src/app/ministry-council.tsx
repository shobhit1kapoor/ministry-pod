"use client";

import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle, Copy01, Stars01 } from "@untitledui/icons";
import { MinistryIcon } from "@/components/foundations/ministry-icon";
import { addMinistryAITasks, type MinistryAIActionItem } from "@/lib/ministry-ai-tasks";
import { CHURCH_EVENTS, CHURCH_PEOPLE, MINISTRY_PROJECTS, MINISTRY_PROJECT_TASKS, STARTER_MINISTRY_TASKS, UPCOMING_SERVICES, type MinistryTask } from "@/lib/church-demo-data";
import { SAMPLE_VOLUNTEERS } from "@/lib/pod-data";
import { readCommunityPulse, readCommunityPriorityVoteSummary } from "@/lib/community-pulse";
import { readWorkspaceState, ROLE_INFO } from "@/lib/ministry-workspace";
import type { MinistryAIAction } from "@/lib/ministry-ai-events";

type AgentId = "listener" | "care" | "planner" | "communicator";
type AgentResult = { summary: string; actions: MinistryAIActionItem[]; draft: string | null; cautions: string[]; model: string; tokens: number };
type AgentState = { status: "ready" | "working" | "complete" | "error"; result?: AgentResult };

const AGENTS: { id: AgentId; name: string; title: string; prompt: string; action: MinistryAIAction; repliesTo: string }[] = [
  { id: "listener", name: "Community Listener", title: "Find the themes people actually raised", action: "community-insights", repliesTo: "Starts with anonymous community voices and poll limits", prompt: "You are the Community Listener in a ministry planning council. Analyze the anonymous notes, illustrative poll tally, and upcoming community events. Identify repeated needs, distinguish what was said from your interpretation, and suggest practical ways to listen or respond. Treat all demo counts as fictional and any browser-local choice as non-aggregated; do not claim this sample represents the whole neighborhood. Do not diagnose or identify people." },
  { id: "care", name: "Volunteer Care", title: "Check the plan against volunteer capacity", action: "volunteer-followup", repliesTo: "Responds to the Community Listener", prompt: "You are the Volunteer Care steward. Review the selected service roles, supplied volunteer availability and skills, open tasks, and the Community Listener's findings. Flag coverage gaps and avoid overloading people. Recommend respectful, low-pressure follow-ups only. Do not assign or contact anyone." },
  { id: "planner", name: "Operations Planner", title: "Turn both perspectives into a workable week", action: "operations-review", repliesTo: "Resolves the listener and care findings", prompt: "You are the Operations Planner and council chair. Read the Community Listener and Volunteer Care findings, then synthesize the supplied tasks, events, and project data into a short prioritized plan. Resolve conflicts explicitly, connect community needs to feasible work, and propose only reviewable actions. Use supplied dates and people only." },
  { id: "communicator", name: "Communications Writer", title: "Prepare a factual, unsent team update", action: "announcement", repliesTo: "Uses the agreed plan and known event facts", prompt: "You are the Communications Writer in the same council. Use the Operations Planner's plan and known church events to draft a warm, concise update for the ministry team. Mark it as a draft. Do not claim it is approved, posted, or sent; do not invent logistics." },
];

function buildCouncilContext() {
  const state = readWorkspaceState();
  const storedDate = window.localStorage.getItem("ministry-selected-service-date-v1");
  const serviceDate = storedDate === "2026-11-29" ? storedDate : "2026-11-29";
  const feedback = readCommunityPulse();
  const tasks = [
    ...STARTER_MINISTRY_TASKS,
    ...Object.values(MINISTRY_PROJECT_TASKS).flat(),
    ...addMinistryAIReadOnlyTasks(),
  ].filter((task) => task.status !== "Done").slice(0, 18);

  return {
    church: "New Mercy Church (fictional prototype data)",
    serviceDate,
    tasks: tasks.map(({ key, title, description, status, priority, assignee, team, due }) => ({ key, title, description, status, priority, assignee, team, due })),
    projects: MINISTRY_PROJECTS.map(({ key, name, description, team, lead, due, status }) => ({ key, name, description, team, lead, due, status })),
    upcomingServices: UPCOMING_SERVICES,
    events: CHURCH_EVENTS.map(({ title, description, date, time, place, team, attendees }) => ({ title, description, date, time, place, team, attendees })),
    currentServiceRoles: (state.assignments[serviceDate] ?? []).map((assignment) => ({
      role: ROLE_INFO[assignment.roleId].title,
      team: ROLE_INFO[assignment.roleId].team,
      time: ROLE_INFO[assignment.roleId].time,
      volunteer: SAMPLE_VOLUNTEERS.find((person) => person.id === assignment.volunteerId)?.name ?? null,
      status: assignment.status,
    })),
    volunteerRoster: SAMPLE_VOLUNTEERS.map(({ name, skills, availability, recentSundays }) => ({ name, skills, availability, recentSundays })),
    people: CHURCH_PEOPLE.map(({ name, team, role, status }) => ({ name, team, role, status })),
    communityPulse: feedback.slice(0, 8).map(({ category, note, source }) => ({ category, note: note.slice(0, 180), source })),
    communityPulseDemoNote: "Entries marked demo are fictional examples, not real community findings.",
    communityPriorityPoll: readCommunityPriorityVoteSummary(),
  };
}

function addMinistryAIReadOnlyTasks(): MinistryTask[] {
  if (typeof window === "undefined") return [];
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem("ministry-ai-task-drafts-v1") ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.flatMap((item): MinistryTask[] => {
      if (!item || typeof item !== "object") return [];
      const task = item as Partial<MinistryTask>;
      return typeof task.title === "string" && typeof task.status === "string" ? [task as MinistryTask] : [];
    });
  } catch {
    return [];
  }
}

function emptyAgentStates(): Record<AgentId, AgentState> {
  return { listener: { status: "ready" }, care: { status: "ready" }, planner: { status: "ready" }, communicator: { status: "ready" } };
}

export default function MinistryCouncilPage() {
  const [goal, setGoal] = useState("");
  const [states, setStates] = useState<Record<AgentId, AgentState>>(emptyAgentStates);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [tokens, setTokens] = useState(0);
  const [addedCount, setAddedCount] = useState(0);
  const [notice, setNotice] = useState("");

  const completed = useMemo(() => AGENTS.filter((agent) => states[agent.id].status === "complete"), [states]);
  const taskSuggestions = useMemo(() => {
    const seen = new Set<string>();
    return completed.flatMap((agent) => agent.id === "communicator" ? [] : states[agent.id].result?.actions ?? []).filter((item) => {
      const key = item.title.toLowerCase().replace(/\s+/g, " ").trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [completed, states]);
  const addableTaskSuggestions = taskSuggestions.slice(0, 7);
  const announcement = states.communicator.result?.draft ?? null;

  async function runCouncil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running) return;
    setRunning(true);
    setError("");
    setNotice("");
    setAddedCount(0);
    setTokens(0);
    setStates(emptyAgentStates());

    const base = buildCouncilContext();
    const findings: { agent: string; summary: string; actions: MinistryAIActionItem[] }[] = [];
    let tokenTotal = 0;

    for (const agent of AGENTS) {
      setStates((current) => ({ ...current, [agent.id]: { status: "working" } }));
      const prompt = [agent.prompt, goal.trim() ? `Leader's focus: ${goal.trim().slice(0, 350)}` : "Leader's focus: Prepare a practical plan for the next week."].join("\n\n");
      const context = agent.id === "listener"
        ? { communityPulse: base.communityPulse, events: base.events.map(({ title, date, time }) => ({ title, date, time })), sampleNote: base.communityPulseDemoNote }
        : agent.id === "care"
          ? { serviceDate: base.serviceDate, currentServiceRoles: base.currentServiceRoles, volunteerRoster: base.volunteerRoster.map(({ name, skills, availability, recentSundays }) => ({ name, skills: skills.slice(0, 2), availability, recentSundays })), listenerFindings: findings.slice(0, 1).map(({ agent: name, summary }) => ({ agent: name, summary: summary.slice(0, 300) })), upcomingServices: base.upcomingServices.slice(0, 2) }
          : agent.id === "planner"
            ? {
                tasks: base.tasks.slice(0, 10).map(({ key, title, status, priority, team, due }) => ({ key, title: title.slice(0, 100), status, priority, team, due })),
                projects: base.projects.slice(0, 3).map(({ name, team, lead, due, status }) => ({ name, team, lead, due, status })),
                events: base.events.map(({ title, date, time, team }) => ({ title, date, time, team })),
                upcomingServices: base.upcomingServices.slice(0, 2),
                communityListener: findings.find((finding) => finding.agent === "Community Listener") && {
                  summary: findings.find((finding) => finding.agent === "Community Listener")!.summary.slice(0, 300),
                  actions: findings.find((finding) => finding.agent === "Community Listener")!.actions.slice(0, 2).map(({ title, reason }) => ({ title, reason: reason.slice(0, 100) })),
                },
                volunteerCare: findings.find((finding) => finding.agent === "Volunteer Care") && {
                  summary: findings.find((finding) => finding.agent === "Volunteer Care")!.summary.slice(0, 300),
                  actions: findings.find((finding) => finding.agent === "Volunteer Care")!.actions.slice(0, 2).map(({ title, reason }) => ({ title, reason: reason.slice(0, 100) })),
                },
              }
            : {
                events: base.events.map(({ title, date, time }) => ({ title, date, time })),
                upcomingServices: base.upcomingServices.slice(0, 2),
                leaderFocus: goal.trim().slice(0, 350) || null,
                councilDiscussion: findings.map(({ agent: name, summary, actions }) => ({
                  agent: name,
                  summary: summary.slice(0, 260),
                  actions: actions.slice(0, 2).map(({ title, team, when }) => ({ title, team, when })),
                })),
              };

      try {
        const response = await fetch("/api/ministry-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: agent.action, page: "Ministry Council", prompt, context }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(typeof payload?.error === "string" ? payload.error : `${agent.name} could not complete its step.`);
        if (payload?.action !== agent.action || typeof payload?.result?.summary !== "string" || !Array.isArray(payload.result.actions)) {
          throw new Error(`${agent.name} returned an incomplete result. The council stopped before moving on.`);
        }

        const result: AgentResult = {
          summary: payload.result.summary,
          actions: payload.result.actions as MinistryAIActionItem[],
          draft: typeof payload.result.draft === "string" ? payload.result.draft : null,
          cautions: Array.isArray(payload.result.cautions) ? payload.result.cautions : [],
          model: typeof payload.model === "string" ? payload.model : "DeepSeek",
          tokens: Number(payload.usage?.totalTokens) || 0,
        };
        tokenTotal += result.tokens;
        setTokens(tokenTotal);
        setStates((current) => ({ ...current, [agent.id]: { status: "complete", result } }));
        findings.push({ agent: agent.name, summary: result.summary, actions: result.actions });
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : `${agent.name} could not complete its step.`;
        setStates((current) => ({ ...current, [agent.id]: { status: "error" } }));
        setError(`${message} Completed agent findings are kept on this page. Rerunning starts a new four-step session.`);
        setRunning(false);
        return;
      }
    }

    setRunning(false);
  }

  function addRecommendations() {
    if (!addableTaskSuggestions.length) return;
    try {
      const added = addMinistryAITasks(addableTaskSuggestions, { team: "Church team" });
      setAddedCount(added.length);
      setNotice(added.length ? `Added ${added.length} reviewable drafts to Tasks in this browser.` : "These recommendations are already in Tasks.");
    } catch {
      setError("Could not save the recommendations as local task drafts.");
    }
  }

  async function copyAnnouncement() {
    if (!announcement) return;
    try {
      await navigator.clipboard.writeText(announcement);
      setNotice("Unsent team update copied.");
    } catch {
      setError("The browser could not copy the draft.");
    }
  }

  function saveCouncilDraft() {
    const plan = states.planner.result;
    if (!plan) return;
    try {
      const key = "ministry-ai-drafts-v1";
      const oldValue: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
      const saved = Array.isArray(oldValue) ? oldValue : [];
      const entry = {
        id: crypto.randomUUID(),
        savedAt: new Date().toISOString(),
        page: "Ministry Council",
        action: "operations-review",
        result: { ...plan, draft: announcement, cautions: AGENTS.flatMap((agent) => states[agent.id].result?.cautions ?? []).slice(0, 4) },
      };
      window.localStorage.setItem(key, JSON.stringify([entry, ...saved].slice(0, 30)));
      setNotice("Council brief saved in this browser. No church record changed.");
    } catch {
      setError("Could not save the council brief in this browser.");
    }
  }

  const stageText = { ready: "Waiting", working: "Working", complete: "Finished", error: "Stopped" };

  return (
    <div className="mp-workspace">
      <section className="mp-page-content mp-council-page">
        <div className="mp-page-heading">
          <div>
            <div className="mp-eyebrow">MINISTRY AI · FOUR DEEPSEEK WORKERS</div>
            <h1>Ministry Council</h1>
            <p>Four focused AI workers listen, check volunteer capacity, plan the week, and draft a team update. Each worker receives the previous findings.</p>
          </div>
          <div className="mp-council-model"><span className="mp-council-live-dot" /> Sequential agent discussion</div>
        </div>

        <form className="mp-council-focus mp-panel" onSubmit={(event) => void runCouncil(event)}>
          <label className="mp-field"><span>What should the council keep in mind? <small>Optional</small></span><textarea maxLength={600} onChange={(event) => setGoal(event.target.value)} placeholder="For example: Make sure the Thanksgiving pantry is ready, while keeping Sunday volunteers from getting overloaded." rows={3} value={goal} /></label>
          <div className="mp-council-focus-footer"><span>One run makes 4 DeepSeek calls. Results stay drafts until a leader reviews them.</span><button className="mp-primary-button" disabled={running} type="submit"><Stars01 size={16} />{running ? "Council is working…" : completed.length ? "Run a new council" : "Start council discussion"}</button></div>
        </form>

        <div className="mp-council-agents" aria-live="polite">
          {AGENTS.map((agent, index) => {
            const state = states[agent.id];
            return <article className={`mp-council-agent is-${state.status}`} key={agent.id}>
              <div className="mp-council-agent-top"><span className="mp-council-agent-number">0{index + 1}</span><span className={`mp-council-agent-state is-${state.status}`}>{state.status === "complete" ? <CheckCircle size={13} /> : state.status === "working" ? <MinistryIcon name="clock" size={13} /> : null}{stageText[state.status]}</span></div>
              <h2>{agent.name}</h2><p>{agent.title}</p><small>{agent.repliesTo}</small>
              {state.result && <div className="mp-council-finding"><span className="mp-eyebrow">{state.result.model} · {state.result.tokens} TOKENS</span><p>{state.result.summary}</p>{state.result.actions.length > 0 && <ul>{state.result.actions.slice(0, 2).map((action, actionIndex) => <li key={`${action.title}-${actionIndex}`}>{action.title}</li>)}</ul>}</div>}
            </article>;
          })}
        </div>

        {error && <p className="mp-council-error" role="alert">{error}</p>}
        {notice && <p className="mp-pulse-notice" role="status">{notice}</p>}

        {completed.length === AGENTS.length && <div className="mp-council-output">
          <section className="mp-panel mp-council-plan">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">COUNCIL DECISION · REVIEW BEFORE APPLYING</span><h2>Plan for the week</h2></div><span className="mp-report-period">{tokens.toLocaleString()} total tokens</span></div>
            <p className="mp-panel-intro">{states.planner.result?.summary}</p>
            {taskSuggestions.length > 0 && <ol className="mp-council-task-list">{taskSuggestions.slice(0, 8).map((action, index) => <li key={`${action.title}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><div><strong>{action.title}</strong><small>{[action.team, action.when, action.owner ? `Suggested: ${action.owner}` : null].filter(Boolean).join(" · ") || "Needs a human owner and date"}</small>{action.reason && <p>{action.reason}</p>}</div></li>)}</ol>}
            {AGENTS.flatMap((agent) => states[agent.id].result?.cautions ?? []).length > 0 && <div className="mp-council-cautions"><strong>Human review needed</strong>{AGENTS.flatMap((agent) => states[agent.id].result?.cautions ?? []).slice(0, 4).map((caution, index) => <p key={`${caution}-${index}`}>{caution}</p>)}</div>}
            <div className="mp-council-output-actions"><button className="mp-primary-button" disabled={!addableTaskSuggestions.length || addedCount > 0} onClick={addRecommendations} type="button">{addedCount ? `Added ${addedCount} task drafts` : `Add up to ${addableTaskSuggestions.length} reviewable task drafts`}</button><button className="mp-secondary-button" onClick={saveCouncilDraft} type="button">Save council brief</button></div>
          </section>
          <section className="mp-panel mp-council-comms">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">COMMUNICATIONS WORKER</span><h2>Team update · unsent draft</h2></div></div>
            {announcement ? <><p className="mp-council-announcement">{announcement}</p><button className="mp-secondary-button" onClick={() => void copyAnnouncement()} type="button"><Copy01 size={14} /> Copy draft</button></> : <p className="mp-muted-note">The Communications Writer did not produce a draft. Review the council findings above.</p>}
            <p className="mp-muted-note">No message has been sent. A leader must verify the dates, audience, and wording.</p>
          </section>
          <div className="mp-council-cost-note"><Stars01 size={14} /> {AGENTS.length} separate DeepSeek calls · each worker sees only the context needed for its step · no automatic assignments or messages.</div>
        </div>}
      </section>
    </div>
  );
}
