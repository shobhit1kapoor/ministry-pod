"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, CheckCircle, Clipboard, Plus, Stars01, Users01 } from "@untitledui/icons";
import { loadMinistryPlans, MINISTRY_PLANS_UPDATED_EVENT, readMinistryPlans, saveMinistryPlan, type MinistryPlan } from "@/lib/ministry-plans";

type GeneratedPlan = Omit<MinistryPlan, "id" | "createdAt" | "title" | "purpose" | "date" | "time" | "location" | "audience">;

const steps = ["Read the ministry need", "Build roles and tasks", "Check what needs a person", "Draft a clear invitation"];

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mp-page-heading"><div><div className="mp-eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <div className="mp-heading-actions">{action}</div>}</div>;
}

export default function MinistryPlanPage() {
  const [plans, setPlans] = useState<MinistryPlan[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [purpose, setPurpose] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [audience, setAudience] = useState("");
  const [generated, setGenerated] = useState<GeneratedPlan | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeStep, setActiveStep] = useState(0);
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    const refresh = () => setPlans(readMinistryPlans());
    const timeout = window.setTimeout(() => {
      void loadMinistryPlans().then((saved) => {
        setPlans(saved);
        setLoaded(true);
      });
    }, 0);
    window.addEventListener(MINISTRY_PLANS_UPDATED_EVENT, refresh);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener(MINISTRY_PLANS_UPDATED_EVENT, refresh);
    };
  }, []);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => setActiveStep((current) => Math.min(current + 1, steps.length - 1)), 2200);
    return () => window.clearInterval(timer);
  }, [busy]);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSavedMessage("");
    setGenerated(null);
    setBusy(true);
    setActiveStep(0);
    try {
      const response = await fetch("/api/ministry-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, purpose, date, time, location, audience }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || "Could not prepare this plan.");
      setGenerated(payload.result as GeneratedPlan);
      setAnnouncement(payload.result.announcement || "");
      setActiveStep(steps.length - 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not prepare this plan. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function savePlan() {
    if (!generated) return;
    const plan: MinistryPlan = {
      id: `PLAN-${Date.now().toString(36).toUpperCase()}`,
      title: title.trim(), purpose: purpose.trim(), date: date.trim(), time: time.trim(), location: location.trim(), audience: audience.trim(),
      ...generated,
      announcement: announcement.trim(),
      createdAt: new Date().toISOString(),
    };
    try {
      const storage = await saveMinistryPlan(plan);
      setPlans(readMinistryPlans());
      setGenerated(null);
      setTitle(""); setPurpose(""); setDate(""); setTime(""); setLocation(""); setAudience(""); setAnnouncement("");
      setSavedMessage(storage === "blob"
        ? "Saved to the shared workspace. Tasks, Calendar, and Announcements now use this plan."
        : "Saved on this device. Tasks, Calendar, and Announcements now use this plan here.");
    } catch (reason) {
      setPlans(readMinistryPlans());
      setError(reason instanceof Error ? reason.message : "The plan could not sync to the shared workspace.");
    }
  }

  async function updateTask(plan: MinistryPlan, index: number, done: boolean) {
    try {
      await saveMinistryPlan({ ...plan, tasks: plan.tasks.map((task, taskIndex) => taskIndex === index ? { ...task, done } : task) });
      setPlans(readMinistryPlans());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Task change could not sync.");
    }
  }

  return <div className="mp-workspace"><section className="mp-page-content">
    <PageHeading eyebrow="MINISTRY WORKFLOW · DEEPSEEK AI" title="Plan a ministry need" description="Start with one real need. Ministry AI turns it into a reviewable event, volunteer roles, preparation tasks, and an unsent announcement." action={<span className="mp-plan-ai-status"><Stars01 size={15} /> AI planning workspace</span>} />
    <div className="mp-plan-layout">
      <form className="mp-panel mp-plan-form" onSubmit={generate}>
        <div className="mp-panel-heading"><div><span className="mp-eyebrow">START WITH THE NEED</span><h2>What are you organizing?</h2></div></div>
        <label className="mp-field"><span>Plan name</span><input required maxLength={140} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Community pantry Saturday" value={title} /></label>
        <label className="mp-field"><span>What needs to happen?</span><textarea required maxLength={1200} onChange={(event) => setPurpose(event.target.value)} placeholder="Describe the purpose, who it serves, what you already know, and any constraints. Leave private care details out." rows={5} value={purpose} /></label>
        <div className="mp-plan-fields-two"><label className="mp-field"><span>Date (if known)</span><input onChange={(event) => setDate(event.target.value)} placeholder="e.g. Dec 12, 2026" value={date} /></label><label className="mp-field"><span>Time (if known)</span><input onChange={(event) => setTime(event.target.value)} placeholder="e.g. 10 AM–1 PM" value={time} /></label></div>
        <div className="mp-plan-fields-two"><label className="mp-field"><span>Place (if confirmed)</span><input onChange={(event) => setLocation(event.target.value)} placeholder="e.g. Fellowship hall" value={location} /></label><label className="mp-field"><span>Who is this for?</span><input onChange={(event) => setAudience(event.target.value)} placeholder="e.g. Neighborhood families" value={audience} /></label></div>
        <p className="mp-plan-privacy">This deployed demo shares saved plans with everyone who opens it. Use fictional details only. Don’t enter pastoral, medical, safeguarding, or other sensitive personal information; a ministry lead must review AI suggestions.</p>
        <button className="mp-primary-button mp-plan-generate" disabled={busy || !title.trim() || !purpose.trim()} type="submit"><Stars01 size={16} />{busy ? "Building the plan…" : "Build plan with AI"}</button>
        {busy && <div aria-live="polite" className="mp-plan-agent-progress"><div><span className="mp-plan-agent-orb"><Stars01 size={15} /></span><span><strong>Ministry AI is working</strong><small>One DeepSeek request · structured plan review</small></span></div><ol>{steps.map((step, index) => <li className={index <= activeStep ? "is-active" : ""} key={step}><span>{index < activeStep ? "✓" : index + 1}</span>{step}</li>)}</ol></div>}
        {error && <p className="mp-plan-error" role="alert">{error}</p>}
      </form>

      <div className="mp-plan-output-column">
        {generated ? <article className="mp-panel mp-plan-preview">
          <div className="mp-plan-preview-header"><div><span className="mp-eyebrow">AI DRAFT · REVIEW BEFORE SAVING</span><h2>{title}</h2></div><span className="mp-plan-badge"><Stars01 size={13} /> DeepSeek</span></div>
          <p className="mp-plan-summary">{generated.summary}</p>
          <div className="mp-plan-review-links">{date && <span><Calendar size={14} />{date}{time ? ` · ${time}` : ""}</span>}{location && <span>{location}</span>}</div>
          <section className="mp-plan-preview-section"><h3><Users01 size={15} /> Volunteer roles to fill</h3><div className="mp-plan-role-list">{generated.roles.map((role, index) => <div className="mp-plan-role" key={`${role.title}-${index}`}><strong>{role.title}</strong><span>{role.team} · {role.count} {role.count === 1 ? "person" : "people"}</span><small>{role.note}{role.arrival ? ` · Arrive ${role.arrival}` : ""}</small></div>)}</div></section>
          <section className="mp-plan-preview-section"><h3><CheckCircle size={15} /> Preparation tasks</h3><div className="mp-plan-task-drafts">{generated.tasks.map((task, index) => <div className="mp-plan-task-draft" key={`${task.title}-${index}`}><span className={`mp-plan-priority is-${task.priority.toLowerCase()}`}>{task.priority}</span><span><strong>{task.title}</strong><small>{task.team}{task.due ? ` · ${task.due}` : " · Date not set"}{task.owner ? ` · Suggested: ${task.owner}` : " · No owner assigned"}</small><small>{task.reason}</small></span></div>)}</div></section>
          <section className="mp-plan-preview-section"><label className="mp-field"><span>Announcement draft · not sent</span><textarea onChange={(event) => setAnnouncement(event.target.value)} rows={4} value={announcement} /></label></section>
          {(generated.questions.length > 0 || generated.careNotes.length > 0) && <section className="mp-plan-human-check"><strong>Needs a person to confirm</strong>{generated.questions.map((question, index) => <p key={`q-${index}`}>• {question}</p>)}{generated.careNotes.map((note, index) => <p key={`c-${index}`}>• {note}</p>)}</section>}
          <div className="mp-plan-save-row"><span>Saving connects this plan to Tasks, Calendar, and Announcements.</span><button className="mp-primary-button" onClick={savePlan} type="button"><Plus size={15} /> Save connected plan</button></div>
        </article> : <article className="mp-panel mp-plan-empty"><span className="mp-plan-empty-icon"><Clipboard size={20} /></span><h2>One plan, connected work</h2><p>The AI output is reviewed here first. Saving adds the checklist to <Link href="/tasks">Tasks</Link>, the event to <Link href="/calendar">Calendar</Link>, and the announcement draft to <Link href="/announcements">Announcements</Link>.</p><div className="mp-plan-flow"><span>Need</span><i>→</i><span>Roles + tasks</span><i>→</i><span>Event + draft</span></div></article>}
        {savedMessage && <p className="mp-toast" role="status">{savedMessage}</p>}
        <section className="mp-panel mp-saved-plans"><div className="mp-panel-heading"><div><span className="mp-eyebrow">CONNECTED MINISTRY WORK</span><h2>Saved plans <span>{loaded ? plans.length : "…"}</span></h2></div></div>
          {!plans.length ? <p className="mp-plan-no-saved">No plans saved yet. Create a plan above to connect your work.</p> : <div className="mp-saved-plan-list">{plans.map((plan) => <article className="mp-saved-plan" key={plan.id}><div className="mp-saved-plan-heading"><span><strong>{plan.title}</strong><small>{[plan.date, plan.time, plan.location].filter(Boolean).join(" · ") || "Date and place not set"}</small></span><span className="mp-saved-counts">{plan.tasks.filter((task) => task.done).length}/{plan.tasks.length} done</span></div><p>{plan.summary}</p><div className="mp-saved-plan-links"><Link href="/tasks">Tasks <ArrowUpRight size={13} /></Link><Link href="/calendar">Calendar <ArrowUpRight size={13} /></Link><Link href="/announcements">Draft <ArrowUpRight size={13} /></Link></div><div className="mp-saved-plan-task-list">{plan.tasks.map((task, index) => <label key={`${plan.id}-${index}`}><input checked={task.done} onChange={(event) => updateTask(plan, index, event.target.checked)} type="checkbox" /><span className={task.done ? "is-done" : ""}>{task.title}<small>{task.team} · {task.priority}</small></span></label>)}</div><div className="mp-plan-roles-summary"><Users01 size={14} />{plan.roles.reduce((total, role) => total + role.count, 0)} volunteer places across {plan.roles.length} roles</div></article>)}</div>}
        </section>
      </div>
    </div>
  </section></div>;
}
