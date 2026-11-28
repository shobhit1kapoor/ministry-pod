"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle,
  ChevronDown,
  FilterLines,
  Heart,
  MessageChatCircle,
  Plus,
  SearchLg,
  Stars01,
  Users01,
} from "@untitledui/icons";
import { MinistryKanbanBoard } from "@/components/ministry-kanban-board";
import { MinistryAIQuickAction } from "@/components/ministry-ai-quick-action";
import CommunityPulsePage from "@/app/community-pulse";
import MinistryCouncilPage from "@/app/ministry-council";
import WorkspaceTools from "@/app/workspace-tools";
import MinistryPlanPage from "@/app/ministry-plan";
import { CHURCH_EVENTS, CHURCH_PEOPLE, MINISTRY_PROJECTS, MINISTRY_PROJECT_TASKS, STARTER_MINISTRY_TASKS, UPCOMING_SERVICES, type MinistryTask } from "@/lib/church-demo-data";
import { SAMPLE_VOLUNTEERS } from "@/lib/pod-data";
import { readWorkspaceState, ROLE_INFO, SERVICE_WEEKS } from "@/lib/ministry-workspace";
import { MINISTRY_AI_TASKS_UPDATED_EVENT, readMinistryAITasks } from "@/lib/ministry-ai-tasks";
import { loadMinistryPlans, MINISTRY_PLANS_UPDATED_EVENT, planTasksToMinistryTasks, readMinistryPlans, type MinistryPlan } from "@/lib/ministry-plans";
import {
  DEMO_ANNOUNCEMENTS_READ_STORAGE_KEY,
  DEMO_PEOPLE_STORAGE_KEY,
  DEMO_PROJECTS_STORAGE_KEY,
  DEMO_SETTINGS_STORAGE_KEY,
  DEMO_STATE_UPDATED_EVENT,
  readDemoState,
  writeDemoState,
} from "@/lib/demo-state";

const DEFAULT_DEMO_SETTINGS = { churchName: "New Mercy Church", timeZone: "America/New_York", serviceTime: "9:00 AM", emailUpdates: true, reminders: true, publicEvents: true };

function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mp-page-heading">
      <div>{eyebrow && <div className="mp-eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>
      {action && <div className="mp-heading-actions">{action}</div>}
    </div>
  );
}

function DemoNote({ children = "Sample church information for this prototype." }: { children?: ReactNode }) {
  return <div className="mp-demo-note"><span>DEMO</span>{children}</div>;
}

function aiTaskContext(tasks: MinistryTask[]) {
  return tasks.map(({ key, title, description, status, priority, assignee, team, due, origin, suggestedOwner }) => ({
    key, title, description, status, priority, assignee, team, due, origin, suggestedOwner,
  }));
}

function serviceAIContext(date: string, forVolunteer = false) {
  const state = readWorkspaceState();
  const assignments = state.assignments[date] ?? [];
  const roles = assignments.map((assignment) => ({
    role: ROLE_INFO[assignment.roleId].title,
    team: ROLE_INFO[assignment.roleId].team,
    time: ROLE_INFO[assignment.roleId].time,
    volunteer: SAMPLE_VOLUNTEERS.find((person) => person.id === assignment.volunteerId)?.name ?? null,
    status: assignment.status,
  }));
  const volunteer = SAMPLE_VOLUNTEERS.find((person) => person.id === state.selectedVolunteerId) ?? SAMPLE_VOLUNTEERS[0];

  return {
    serviceDate: date,
    serviceRoles: roles,
    volunteers: SAMPLE_VOLUNTEERS.map(({ name, skills, availability, recentSundays }) => ({ name, skills, availability, recentSundays })),
    ...(forVolunteer ? {
      volunteer: {
        name: volunteer.name,
        availability: state.availability[date]?.[volunteer.id] === undefined
          ? volunteer.availability
          : state.availability[date][volunteer.id] ? "available" : "unavailable",
      },
      myServingRoles: roles.filter((role) => role.volunteer === volunteer.name),
      openRoles: roles.filter((role) => role.status === "open" || role.status === "swap-requested"),
    } : {}),
  };
}

function StatCard({ label, value, detail, icon, href }: { label: string; value: string; detail: string; icon: ReactNode; href?: string }) {
  const content = <><span className="mp-stat-icon">{icon}</span><span className="mp-stat-label">{label}</span><strong>{value}</strong><small>{detail}</small></>;
  return href ? <Link className="mp-stat-card" href={href}>{content}</Link> : <article className="mp-stat-card">{content}</article>;
}

function HomeDashboard() {
  return (
    <div className="mp-workspace">
      <section className="mp-page-content">
        <PageHeading eyebrow="NEW MERCY CHURCH · DEMO WORKSPACE" title="Dashboard" description="A clear view of this week’s service, volunteers, and church projects." action={<><Link className="mp-secondary-button" href="/service"><Calendar size={16} /> Open service plan</Link><Link className="mp-primary-button" href="/plan"><Stars01 size={16} /> Plan with AI</Link></>} />
        <DemoNote>All names, dates, and counts below are sample data.</DemoNote>

        <div className="mp-stats-grid">
          <StatCard label="Next service" value="Sunday · 9:00 AM" detail="November 29 · Sanctuary" icon={<Calendar size={17} />} href="/service" />
          <StatCard label="Volunteer coverage" value="20 of 22" detail="2 spots still open" icon={<Users01 size={17} />} href="/service" />
          <StatCard label="Priority follow-ups" value="4" detail="Before Sunday morning" icon={<CheckCircle size={17} />} href="/tasks" />
          <StatCard label="Upcoming gatherings" value="3" detail="Over the next few weeks" icon={<Heart size={17} />} href="/church-life" />
        </div>

        <section className="mp-ai-brief">
          <div className="mp-ai-brief-copy"><span className="mp-eyebrow">MINISTRY AI · DEEPSEEK</span><h2>What needs attention this week?</h2><p>Get a short review of service gaps, open follow-ups, and upcoming church gatherings.</p></div>
          <MinistryAIQuickAction action="operations-review" label="Review this week" prompt="Create a concise weekly ministry brief from the church work on this page. Rank urgent volunteer gaps and open follow-ups, then give three practical next steps. Flag missing information instead of guessing." />
        </section>

        <div className="mp-dashboard-grid">
          <section className="mp-panel mp-service-summary">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">THIS SUNDAY</span><h2>Service team coverage</h2></div><Link href="/service">View service plan <ArrowUpRight size={14} /></Link></div>
            <div className="mp-service-summary-main"><div><strong>Sunday worship</strong><span>November 29 · 9:00 AM · New Mercy Church</span></div><span className="mp-coverage-number">91%</span></div>
            <div aria-label="20 of 22 service roles covered" className="mp-progress-track"><span style={{ width: "91%" }} /></div>
            <div className="mp-coverage-legend"><span><i className="mp-legend-filled" />20 confirmed</span><span><i className="mp-legend-open" />2 open spots</span></div>
            <div className="mp-open-roles">
              <Link href="/service"><span className="mp-role-avatar">K</span><span><strong>Kids check-in</strong><small>2 volunteers needed · 8:40 AM</small></span><span className="mp-status-pill is-open">Needs coverage</span></Link>
              <Link href="/service"><span className="mp-role-avatar mp-role-avatar-teal">W</span><span><strong>Welcome desk</strong><small>2 volunteers needed · 8:30 AM</small></span><span className="mp-status-pill is-open">Needs coverage</span></Link>
            </div>
          </section>

          <section className="mp-panel mp-attention-panel">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">BEFORE SUNDAY</span><h2>Needs attention</h2></div><Link href="/tasks">All tasks <ArrowUpRight size={14} /></Link></div>
            {STARTER_MINISTRY_TASKS.filter((task) => task.status !== "Done" && (task.priority === "High" || task.priority === "Highest")).slice(0, 3).map((task) => <TaskMini key={task.key} task={task} />)}
            <Link className="mp-panel-bottom-link" href="/tasks">See all open tasks <ArrowUpRight size={14} /></Link>
          </section>

          <section className="mp-panel">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">COMING UP</span><h2>Church calendar</h2></div><Link href="/calendar">Open calendar <ArrowUpRight size={14} /></Link></div>
            {CHURCH_EVENTS.slice(0, 2).map((event) => <Link className="mp-event-row" href="/church-life" key={event.id}><span className="mp-date-tile"><strong>{event.date.split(" ")[1].replace(",", "")}</strong><small>{event.date.split(" ")[0]}</small></span><span><strong>{event.title}</strong><small>{event.date} · {event.time} · {event.place}</small></span><ArrowUpRight size={14} /></Link>)}
          </section>

          <section className="mp-panel">
            <div className="mp-panel-heading"><div><span className="mp-eyebrow">YOUR CHURCH TEAMS</span><h2>Projects in progress</h2></div><Link href="/projects/all">All projects <ArrowUpRight size={14} /></Link></div>
            {MINISTRY_PROJECTS.slice(0, 3).map((project) => <Link className="mp-project-row" href={project.href} key={project.key}><span className={`mp-project-mark tone-${project.tone}`}>{project.initials}</span><span><strong>{project.name}</strong><small>{project.team} · led by {project.lead}</small></span><span className="mp-project-state">{project.status}</span></Link>)}
          </section>
        </div>
        <DemoNote>Choose a card to open its service plan, task list, or project workspace.</DemoNote>
      </section>
    </div>
  );
}

function TaskMini({ task }: { task: MinistryTask }) {
  return <Link className="mp-task-mini" href={`/tasks#${task.key}`}><span className={`mp-priority mp-priority-${task.priority.toLowerCase()}`}><i />{task.priority}</span><span><strong>{task.title}</strong><small>{task.key} · {task.team}</small></span><span className={`mp-avatar mp-avatar-${task.initials.toLowerCase()}`}>{task.initials}</span></Link>;
}

function ProjectCard({ project }: { project: typeof MINISTRY_PROJECTS[number] }) {
  return <Link className="mp-project-card" href={project.href}>
    <div className="mp-project-card-top"><span className={`mp-project-mark tone-${project.tone}`}>{project.initials}</span><span className="mp-project-state"><i />{project.status}</span></div>
    <h2>{project.name}</h2><p>{project.description}</p>
    <div className="mp-project-card-meta"><span>{project.key}</span><span>{project.team}</span></div>
    <div className="mp-project-card-footer"><span><span className="mp-avatar mp-avatar-ej">{project.lead.split(" ").map((part) => part[0]).join("")}</span> {project.lead}</span><span>Due {project.due}</span></div>
  </Link>;
}

function ProjectsPage({ view }: { view: string }) {
  const [query, setQuery] = useState("");
  const [createdProjects, setCreatedProjects] = useState<typeof MINISTRY_PROJECTS[number][]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [team, setTeam] = useState("All teams");

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setCreatedProjects(readDemoState(DEMO_PROJECTS_STORAGE_KEY, [] as typeof MINISTRY_PROJECTS[number][]));
      setProjectsLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (projectsLoaded) writeDemoState(DEMO_PROJECTS_STORAGE_KEY, createdProjects);
  }, [createdProjects, projectsLoaded]);

  const title = view === "personal" ? "My projects" : view === "team" ? "Ministry teams" : view === "shared-with-me" ? "Shared with me" : view === "archive" ? "Archived projects" : "All projects";
  const baseProjects = view === "personal" ? MINISTRY_PROJECTS.filter((project) => project.lead === "Esther Johnson")
    : view === "shared-with-me" ? MINISTRY_PROJECTS.slice(0, 2)
      : view === "archive" ? MINISTRY_PROJECTS.filter((project) => project.status === "Done")
        : MINISTRY_PROJECTS;
  const availableTeams = Array.from(new Set([...baseProjects, ...createdProjects].map((project) => project.team)));
  const visibleProjects = [...baseProjects, ...createdProjects].filter((project) =>
    `${project.name} ${project.team} ${project.lead}`.toLowerCase().includes(query.trim().toLowerCase())
    && (team === "All teams" || project.team === team),
  );

  function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!projectName.trim()) return;
    const slug = projectName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (!slug) return;
    setCreatedProjects((current) => [...current, {
      key: `TEAM-${current.length + 1}`,
      name: projectName.trim(),
      description: projectDescription.trim() || "A new ministry project for the church team.",
      team: "Church team",
      lead: "Esther Johnson",
      due: "Set a date",
      status: "To do",
      href: `/projects/${slug}/overview`,
      initials: projectName.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      tone: "blue",
    }]);
    setProjectName(""); setProjectDescription(""); setCreateOpen(false);
  }

  return <div className="mp-workspace"><section className="mp-page-content">
    <PageHeading eyebrow="CHURCH WORK" title={title} description="Bring service plans, outreach, and ministry team projects together." action={<><MinistryAIQuickAction action="task-plan" label="Plan a project with AI" prompt="Suggest a practical sequence of next steps for the ministry work visible on this page. Keep steps small and reviewable." getContext={() => ({ projects: visibleProjects.map(({ key, name, description, team, lead, due, status }) => ({ key, name, description, team, lead, due, status })), filters: { search: query, team } })} /><button className="mp-primary-button" onClick={() => setCreateOpen(true)} type="button"><Plus size={16} /> Create project</button></>} />
    <div className="mp-project-toolbar"><label className="mp-search"><SearchLg size={16} /><input aria-label="Search projects" onChange={(event) => setQuery(event.target.value)} placeholder="Find a project or team" value={query} /></label><label className="mp-select-filter"><FilterLines size={15} /><select aria-label="Filter projects by team" onChange={(event) => setTeam(event.target.value)} value={team}><option>All teams</option>{availableTeams.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={13} /></label><span className="mp-toolbar-subtle">{visibleProjects.length} projects</span></div>
    {view === "team" && <div className="mp-team-pills"><button aria-pressed={team === "All teams"} className={team === "All teams" ? "is-active" : ""} onClick={() => setTeam("All teams")} type="button">All teams</button>{availableTeams.map((item) => <button aria-pressed={team === item} className={team === item ? "is-active" : ""} key={item} onClick={() => setTeam(item)} type="button">{item}</button>)}</div>}
    <div className="mp-project-grid">{visibleProjects.map((project) => <ProjectCard key={`${project.key}-${project.name}`} project={project} />)}</div>
    {visibleProjects.length === 0 && <EmptyState title="No projects here yet" description="Try another search or create a ministry project to get started." />}
    <DemoNote>Projects and people in this workspace are examples, not a live church directory.</DemoNote>
  </section>
  {createOpen && <div className="mp-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setCreateOpen(false)}><section aria-modal="true" aria-labelledby="new-project-title" className="mp-issue-dialog" role="dialog"><div className="mp-dialog-heading"><div><span className="mp-eyebrow">NEW MERCY CHURCH</span><h2 id="new-project-title">Create project</h2></div><button aria-label="Close" className="mp-icon-button" onClick={() => setCreateOpen(false)} type="button">×</button></div><form className="mp-issue-form" onSubmit={saveProject}><label className="mp-field"><span>Project name</span><input autoFocus onChange={(event) => setProjectName(event.target.value)} placeholder="e.g. Community meal" value={projectName} /></label><label className="mp-field"><span>Purpose</span><textarea onChange={(event) => setProjectDescription(event.target.value)} placeholder="What is the team working toward?" rows={3} value={projectDescription} /></label><div className="mp-dialog-footer"><span>Saved to this prototype session only.</span><div><button className="mp-secondary-button" onClick={() => setCreateOpen(false)} type="button">Cancel</button><button className="mp-primary-button" type="submit">Create project</button></div></div></form></section></div>}
  </div>;
}

function ProjectTabs({ active, project = MINISTRY_PROJECTS[0] }: { active: "Overview" | "Board" | "List" | "Calendar"; project?: typeof MINISTRY_PROJECTS[number] }) {
  const baseHref = project.href.replace(/\/overview$/, "");
  const tabs = [
    { label: "Overview", href: `${baseHref}/overview` },
    { label: "Board", href: `${baseHref}/board` },
    { label: "List", href: `${baseHref}/list` },
    { label: "Calendar", href: `${baseHref}/calendar` },
  ];
  return <nav aria-label={`${project.name} views`} className="mp-project-tabs">{tabs.map((tab) => <Link aria-current={active === tab.label ? "page" : undefined} className={`mp-view-tab${active === tab.label ? " is-active" : ""}`} href={tab.href} key={tab.label}>{tab.label}</Link>)}</nav>;
}

function projectForSlug(slug: string, createdProjects: typeof MINISTRY_PROJECTS[number][] = []) {
  return MINISTRY_PROJECTS.find((project) => project.href.split("/")[2] === slug)
    ?? createdProjects.find((project) => project.href.split("/")[2] === slug)
    ?? {
    key: slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "TEAM",
    name: slug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ") || "Ministry project",
    description: "Plan the work, support volunteers, and keep your ministry team moving together.",
    team: "Church team",
    lead: "Esther Johnson",
    due: "Set a date",
    status: "To do",
    href: `/projects/${slug}/overview`,
    initials: slug.split("-").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "MP",
    tone: "blue",
  };
}

function SundayServiceOverview() {
  return <div className="mp-workspace"><section className="mp-page-content">
    <PageHeading eyebrow="NEW MERCY CHURCH · PROJECT NMC" title="Sunday service" description="Prepare the Sunday gathering and coordinate the people who make it welcoming." action={<><MinistryAIQuickAction action="operations-review" label="Review plan with AI" prompt="Review this Sunday service project for volunteer coverage risks, open tasks, and the next practical steps. Do not assign or contact anyone." getContext={() => ({ project: MINISTRY_PROJECTS[0], tasks: aiTaskContext(STARTER_MINISTRY_TASKS.filter((task) => task.status !== "Done")), ...serviceAIContext("2026-11-29") })} /><Link className="mp-primary-button" href="/projects/sunday-service/board"><ArrowUpRight size={16} /> Open board</Link></>} />
    <ProjectTabs active="Overview" />
    <DemoNote>Sunday, November 29 · 9:00 AM · New Mercy Church. This sample plan uses fictional volunteer data.</DemoNote>
        <div className="mp-project-overview-grid">
      <section className="mp-panel mp-overview-main"><div className="mp-panel-heading"><div><span className="mp-eyebrow">SERVICE READINESS</span><h2>This Sunday at a glance</h2></div><span className="mp-status-pill is-progress">In progress</span></div>
        <div className="mp-overview-service-date"><Calendar size={18} /><div><strong>Sunday, November 29</strong><span>9:00 AM service · Sanctuary</span></div></div>
        <div className="mp-progress-track"><span style={{ width: "91%" }} /></div><div className="mp-overview-progress-label"><strong>20 of 22 volunteer roles confirmed</strong><span>2 still open</span></div>
        <div className="mp-overview-actions"><Link className="mp-secondary-button" href="/service">Review volunteer schedule</Link><Link className="mp-secondary-button" href="/projects/sunday-service/board">View team tasks</Link></div>
      </section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">TEAM</span><h2>Ministry leads</h2></div><Link href="/people">View people <ArrowUpRight size={14} /></Link></div>{CHURCH_PEOPLE.slice(0, 4).map((person) => <div className="mp-person-line" key={person.initials}><span className={`mp-avatar mp-avatar-${person.initials.toLowerCase()}`}>{person.initials}</span><span><strong>{person.name}</strong><small>{person.team}</small></span></div>)}</section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">UP NEXT</span><h2>Service work</h2></div><Link href="/projects/sunday-service/list">All tasks <ArrowUpRight size={14} /></Link></div>{STARTER_MINISTRY_TASKS.filter((task) => task.status !== "Done").slice(0, 4).map((task) => <TaskMini key={task.key} task={task} />)}</section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">PROJECT DETAILS</span><h2>Plan and contacts</h2></div></div><div className="mp-detail-list"><div><span>Project lead</span><strong>Esther Johnson</strong></div><div><span>Ministries</span><strong>Worship · Hospitality · Kids</strong></div><div><span>Meeting place</span><strong>New Mercy Church · Sanctuary</strong></div><div><span>Next planning check-in</span><strong>Friday · 4:00 PM</strong></div></div></section>
    </div>
  </section></div>;
}

function MinistryProjectOverview({ project, taskItems }: { project: typeof MINISTRY_PROJECTS[number]; taskItems: MinistryTask[] }) {
  const baseHref = project.href.replace(/\/overview$/, "");
  const openTasks = taskItems.filter((task) => task.status !== "Done");
  return <div className="mp-workspace"><section className="mp-page-content">
    <PageHeading eyebrow={`NEW MERCY CHURCH · ${project.key}`} title={project.name} description={project.description} action={<><MinistryAIQuickAction action="task-plan" label="Plan next steps with AI" prompt={`Turn the goal for ${project.name} into clear, reviewable steps for ${project.team}. Use only known dates and suggest owners only when supported.`} getContext={() => ({ project: { key: project.key, name: project.name, description: project.description, team: project.team, lead: project.lead, due: project.due, status: project.status }, tasks: aiTaskContext(openTasks) })} /><Link className="mp-primary-button" href={`${baseHref}/board`}>Open board <ArrowUpRight size={15} /></Link></>} />
    <ProjectTabs active="Overview" project={project} />
    <DemoNote>{project.team} · Led by {project.lead} · Sample church project.</DemoNote>
    <div className="mp-project-overview-grid">
      <section className="mp-panel mp-overview-main"><div className="mp-panel-heading"><div><span className="mp-eyebrow">PROJECT STATUS</span><h2>Current plan</h2></div><span className="mp-status-pill is-progress">{project.status}</span></div><p className="mp-panel-intro">Coordinate this work with {project.team.toLowerCase()} and keep each next step clear for the people serving.</p><div className="mp-detail-list"><div><span>Project lead</span><strong>{project.lead}</strong></div><div><span>Ministry team</span><strong>{project.team}</strong></div><div><span>Next milestone</span><strong>{project.due}</strong></div></div><div className="mp-overview-actions"><Link className="mp-secondary-button" href={`${baseHref}/board`}>Open project board</Link><Link className="mp-secondary-button" href={`${baseHref}/calendar`}>See key dates</Link></div></section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">NEXT STEPS</span><h2>Work in this project</h2></div><Link href={`${baseHref}/list`}>View list <ArrowUpRight size={14} /></Link></div>{taskItems.length ? taskItems.slice(0, 4).map((task) => <Link className="mp-task-mini" href={`${baseHref}/board#${task.key}`} key={task.key}><span className={`mp-priority mp-priority-${task.priority.toLowerCase()}`}><i />{task.priority}</span><span><strong>{task.title}</strong><small>{task.key} · {task.team}</small></span><span className="mp-project-state">{task.status}</span></Link>) : <EmptyState title="No tasks yet" description="Open the board to add the first step for this ministry project." />}</section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">PEOPLE</span><h2>Team contacts</h2></div><Link href="/people">View people <ArrowUpRight size={14} /></Link></div>{CHURCH_PEOPLE.filter((person) => person.team === project.team).slice(0, 3).map((person) => <div className="mp-person-line" key={person.initials}><span className={`mp-avatar mp-avatar-${person.initials.toLowerCase()}`}>{person.initials}</span><span><strong>{person.name}</strong><small>{person.role}</small></span></div>)}{!CHURCH_PEOPLE.some((person) => person.team === project.team) && <div className="mp-person-line"><span className="mp-avatar mp-avatar-ej">{project.lead.split(" ").map((part) => part[0]).join("")}</span><span><strong>{project.lead}</strong><small>Project lead · {project.team}</small></span></div>}</section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">PROJECT SNAPSHOT</span><h2>Team progress</h2></div></div><div className="mp-detail-list"><div><span>Open tasks</span><strong>{openTasks.length}</strong></div><div><span>Completed tasks</span><strong>{taskItems.length - openTasks.length}</strong></div><div><span>Project due</span><strong>{project.due}</strong></div><div><span>Ministry team</span><strong>{project.team}</strong></div></div></section>
    </div>
  </section></div>;
}

function TaskListPage({ projectOnly = false, project = MINISTRY_PROJECTS[0], taskItems = STARTER_MINISTRY_TASKS }: { projectOnly?: boolean; project?: typeof MINISTRY_PROJECTS[number]; taskItems?: MinistryTask[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [aiTasks, setAiTasks] = useState<MinistryTask[]>([]);
  const [boardTasks, setBoardTasks] = useState<MinistryTask[]>([]);
  const [planTasks, setPlanTasks] = useState<MinistryTask[]>([]);
  useEffect(() => {
    const refreshAiTasks = () => setAiTasks(readMinistryAITasks());
    const refreshPlanTasks = () => setPlanTasks(planTasksToMinistryTasks(readMinistryPlans()));
    const refreshBoardTasks = () => {
      const keys = projectOnly ? [project.key] : MINISTRY_PROJECTS.map((item) => item.key);
      setBoardTasks(keys.flatMap((key) => {
        const saved = readDemoState<MinistryTask[] | null>(`ministry-demo-board-tasks-v1:${key}`, null);
        return Array.isArray(saved) ? saved : [];
      }));
    };
    refreshAiTasks();
    refreshPlanTasks();
    void loadMinistryPlans().then((plans) => setPlanTasks(planTasksToMinistryTasks(plans)));
    refreshBoardTasks();
    window.addEventListener(MINISTRY_AI_TASKS_UPDATED_EVENT, refreshAiTasks);
    window.addEventListener(MINISTRY_PLANS_UPDATED_EVENT, refreshPlanTasks);
    window.addEventListener(DEMO_STATE_UPDATED_EVENT, refreshBoardTasks);
    return () => {
      window.removeEventListener(MINISTRY_AI_TASKS_UPDATED_EVENT, refreshAiTasks);
      window.removeEventListener(MINISTRY_PLANS_UPDATED_EVENT, refreshPlanTasks);
      window.removeEventListener(DEMO_STATE_UPDATED_EVENT, refreshBoardTasks);
    };
  }, [project.key, projectOnly]);
  const relatedAiTasks = useMemo(() => projectOnly ? aiTasks.filter((task) => task.projectKey === project.key) : aiTasks, [projectOnly, aiTasks, project.key]);
  const source = useMemo(() => {
    const merged = new Map(taskItems.map((task) => [task.key, task]));
    for (const task of boardTasks) merged.set(task.key, task);
    for (const task of [...relatedAiTasks, ...planTasks]) merged.set(task.key, task);
    return [...merged.values()];
  }, [boardTasks, relatedAiTasks, planTasks, taskItems]);
  const tasks = useMemo(() => source.filter((task) => (!query || `${task.title} ${task.key} ${task.team} ${task.assignee}`.toLowerCase().includes(query.toLowerCase())) && (status === "All statuses" || task.status === status)), [query, source, status]);
  const title = projectOnly ? `${project.name} tasks` : "Tasks";

  return <div className="mp-workspace"><section className="mp-page-content">
    {projectOnly ? <><PageHeading eyebrow={`PROJECT ${project.key} · ${project.name.toUpperCase()}`} title={title} description="A practical list of the work the church team is coordinating." action={<><MinistryAIQuickAction action="task-plan" label="Plan tasks with AI" prompt={`Review the visible tasks for ${project.name} and suggest clear, reviewable next steps for ${project.team}.`} getContext={() => ({ project: { key: project.key, name: project.name, team: project.team }, tasks: aiTaskContext(tasks), filters: { search: query, status } })} /><Link className="mp-primary-button" href={`${project.href.replace(/\/overview$/, "")}/board`}><ArrowUpRight size={16} /> Open board</Link></>} /><ProjectTabs active="List" project={project} /></> : <PageHeading eyebrow="CHURCH WORK" title={title} description="Track follow-ups, service preparation, and ministry team tasks in one place." action={<><MinistryAIQuickAction action="task-plan" label="Plan tasks with AI" prompt="Turn the currently visible church task list into a short set of practical, reviewable next steps. Keep existing dates and owners only when supported." getContext={() => ({ tasks: aiTaskContext(tasks), filters: { search: query, status } })} /><Link className="mp-primary-button" href="/projects/sunday-service/board"><ArrowUpRight size={16} /> Open board</Link></>} />}
    <div className="mp-project-toolbar"><label className="mp-search"><SearchLg size={16} /><input aria-label="Search tasks" onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks, teams, or people" value={query} /></label><label className="mp-select-filter"><FilterLines size={15} /><select aria-label="Filter tasks by status" onChange={(event) => setStatus(event.target.value)} value={status}>{["All statuses", ...["Backlog", "To do", "In progress", "Done"]].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={13} /></label><span className="mp-toolbar-subtle">{tasks.length} tasks</span></div>
    <div className="mp-list-view"><div className="mp-list-header"><span>Task</span><span>Status</span><span>Priority</span><span>Assigned to</span><span>Due date</span></div>{tasks.map((task) => <Link className="mp-list-row" id={task.key} href={task.origin === "ai-draft" ? `#${task.key}` : `${projectOnly ? project.href.replace(/\/overview$/, "") : "/projects/sunday-service"}/board#${task.key}`} key={task.key}><span className="mp-list-summary"><span className="mp-list-issue-key">{task.key}</span><strong>{task.title}</strong><small>{task.origin === "ai-draft" ? `Ministry AI draft · ${task.team}${task.suggestedOwner ? ` · suggested: ${task.suggestedOwner}` : ""}` : task.team}</small></span><span><i className={`mp-status-marker mp-marker-${task.status.toLowerCase().replaceAll(" ", "-")}`} />{task.status}</span><span className={`mp-priority mp-priority-${task.priority.toLowerCase()}`}><i />{task.priority}</span><span><span className={`mp-avatar mp-avatar-${task.initials.toLowerCase()}`}>{task.initials}</span>{task.assignee}</span><span>{task.due}</span></Link>)}</div>
    {tasks.length === 0 && <EmptyState title="No tasks found" description="Try another search or clear the status filter." />}
    <DemoNote>Task changes on the board are for demonstration and do not notify volunteers.</DemoNote>
  </section></div>;
}

function ServiceCalendarPage({ projectOnly = false, project = MINISTRY_PROJECTS[0], taskItems = STARTER_MINISTRY_TASKS }: { projectOnly?: boolean; project?: typeof MINISTRY_PROJECTS[number]; taskItems?: MinistryTask[] }) {
  const [ministryPlans, setMinistryPlans] = useState<MinistryPlan[]>([]);
  useEffect(() => {
    const refresh = () => setMinistryPlans(readMinistryPlans());
    void loadMinistryPlans().then(setMinistryPlans);
    window.addEventListener(MINISTRY_PLANS_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(MINISTRY_PLANS_UPDATED_EVENT, refresh);
  }, []);
  return <div className="mp-workspace"><section className="mp-page-content">
    {projectOnly ? <><PageHeading eyebrow={`PROJECT ${project.key} · ${project.name.toUpperCase()}`} title={`${project.name} calendar`} description="See key dates, milestones, and the work your ministry team is coordinating." action={<MinistryAIQuickAction action="event-plan" label="Plan key dates with AI" prompt={`Create a simple milestone sequence for ${project.name}. Use known dates only and flag anything the team must confirm.`} getContext={() => ({ project: { key: project.key, name: project.name, description: project.description, team: project.team, due: project.due }, milestones: aiTaskContext(taskItems) })} />} /><ProjectTabs active="Calendar" project={project} /></> : <PageHeading eyebrow="NEW MERCY CHURCH" title="Church calendar" description="Upcoming worship, volunteer, and community gatherings." action={<MinistryAIQuickAction action="event-plan" label="Plan an event with AI" prompt="Build a practical run sheet for the next church gathering shown here. Use the known date, time, and location; flag missing details instead of guessing." getContext={() => ({ services: UPCOMING_SERVICES, events: CHURCH_EVENTS.map(({ title, description, date, time, place, team, attendees }) => ({ title, description, date, time, place, team, attendees })) })} />} />}
    <DemoNote>Sample entries are labeled. Plans saved with Ministry AI appear below and connect their tasks and unsent announcement drafts across the shared demo workspace.</DemoNote>
    {!projectOnly && ministryPlans.length > 0 && <section className="mp-panel mp-calendar-list"><div className="mp-panel-heading"><div><span className="mp-eyebrow">YOUR CONNECTED PLANS</span><h2>Gatherings you’re preparing</h2></div><Link href="/plan">Create a plan <ArrowUpRight size={14} /></Link></div>{ministryPlans.map((plan) => <div className="mp-calendar-row" key={plan.id}><span className="mp-date-tile"><strong>{plan.date ? plan.date.split(/\s+/)[1]?.replace(",", "") ?? "—" : "—"}</strong><small>{plan.date ? plan.date.split(/\s+/)[0] : "Date"}</small></span><span className="mp-calendar-row-copy"><strong>{plan.title}</strong><small>{[plan.date, plan.time, plan.location].filter(Boolean).join(" · ") || "Date and place to confirm"} · {plan.roles.reduce((sum, role) => sum + role.count, 0)} volunteer places</small></span><span className="mp-calendar-coverage">AI plan</span><Link className="mp-secondary-button" href="/plan">Open plan</Link></div>)}</section>}
    {projectOnly && project.key !== MINISTRY_PROJECTS[0].key ? <section className="mp-panel mp-calendar-list"><div className="mp-panel-heading"><div><span className="mp-eyebrow">PROJECT MILESTONES</span><h2>{project.name}</h2></div><Link href={`${project.href.replace(/\/overview$/, "")}/list`}>View tasks <ArrowUpRight size={14} /></Link></div>{taskItems.map((task) => <div className="mp-calendar-row" key={task.key}><span className="mp-date-tile"><strong>{task.due.split(" ")[1] ?? "—"}</strong><small>{task.due.split(" ")[0] ?? "Date"}</small></span><span className="mp-calendar-row-copy"><strong>{task.title}</strong><small>{task.due} · {task.team} · {task.assignee}</small></span><span className="mp-calendar-coverage">{task.status}</span><Link className="mp-secondary-button" href={`${project.href.replace(/\/overview$/, "")}/board#${task.key}`}>Open task</Link></div>)}</section> : <section className="mp-panel mp-calendar-list"><div className="mp-panel-heading"><div><span className="mp-eyebrow">UPCOMING SERVICES</span><h2>Sunday gatherings</h2></div><Link href="/service">Open service plan <ArrowUpRight size={14} /></Link></div>{UPCOMING_SERVICES.map((service) => <div className="mp-calendar-row" key={service.date}><span className="mp-date-tile"><strong>{service.date.split(" ")[2].replace(",", "")}</strong><small>{service.date.split(" ")[1]}</small></span><span className="mp-calendar-row-copy"><strong>{service.name}</strong><small>{service.date} · {service.time} · Sanctuary</small></span><span className="mp-calendar-coverage">{service.status}</span><Link className="mp-secondary-button" href="/service">Plan</Link></div>)}</section>}
    <section className="mp-panel mp-calendar-list"><div className="mp-panel-heading"><div><span className="mp-eyebrow">COMMUNITY GATHERINGS</span><h2>Church life</h2></div><Link href="/church-life">Events and RSVPs <ArrowUpRight size={14} /></Link></div>{CHURCH_EVENTS.map((event) => <div className="mp-calendar-row" key={event.id}><span className="mp-date-tile"><strong>{event.date.split(" ")[1].replace(",", "")}</strong><small>{event.date.split(" ")[0]}</small></span><span className="mp-calendar-row-copy"><strong>{event.title}</strong><small>{event.date} · {event.time} · {event.place}</small></span><span className="mp-calendar-coverage">{event.attendees} attending</span><Link className="mp-secondary-button" href="/church-life">Details</Link></div>)}</section>
  </section></div>;
}

function ReportsPage() {
  const coverageByTeam = [
    { name: "Worship", value: 94, people: "16 of 17 roles" },
    { name: "Hospitality", value: 82, people: "9 of 11 roles" },
    { name: "Kids ministry", value: 73, people: "8 of 11 roles" },
    { name: "Production", value: 100, people: "6 of 6 roles" },
  ];
  return <div className="mp-workspace"><section className="mp-page-content">
    <PageHeading eyebrow="CHURCH WORK · DEMO METRICS" title="Reports" description="Spot volunteer coverage gaps and review how ministry teams are doing." action={<><MinistryAIQuickAction action="operations-review" label="Review ministry gaps with AI" prompt="Review the volunteer coverage and open church work on this page. Rank the largest gaps and propose next steps without inventing reasons or contacting volunteers." getContext={() => ({ coverageSnapshot: coverageByTeam.map(({ name, value, people }) => ({ team: name, percentage: value, roles: people })), metrics: { rolesFilled: "84%", volunteerResponses: "91%", peopleServing: 42, openRolesThisSunday: 4 }, tasks: aiTaskContext(STARTER_MINISTRY_TASKS.filter((task) => task.status !== "Done")) })} /><button className="mp-secondary-button" type="button"><Calendar size={15} /> November 2026 <ChevronDown size={13} /></button></>} />
    <DemoNote>Coverage figures below are sample values and are not connected to a live church roster.</DemoNote>
    <div className="mp-stats-grid"><StatCard label="Roles filled this month" value="84%" detail="Across Sunday services" icon={<CheckCircle size={17} />} /><StatCard label="Volunteer responses" value="91%" detail="Replies received within 2 days" icon={<MessageChatCircle size={17} />} /><StatCard label="People serving" value="42" detail="Across 6 ministry teams" icon={<Users01 size={17} />} /><StatCard label="Open roles this Sunday" value="4" detail="Kids check-in and welcome desk" icon={<Calendar size={17} />} href="/service" /></div>
    <div className="mp-report-grid"><section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">TEAM COVERAGE</span><h2>Roles filled by ministry</h2></div><span className="mp-report-period">This month</span></div><div className="mp-coverage-list">{coverageByTeam.map((team) => <div className="mp-coverage-item" key={team.name}><div><strong>{team.name}</strong><small>{team.people}</small></div><div className="mp-progress-track"><span style={{ width: `${team.value}%` }} /></div><strong>{team.value}%</strong></div>)}</div></section>
      <section className="mp-panel"><div className="mp-panel-heading"><div><span className="mp-eyebrow">SUNDAY ATTENDANCE</span><h2>Last four gatherings</h2></div></div><div className="mp-chart-bars">{[{ day: "Nov 1", n: 142 }, { day: "Nov 8", n: 157 }, { day: "Nov 15", n: 151 }, { day: "Nov 22", n: 0 }].map((item) => <div key={item.day}><span className="mp-chart-bar-wrap"><i style={{ height: `${item.n ? 45 + item.n / 3 : 8}%` }} /></span><small>{item.day}</small><strong>{item.n || "—"}</strong></div>)}</div><p className="mp-muted-note">Attendance is entered by a church leader after each service.</p></section></div>
  </section></div>;
}

function PeoplePage() {
  const [people, setPeople] = useState(CHURCH_PEOPLE);
  const [peopleLoaded, setPeopleLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("All teams");
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ministry, setMinistry] = useState("Hospitality");
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPeople(readDemoState(DEMO_PEOPLE_STORAGE_KEY, [...CHURCH_PEOPLE]));
      setPeopleLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => {
    if (peopleLoaded) writeDemoState(DEMO_PEOPLE_STORAGE_KEY, people);
  }, [people, peopleLoaded]);
  const visiblePeople = people.filter((person) => `${person.name} ${person.team} ${person.role}`.toLowerCase().includes(query.toLowerCase()) && (team === "All teams" || person.team === team));
  const teams = ["All teams", ...Array.from(new Set(people.map((person) => person.team)))];

  function addPerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    const initials = name.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    setPeople((current) => [{ name: name.trim(), initials, team: ministry, role: "Volunteer", status: "Available", email: email.trim() || "No email added", tone: "blue" }, ...current]);
    setName(""); setEmail(""); setAddOpen(false);
  }

  return <div className="mp-workspace"><section className="mp-page-content">
    <PageHeading eyebrow="NEW MERCY CHURCH · DEMO DIRECTORY" title="People" description="Find church volunteers, ministry leads, and their serving teams." action={<><MinistryAIQuickAction action="volunteer-followup" label="Prepare follow-ups with AI" prompt="Review the currently visible volunteers and ministry teams. Suggest respectful, no-pressure follow-ups and flag missing availability; do not infer private circumstances." getContext={() => ({ people: visiblePeople.map(({ name, initials, team, role, status }) => ({ name, initials, team, role, status })), filters: { search: query, team } })} /><button className="mp-primary-button" onClick={() => setAddOpen(true)} type="button"><Plus size={16} /> Add person</button></>} />
    <DemoNote>Sample names and contact details are fictional. Adding a person here does not send an invitation.</DemoNote>
    <div className="mp-project-toolbar"><label className="mp-search"><SearchLg size={16} /><input aria-label="Search people" onChange={(event) => setQuery(event.target.value)} placeholder="Search people or teams" value={query} /></label><label className="mp-select-filter"><Users01 size={15} /><select aria-label="Filter people by team" onChange={(event) => setTeam(event.target.value)} value={team}>{teams.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={13} /></label><span className="mp-toolbar-subtle">{visiblePeople.length} people</span></div>
    <div className="mp-people-grid">{visiblePeople.map((person) => <article className="mp-person-card" id={person.initials.toLowerCase()} key={`${person.initials}-${person.name}`}><div className="mp-person-card-head"><span className={`mp-avatar mp-avatar-${person.initials.toLowerCase()}`}>{person.initials}</span><span className={`mp-status-pill ${person.status.includes("Unavailable") ? "is-neutral" : "is-open"}`}>{person.status}</span></div><h2>{person.name}</h2><p>{person.role}</p><span className="mp-team-chip">{person.team}</span>{person.email.includes("@") ? <a className="mp-person-email" href={`mailto:${person.email}`}>{person.email}</a> : <span className="mp-person-email">No email added</span>}</article>)}</div>
    {visiblePeople.length === 0 && <EmptyState title="No people found" description="Try another name or choose a different ministry team." />}
  </section>
  {addOpen && <div className="mp-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setAddOpen(false)}><section aria-modal="true" aria-labelledby="add-person-title" className="mp-issue-dialog" role="dialog"><div className="mp-dialog-heading"><div><span className="mp-eyebrow">NEW MERCY CHURCH</span><h2 id="add-person-title">Add person</h2></div><button aria-label="Close" className="mp-icon-button" onClick={() => setAddOpen(false)} type="button">×</button></div><form className="mp-issue-form" onSubmit={addPerson}><label className="mp-field"><span>Name</span><input autoFocus onChange={(event) => setName(event.target.value)} placeholder="Volunteer name" value={name} /></label><label className="mp-field"><span>Email (optional)</span><input onChange={(event) => setEmail(event.target.value)} placeholder="name@example.org" type="email" value={email} /></label><label className="mp-field"><span>Ministry team</span><select onChange={(event) => setMinistry(event.target.value)} value={ministry}>{teams.slice(1).map((item) => <option key={item}>{item}</option>)}</select></label><div className="mp-dialog-footer"><span>Saved in this demo session; no invitation is sent.</span><div><button className="mp-secondary-button" onClick={() => setAddOpen(false)} type="button">Cancel</button><button className="mp-primary-button" type="submit">Add person</button></div></div></form></section></div>}
  </div>;
}

function AnnouncementsPage() {
  const [ministryPlans, setMinistryPlans] = useState<MinistryPlan[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const [readLoaded, setReadLoaded] = useState(false);
  const announcements = [
    { id: "service", title: "Sunday service schedule is ready", detail: "The November 29 service plan is posted. Please review your role and arrival time.", author: "Esther Johnson", date: "Today · 9:30 AM", tag: "SERVICE TEAM" },
    { id: "pantry", title: "Community pantry pickup volunteers needed", detail: "A few hands are still needed to pack grocery boxes and welcome families on December 2.", author: "Calvin Brooks", date: "Yesterday · 2:15 PM", tag: "COMMUNITY CARE" },
    { id: "choir", title: "Christmas choir rehearsal begins December 3", detail: "All voices are welcome. Rehearsal is in the sanctuary, and childcare will be available.", author: "Maya Thomas", date: "Nov 18 · 11:00 AM", tag: "WORSHIP" },
  ];
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setRead(readDemoState(DEMO_ANNOUNCEMENTS_READ_STORAGE_KEY, [] as string[]));
      setReadLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => {
    const refresh = () => setMinistryPlans(readMinistryPlans());
    void loadMinistryPlans().then(setMinistryPlans);
    window.addEventListener(MINISTRY_PLANS_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(MINISTRY_PLANS_UPDATED_EVENT, refresh);
  }, []);
  useEffect(() => {
    if (readLoaded) writeDemoState(DEMO_ANNOUNCEMENTS_READ_STORAGE_KEY, read);
  }, [read, readLoaded]);
  return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="CHURCH LIFE" title="Announcements" description="Updates from ministry leads and the church office." action={<><MinistryAIQuickAction action="announcement" label="Draft an update with AI" prompt="Draft a warm, factual church announcement using only the sample updates and details on this page. Keep it as an unsent draft." getContext={() => ({ announcements: announcements.map(({ title, detail, author, date, tag }) => ({ title, detail, author, date, tag })) })} /><Link className="mp-secondary-button" href="/church-life">Upcoming events <ArrowUpRight size={14} /></Link></>} /><DemoNote>Sample announcements are not published. AI drafts from your plans are shown below and remain unsent.</DemoNote>{ministryPlans.filter((plan) => plan.announcement.trim()).length > 0 && <section className="mp-panel mp-connected-drafts"><div className="mp-panel-heading"><div><span className="mp-eyebrow">CONNECTED PLAN DRAFTS</span><h2>Needs leader review</h2></div><Link href="/plan">Plan with AI <ArrowUpRight size={14} /></Link></div>{ministryPlans.filter((plan) => plan.announcement.trim()).map((plan) => <article className="mp-connected-draft" key={plan.id}><div><span className="mp-eyebrow">UNSENT · {plan.title}</span><p>{plan.announcement}</p></div><Link className="mp-secondary-button" href="/plan">Open plan</Link></article>)}</section>}<div className="mp-announcement-list">{announcements.map((item) => <article className={`mp-announcement${read.includes(item.id) ? " is-read" : ""}`} key={item.id}><span className="mp-announcement-mark"><MessageChatCircle size={17} /></span><div className="mp-announcement-copy"><span className="mp-eyebrow">{item.tag}</span><h2>{item.title}</h2><p>{item.detail}</p><small>{item.author} · {item.date}</small></div><button className="mp-secondary-button" onClick={() => setRead((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])} type="button">{read.includes(item.id) ? "Marked read" : "Mark as read"}</button></article>)}</div></section></div>;
}

function SettingsPage() {
  const [preferences, setPreferences] = useState(DEFAULT_DEMO_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPreferences(readDemoState(DEMO_SETTINGS_STORAGE_KEY, DEFAULT_DEMO_SETTINGS));
      setSettingsLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);
  function update<K extends keyof typeof DEFAULT_DEMO_SETTINGS>(key: K, value: (typeof DEFAULT_DEMO_SETTINGS)[K]) {
    setPreferences((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }
  function savePreferences() {
    setSaved(writeDemoState(DEMO_SETTINGS_STORAGE_KEY, preferences));
  }
  return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="NEW MERCY CHURCH" title="Settings" description="Manage this demo workspace's preferences." /><DemoNote>Preferences are saved in this browser only. No email, reminder, or external church setting is changed.</DemoNote><div className="mp-settings-layout"><nav aria-label="Settings sections" className="mp-settings-nav"><a className="is-active" href="#workspace">Workspace</a><a href="#services">Services</a><a href="#notifications">Notifications</a><a href="#privacy">Privacy</a></nav><div className="mp-panel mp-settings-panel"><div id="workspace" className="mp-settings-section"><span className="mp-eyebrow">WORKSPACE</span><h2>Church details</h2><label className="mp-field"><span>Church name</span><input onChange={(event) => update("churchName", event.target.value)} value={preferences.churchName} /></label><label className="mp-field"><span>Time zone</span><select onChange={(event) => update("timeZone", event.target.value)} value={preferences.timeZone}><option value="America/New_York">Eastern Time (US & Canada)</option><option value="America/Chicago">Central Time (US & Canada)</option><option value="America/Denver">Mountain Time (US & Canada)</option><option value="America/Los_Angeles">Pacific Time (US & Canada)</option></select></label></div><div id="services" className="mp-settings-section"><span className="mp-eyebrow">SERVICES</span><h2>Sunday gathering</h2><label className="mp-field"><span>Regular service time</span><select onChange={(event) => update("serviceTime", event.target.value)} value={preferences.serviceTime}><option>8:30 AM</option><option>9:00 AM</option><option>10:30 AM</option><option>11:00 AM</option></select></label></div><div id="notifications" className="mp-settings-section"><span className="mp-eyebrow">NOTIFICATIONS</span><h2>Demo preferences</h2><ToggleRow title="Weekly team update preference" description="Saved locally; no email is sent by this prototype." checked={preferences.emailUpdates} onChange={() => update("emailUpdates", !preferences.emailUpdates)} /><ToggleRow title="Serving reminder preference" description="Saved locally; no reminders are sent by this prototype." checked={preferences.reminders} onChange={() => update("reminders", !preferences.reminders)} /></div><div id="privacy" className="mp-settings-section"><span className="mp-eyebrow">PRIVACY</span><h2>Church events</h2><ToggleRow title="Show sample church events" description="Controls whether sample events appear in Church life." checked={preferences.publicEvents} onChange={() => update("publicEvents", !preferences.publicEvents)} /></div><div className="mp-settings-save"><span>{!settingsLoaded ? "Loading saved preferences…" : saved ? "Preferences saved on this device." : "Save your local demo preferences."}</span><button className="mp-primary-button" disabled={!settingsLoaded} onClick={savePreferences} type="button">Save changes</button></div></div></div></section></div>;
}

function ToggleRow({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: () => void }) {
  return <div className="mp-toggle-row"><span><strong>{title}</strong><small>{description}</small></span><button aria-checked={checked} aria-label={title} className={`mp-toggle${checked ? " is-on" : ""}`} onClick={onChange} role="switch" type="button"><i /></button></div>;
}

function SupportPage() {
  return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="NEW MERCY CHURCH" title="Help & support" description="Quick answers for service planning, volunteers, and church events." /><div className="mp-help-grid"><Link className="mp-help-card" href="/service"><span className="mp-stat-icon"><Calendar size={17} /></span><h2>Plan a service</h2><p>Set up Sunday roles, review availability, and check coverage.</p><span>Open service plan <ArrowUpRight size={14} /></span></Link><Link className="mp-help-card" href="/people"><span className="mp-stat-icon"><Users01 size={17} /></span><h2>Manage people</h2><p>Find ministry teams and keep volunteer details together.</p><span>Open people <ArrowUpRight size={14} /></span></Link><Link className="mp-help-card" href="/projects/all"><span className="mp-stat-icon"><CheckCircle size={17} /></span><h2>Coordinate a project</h2><p>Use a project board to assign tasks and follow up with your team.</p><span>Open projects <ArrowUpRight size={14} /></span></Link><Link className="mp-help-card" href="/church-life"><span className="mp-stat-icon"><Heart size={17} /></span><h2>Share church events</h2><p>Review upcoming gatherings and local RSVP details.</p><span>Open church life <ArrowUpRight size={14} /></span></Link></div><DemoNote>Support content is included as a guide to the prototype workflow.</DemoNote></section></div>;
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="mp-empty-card"><span className="mp-stat-icon"><SearchLg size={17} /></span><h2>{title}</h2><p>{description}</p></div>;
}

export function ChurchWorkspacePage({ path }: { path: string }) {
  const [serviceDate, setServiceDate] = useState("2026-11-29");
  const [serviceDateLoaded, setServiceDateLoaded] = useState(false);
  const [createdProjects, setCreatedProjects] = useState<typeof MINISTRY_PROJECTS[number][]>([]);
  const [toast, setToast] = useState("");
  const [eventToast, setEventToast] = useState("");
  const normalized = path.replace(/\/$/, "") || "/";

  useEffect(() => {
    const refreshProjects = () => setCreatedProjects(readDemoState(DEMO_PROJECTS_STORAGE_KEY, [] as typeof MINISTRY_PROJECTS[number][]));
    const timeout = window.setTimeout(() => {
      const savedDate = window.localStorage.getItem("ministry-selected-service-date-v1");
      if (SERVICE_WEEKS.some((week) => week.date === savedDate && !week.past)) setServiceDate(savedDate!);
      setServiceDateLoaded(true);
      refreshProjects();
    }, 0);
    window.addEventListener(DEMO_STATE_UPDATED_EVENT, refreshProjects);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener(DEMO_STATE_UPDATED_EVENT, refreshProjects);
    };
  }, []);

  useEffect(() => {
    if (serviceDateLoaded) window.localStorage.setItem("ministry-selected-service-date-v1", serviceDate);
  }, [serviceDate, serviceDateLoaded]);

  if (normalized === "/dashboard") return <HomeDashboard />;
  if (normalized === "/plan") return <MinistryPlanPage />;
  if (normalized === "/service") return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="NEW MERCY CHURCH · DEMO PLAN" title="Service plan" description="Coordinate Sunday roles, check volunteer coverage, and prepare everyone to serve." action={<><MinistryAIQuickAction action="operations-review" label="Review gaps with AI" prompt={`Review volunteer coverage for the selected Sunday, ${serviceDate}. Identify open roles and propose practical follow-up steps. Do not assign or contact anyone.`} getContext={() => serviceAIContext(serviceDate)} /><label className="mp-select-filter"><Calendar size={15} /><select aria-label="Choose Sunday service date" onChange={(event) => setServiceDate(event.target.value)} value={serviceDate}>{SERVICE_WEEKS.filter((week) => !week.past).map((week) => <option key={week.date} value={week.date}>{week.fullDate}</option>)}</select><ChevronDown size={13} /></label></>} /><DemoNote>The church, people, and service details are fictional prototype data.</DemoNote><div className="mp-feature-tools"><WorkspaceTools mode="leader" selectedDate={serviceDate} onSelectDate={setServiceDate} onToast={setToast} /></div>{toast && <div className="mp-toast" role="status">{toast}</div>}</section></div>;
  if (normalized === "/my-serving") return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="VOLUNTEER VIEW · DEMO" title="My serving" description="Review your Sunday schedule, update availability, and find service details." action={<MinistryAIQuickAction action="volunteer-followup" label="Get serving help from AI" prompt="Help me prepare for the service on my schedule. Summarize my role details and what I should confirm with the team lead; do not contact anyone." getContext={() => serviceAIContext(serviceDate, true)} />} /><DemoNote>Sample volunteer profile. Availability and responses stay in this browser demo.</DemoNote><div className="mp-feature-tools"><WorkspaceTools mode="volunteer" selectedDate={serviceDate} onSelectDate={setServiceDate} onToast={setToast} /></div>{toast && <div className="mp-toast" role="status">{toast}</div>}</section></div>;
  if (normalized === "/church-life") return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="NEW MERCY CHURCH · DEMO" title="Church life" description="Find upcoming gatherings, RSVP, and discover ways to be part of the community." action={<MinistryAIQuickAction action="event-plan" label="Plan a gathering with AI" prompt="Prepare a practical run sheet for the next community gathering shown on this page. Use known details and list what the organizer still needs to confirm." getContext={() => ({ events: CHURCH_EVENTS.map(({ title, description, date, time, place, team, attendees }) => ({ title, description, date, time, place, team, attendees })) })} />} /><DemoNote>Sample gatherings and RSVP counts. No event is posted publicly from this demo.</DemoNote><div className="mp-feature-tools"><WorkspaceTools mode="community" selectedDate={serviceDate} onSelectDate={setServiceDate} onToast={setEventToast} /></div>{eventToast && <div className="mp-toast" role="status">{eventToast}</div>}</section></div>;
  if (normalized === "/projects/all" || normalized === "/projects/personal" || normalized === "/projects/team" || normalized === "/projects/shared-with-me" || normalized === "/projects/archive") return <ProjectsPage view={normalized.split("/").pop() ?? "all"} />;
  if (normalized === "/projects/sunday-service") return <SundayServiceOverview />;
  const projectRoute = normalized.match(/^\/projects\/([^/]+)\/(overview|board|list|calendar)$/);
  if (projectRoute) {
    const [, projectSlug, projectView] = projectRoute;
    const project = projectForSlug(projectSlug, createdProjects);
    const taskItems = projectSlug === "sunday-service" ? STARTER_MINISTRY_TASKS : MINISTRY_PROJECT_TASKS[projectSlug] ?? [];
    if (projectView === "board") return <MinistryKanbanBoard key={projectSlug} project={project} initialTasks={taskItems} />;
    if (projectView === "list") return <TaskListPage key={projectSlug} projectOnly project={project} taskItems={taskItems} />;
    if (projectView === "calendar") return <ServiceCalendarPage key={projectSlug} projectOnly project={project} taskItems={taskItems} />;
    return projectSlug === "sunday-service" ? <SundayServiceOverview /> : <MinistryProjectOverview project={project} taskItems={taskItems} />;
  }
  if (normalized === "/tasks") return <TaskListPage />;
  if (normalized === "/calendar") return <ServiceCalendarPage />;
  if (normalized === "/reports") return <ReportsPage />;
  if (normalized === "/ministry-council") return <MinistryCouncilPage />;
  if (normalized === "/community-pulse") return <CommunityPulsePage />;
  if (normalized === "/people") return <PeoplePage />;
  if (normalized === "/announcements") return <AnnouncementsPage />;
  if (normalized === "/settings") return <SettingsPage />;
  if (normalized === "/support") return <SupportPage />;

  return <div className="mp-workspace"><section className="mp-page-content"><PageHeading eyebrow="NEW MERCY CHURCH" title="Page not found" description="Choose Dashboard, Projects, Tasks, People, or the service plan from the sidebar." /><Link className="mp-primary-button" href="/dashboard">Go to dashboard</Link></section></div>;
}
