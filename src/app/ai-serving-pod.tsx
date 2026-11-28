"use client";

import { useState } from "react";
import { MinistryIcon } from "@/components/foundations/ministry-icon";
import { OPEN_ROLES, SAMPLE_VOLUNTEERS, type RoleId, type VolunteerId } from "@/lib/pod-data";
import styles from "./ai-serving-pod.module.css";

type AgentName = "planner" | "care" | "writer";
type Match = { roleId: RoleId; volunteerId: VolunteerId; reason: string };
type InvitationDraft = { roleId: RoleId; volunteerId: VolunteerId; body: string };
type AgentReply = {
  agent: AgentName;
  model: string;
  usage?: { totalTokens?: number };
  data: {
    summary: string;
    recommendations?: Match[];
    approvedAssignments?: Match[];
    adjustments?: string[];
    leaderChecks?: string[];
    drafts?: InvitationDraft[];
  };
};
type AgentStage = { status: "ready" | "working" | "complete" | "error"; summary?: string };
type SavedMatch = Match & { invitationDraft: string };
type Props = {
  serviceDate: string;
  availability: Record<string, boolean>;
  reservedVolunteerIds: string[];
  coveredRoleIds: string[];
  onSave: (matches: SavedMatch[]) => number;
};

const AGENTS: { id: AgentName; name: string; description: string }[] = [
  { id: "planner", name: "Roster Planner", description: "Finds trained, available people for open roles." },
  { id: "care", name: "Care Check", description: "Checks workload, rest, skills, and existing assignments." },
  { id: "writer", name: "Invite Writer", description: "Drafts a warm invitation for the leader to review." },
];

function initialStages(): Record<AgentName, AgentStage> {
  return {
    planner: { status: "ready" },
    care: { status: "ready" },
    writer: { status: "ready" },
  };
}

function volunteerName(id: VolunteerId) {
  return SAMPLE_VOLUNTEERS.find((person) => person.id === id)?.name ?? "Volunteer";
}

function roleName(id: RoleId) {
  return OPEN_ROLES.find((role) => role.id === id)?.title ?? "Serving role";
}

export default function AIServingPod(props: Props) {
  return <AIServingPodInstance key={props.serviceDate} {...props} />;
}

function AIServingPodInstance({ serviceDate, availability, reservedVolunteerIds, coveredRoleIds, onSave }: Props) {
  const [stages, setStages] = useState<Record<AgentName, AgentStage>>(initialStages);
  const [runState, setRunState] = useState<"idle" | "running" | "complete" | "error">("idle");
  const [assignments, setAssignments] = useState<Match[]>([]);
  const [adjustments, setAdjustments] = useState<string[]>([]);
  const [leaderChecks, setLeaderChecks] = useState<string[]>([]);
  const [eventBrief, setEventBrief] = useState("");
  const [drafts, setDrafts] = useState<InvitationDraft[]>([]);
  const [error, setError] = useState("");
  const [model, setModel] = useState("");
  const [tokens, setTokens] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [copiedRole, setCopiedRole] = useState<RoleId | null>(null);

  async function callAgent(agent: AgentName, previous: Record<string, unknown> = {}): Promise<AgentReply> {
    const response = await fetch("/api/pod/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agent,
        previous,
        serviceDate,
        availability,
        reservedVolunteerIds,
        coveredRoleIds,
        eventBrief,
        task: "Build a fair volunteer coverage plan for the selected Sunday using the leader's event context. Match only open roles to available, trained people; respect rest and recent workload; review the plan independently; draft invitations for the leader. Do not send messages or claim anyone has accepted.",
      }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(typeof payload?.error === "string" ? payload.error : `The ${agent} agent could not complete its step.`);
    }
    if (!payload?.data || payload.agent !== agent) throw new Error(`The ${agent} agent returned an incomplete result.`);
    return payload as AgentReply;
  }

  async function runAgents() {
    if (runState === "running") return;
    setRunState("running");
    setStages(initialStages());
    setAssignments([]);
    setAdjustments([]);
    setLeaderChecks([]);
    setDrafts([]);
    setError("");
    setModel("");
    setTokens(0);
    setSavedCount(0);

    let activeAgent: AgentName = "planner";
    let totalTokens = 0;
    let activeModel = "";
    const recordReply = (reply: AgentReply) => {
      activeModel = reply.model || activeModel;
      totalTokens += reply.usage?.totalTokens ?? 0;
      setModel(activeModel);
      setTokens(totalTokens);
      setStages((current) => ({ ...current, [reply.agent]: { status: "complete", summary: reply.data.summary } }));
    };

    try {
      setStages((current) => ({ ...current, planner: { status: "working" } }));
      const planner = await callAgent("planner");
      recordReply(planner);

      activeAgent = "care";
      setStages((current) => ({ ...current, care: { status: "working" } }));
      const care = await callAgent("care", { recommendations: planner.data.recommendations ?? [] });
      recordReply(care);

      activeAgent = "writer";
      setStages((current) => ({ ...current, writer: { status: "working" } }));
      const writer = await callAgent("writer", { approvedAssignments: care.data.approvedAssignments ?? [] });
      recordReply(writer);

      setAssignments(care.data.approvedAssignments ?? []);
      setAdjustments(care.data.adjustments ?? []);
      setLeaderChecks(care.data.leaderChecks ?? []);
      setDrafts(writer.data.drafts ?? []);
      setRunState("complete");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "The AI planning pod could not finish. Try again.";
      setError(message);
      setStages((current) => ({ ...current, [activeAgent]: { ...current[activeAgent], status: "error" } }));
      setRunState("error");
    }
  }

  async function copyDraft(draft: InvitationDraft) {
    try {
      await navigator.clipboard.writeText(draft.body);
      setCopiedRole(draft.roleId);
      window.setTimeout(() => setCopiedRole((current) => current === draft.roleId ? null : current), 1800);
    } catch {
      setError("The browser could not copy this invitation draft.");
    }
  }

  function saveMatches() {
    const toSave = assignments.map((match) => ({
      ...match,
      invitationDraft: drafts.find((draft) => draft.roleId === match.roleId && draft.volunteerId === match.volunteerId)?.body ?? "",
    }));
    const count = onSave(toSave);
    setSavedCount(count);
    if (count === 0) setError("The open roles changed while the agents were working. Run the plan again to refresh it.");
  }

  function eligibleForRole(roleId: RoleId) {
    const role = OPEN_ROLES.find((item) => item.id === roleId);
    const assignedElsewhere = new Set(assignments.filter((item) => item.roleId !== roleId).map((item) => item.volunteerId));
    return SAMPLE_VOLUNTEERS.filter((person) => {
      const isAvailable = availability[person.id] ?? person.availability === "available";
      return isAvailable && person.recentSundays < 3 && person.skills.includes(role?.requiredSkill ?? "") &&
        !reservedVolunteerIds.includes(person.id) && !assignedElsewhere.has(person.id);
    });
  }

  function changeVolunteer(roleId: RoleId, volunteerId: string) {
    if (!volunteerId) {
      setAssignments((current) => current.filter((item) => item.roleId !== roleId));
      return;
    }
    const replacement = eligibleForRole(roleId).find((person) => person.id === volunteerId);
    if (!replacement) return;
    setAssignments((current) => current.map((item) => item.roleId === roleId
      ? { ...item, volunteerId: replacement.id, reason: "Leader-selected replacement; confirm the person's availability and fit." }
      : item));
    setSavedCount(0);
  }

  function exportPlan() {
    const escapeCell = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const rows = [
      ["Service date", serviceDate],
      ["Event context", eventBrief || "No extra context provided"],
      [],
      ["Role", "Volunteer", "Review note", "Invitation draft"],
      ...assignments.map((match) => [
        roleName(match.roleId),
        volunteerName(match.volunteerId),
        match.reason,
        drafts.find((draft) => draft.roleId === match.roleId && draft.volunteerId === match.volunteerId)?.body ?? "Not drafted for this selected volunteer",
      ]),
      [],
      ["Leader checks"],
      ...leaderChecks.map((item) => [item]),
      ...adjustments.map((item) => [item]),
    ];
    const csv = rows.map((row) => row.map((cell) => escapeCell(String(cell ?? ""))).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `serving-plan-${serviceDate}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const stageStatusLabel = (status: AgentStage["status"]) => ({
    ready: runState === "idle" ? "Ready" : "Waiting",
    working: "Working",
    complete: "Done",
    error: "Needs attention",
  })[status];

  return (
    <section className={`ai-serving-pod ${styles.root}`} aria-labelledby="ai-serving-pod-title">
      <div className="ai-serving-pod-head">
        <span className="ai-serving-pod-mark"><MinistryIcon name="spark" size={17} /></span>
        <div className="ai-serving-pod-copy">
          <span className="ai-serving-pod-eyebrow">AI SERVING POD · DEEPSEEK</span>
          <h3 id="ai-serving-pod-title">Build a fair Sunday coverage plan</h3>
          <p>Three focused agents match, review, and prepare invitations for the selected service.</p>
        </div>
        <button className="ai-serving-pod-run" type="button" disabled={runState === "running"} onClick={() => void runAgents()}>
          <MinistryIcon name={runState === "running" ? "clock" : "spark"} size={15} />
          {runState === "running" ? "Agents working…" : runState === "complete" ? "Run again" : runState === "error" ? "Retry agents" : "Run 3 agents"}
        </button>
      </div>

      <label className="ai-serving-context">
        <span>What should the agents know about this gathering?</span>
        <textarea
          value={eventBrief}
          maxLength={900}
          onChange={(event) => setEventBrief(event.target.value)}
          placeholder="Example: We expect several first-time families. Keep the welcome warm and make sure the kids check-in team knows where the allergy list is."
          disabled={runState === "running"}
        />
        <small>{eventBrief.length}/900 · Sent to DeepSeek to guide review and surface questions. Don’t include private pastoral or health details.</small>
      </label>

      <div className="ai-serving-pod-stages" aria-live="polite">
        {AGENTS.map((agent, index) => {
          const stage = stages[agent.id];
          return (
            <article className={`ai-serving-stage is-${stage.status}`} key={agent.id}>
              <div className="ai-serving-stage-top">
                <span className="ai-serving-stage-number">0{index + 1}</span>
                <span className="ai-serving-stage-status">{stageStatusLabel(stage.status)}</span>
              </div>
              <strong>{agent.name}</strong>
              <p>{stage.summary ?? agent.description}</p>
            </article>
          );
        })}
      </div>

      {error && <p className="ai-serving-pod-error" role="alert">{error}</p>}

      {runState === "complete" && (
        <div className="ai-serving-review">
          <div className="ai-serving-review-head">
            <div>
              <span className="heading-overline">LEADER REVIEW</span>
              <h4>{assignments.length ? `${assignments.length} safe match${assignments.length === 1 ? "" : "es"} ready` : "No safe matches this Sunday"}</h4>
            </div>
            <span className="ai-serving-model">{model || "DeepSeek"}{tokens ? ` · ${tokens} tokens` : ""}</span>
          </div>

          {assignments.length > 0 ? (
            <div className="ai-serving-match-list">
              {assignments.map((match) => {
                const draft = drafts.find((item) => item.roleId === match.roleId && item.volunteerId === match.volunteerId);
                return (
                  <article className="ai-serving-match" key={`${match.roleId}-${match.volunteerId}`}>
                    <div className="ai-serving-match-person">
                      <span className="ai-serving-match-icon">{volunteerName(match.volunteerId).split(" ").map((part) => part[0]).join("")}</span>
                      <span><strong>{roleName(match.roleId)}</strong><small>{match.reason}</small></span>
                    </div>
                    <label className="ai-serving-reassign">Suggested volunteer
                      <select value={match.volunteerId} onChange={(event) => changeVolunteer(match.roleId, event.target.value)} disabled={savedCount > 0}>
                        {eligibleForRole(match.roleId).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                        <option value="">Leave role open</option>
                      </select>
                    </label>
                    {draft ? <div className="ai-serving-invite"><p>{draft.body}</p><button type="button" onClick={() => void copyDraft(draft)}>{copiedRole === draft.roleId ? "Copied" : "Copy invite draft"}</button></div> : <p className="ai-serving-invite-pending">No invite draft for this selected volunteer. Run the agents again to draft one.</p>}
                  </article>
                );
              })}
            </div>
          ) : <p className="ai-serving-no-match">The roles stay open for a leader to match manually. The agents did not invent a volunteer or force a poor fit.</p>}

          {adjustments.length > 0 && <div className="ai-serving-adjustments"><strong>Care Check notes</strong>{adjustments.map((note) => <p key={note}>{note}</p>)}</div>}
          <div className="ai-serving-checks">
            <strong>Leader checks before confirming</strong>
            {leaderChecks.length ? leaderChecks.map((check) => <p key={check}><span>•</span>{check}</p>) : <p><span>✓</span>No additional event questions were flagged; confirm each person directly.</p>}
            <small>Eligibility and duplicate assignments are also checked in code before drafts can be saved.</small>
          </div>

          <div className="ai-serving-review-footer">
            <span>{savedCount ? `Saved ${savedCount} draft match${savedCount === 1 ? "" : "es"}. Invitations are still unsent.` : "Review each match. Nothing is assigned or sent until you save it."}</span>
            <div className="ai-serving-review-actions">
              <button type="button" onClick={exportPlan}>Export CSV</button>
              {assignments.length > 0 && <button type="button" disabled={savedCount > 0} onClick={saveMatches}>{savedCount ? "Draft matches saved" : "Save matches as drafts"}</button>}
            </div>
          </div>
        </div>
      )}

      {runState === "idle" && <p className="ai-serving-pod-note">Uses the selected Sunday, availability, skill fit, and current assignments. Messages are never sent automatically.</p>}
    </section>
  );
}
