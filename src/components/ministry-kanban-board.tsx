"use client";

import {
  Calendar,
  Check,
  ChevronDown,
  DotsHorizontal,
  FilterLines,
  MessageChatCircle,
  Plus,
  SearchLg,
} from "@untitledui/icons";
import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import {
  CHURCH_PEOPLE,
  MINISTRY_STATUSES,
  MINISTRY_PROJECTS,
  STARTER_MINISTRY_TASKS,
  type MinistryPriority,
  type MinistryStatus,
  type MinistryTask,
} from "@/lib/church-demo-data";
import { MinistryAIQuickAction } from "@/components/ministry-ai-quick-action";
import { ministryBoardTasksStorageKey, readDemoState, writeDemoState } from "@/lib/demo-state";

type FilterMode = "all" | "open" | "high";

function TaskForm({
  task,
  initialStatus,
  onSave,
  onClose,
}: {
  task?: MinistryTask;
  initialStatus?: MinistryStatus;
  onSave: (task: MinistryTask) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<MinistryStatus>(task?.status ?? initialStatus ?? "To do");
  const [priority, setPriority] = useState<MinistryPriority>(task?.priority ?? "Medium");
  const [assignee, setAssignee] = useState(task?.assignee ?? "Unassigned");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    const person = CHURCH_PEOPLE.find((item) => item.name === assignee);
    onSave({
      key: task?.key ?? "",
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      assignee,
      initials: person?.initials ?? "—",
      team: person?.team ?? task?.team ?? "Church team",
      due: task?.due ?? "No due date",
      comments: task?.comments ?? 0,
    });
  }

  return (
    <div className="mp-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="task-form-title" aria-modal="true" className="mp-issue-dialog" role="dialog">
        <div className="mp-dialog-heading">
          <div>
            <span className="mp-eyebrow">NEW MERCY CHURCH · DEMO</span>
            <h2 id="task-form-title">{task ? task.key : "Create task"}</h2>
          </div>
          <button aria-label="Close" className="mp-icon-button" onClick={onClose} type="button">×</button>
        </div>
        <form className="mp-issue-form" onSubmit={submit}>
          <label className="mp-field">
            <span>Task name</span>
            <input autoFocus placeholder="What needs to get done?" value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="mp-field">
            <span>Details</span>
            <textarea placeholder="Add instructions or helpful context" rows={4} value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <div className="mp-field-grid">
            <label className="mp-field">
              <span>Status</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as MinistryStatus)}>
                {MINISTRY_STATUSES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="mp-field">
              <span>Priority</span>
              <select value={priority} onChange={(event) => setPriority(event.target.value as MinistryPriority)}>
                {(["Highest", "High", "Medium", "Low"] as MinistryPriority[]).map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <label className="mp-field">
            <span>Assigned to</span>
            <select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
              {["Unassigned", ...CHURCH_PEOPLE.map((item) => item.name)].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <div className="mp-dialog-footer">
            <span>Demo changes stay on this page and are not sent to volunteers.</span>
            <div>
              <button className="mp-secondary-button" onClick={onClose} type="button">Cancel</button>
              <button className="mp-primary-button" type="submit">{task ? "Save task" : "Create task"}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

export function MinistryKanbanBoard({ project = MINISTRY_PROJECTS[0], initialTasks = STARTER_MINISTRY_TASKS }: { project?: typeof MINISTRY_PROJECTS[number]; initialTasks?: MinistryTask[] }) {
  const [tasks, setTasks] = useState<MinistryTask[]>(initialTasks);
  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [activeTask, setActiveTask] = useState<MinistryTask | null>(null);
  const [newTaskStatus, setNewTaskStatus] = useState<MinistryStatus | undefined>();
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [starred, setStarred] = useState(false);
  const boardStorageKey = ministryBoardTasksStorageKey(project.key);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const savedTasks = readDemoState<MinistryTask[] | null>(boardStorageKey, null);
      const savedStarred = readDemoState<boolean>(`${boardStorageKey}:starred`, false);
      setTasks(Array.isArray(savedTasks) ? savedTasks : initialTasks);
      setStarred(savedStarred);
      setTasksLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [boardStorageKey, initialTasks]);

  useEffect(() => {
    if (!tasksLoaded) return;
    writeDemoState(boardStorageKey, tasks);
    writeDemoState(`${boardStorageKey}:starred`, starred);
  }, [boardStorageKey, starred, tasks, tasksLoaded]);

  const visibleTasks = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesSearch = !search || [task.key, task.title, task.description, task.team, task.assignee].some((value) => value.toLowerCase().includes(search));
      const matchesFilter = filter === "all" || (filter === "open" ? task.status !== "Done" : task.priority === "High" || task.priority === "Highest");
      return matchesSearch && matchesFilter;
    });
  }, [filter, query, tasks]);
  const projectBase = project.href.replace(/\/overview$/, "");

  function saveTask(updated: MinistryTask) {
    if (updated.key) {
      setTasks((current) => current.map((task) => task.key === updated.key ? updated : task));
    } else {
      setTasks((current) => {
        const nextNumber = Math.max(0, ...current.map((task) => Number(task.key.split("-").pop()) || 0)) + 1;
        return [{ ...updated, key: `${project.key.split("-")[0]}-${nextNumber}` }, ...current];
      });
    }
    setActiveTask(null);
    setNewTaskStatus(undefined);
  }

  function moveTask(key: string, status: MinistryStatus) {
    setTasks((current) => current.map((task) => task.key === key ? { ...task, status } : task));
  }

  function onDrop(event: DragEvent<HTMLElement>, status: MinistryStatus) {
    event.preventDefault();
    if (draggedKey) moveTask(draggedKey, status);
    setDraggedKey(null);
  }

  function openCreate(status?: MinistryStatus) {
    setActiveTask(null);
    setNewTaskStatus(status ?? "To do");
  }

  return (
    <div className="mp-workspace">
      <section className="mp-page-content">
        <div className="mp-project-kicker">
          <span className="mp-project-square">{project.initials}</span>
          <span>NEW MERCY CHURCH</span>
          <span className="mp-kicker-separator">·</span>
          <span>{project.name.toUpperCase()}</span>
        </div>
        <div className="mp-title-row">
          <div>
            <div className="mp-title-line"><h1>{project.name}</h1><button aria-label={starred ? "Remove project from favorites" : "Add project to favorites"} aria-pressed={starred} className="mp-star-button" onClick={() => setStarred((value) => !value)} type="button">{starred ? "★" : "☆"}</button></div>
            <p className="mp-subtitle">{project.description}</p>
          </div>
          <div className="mp-title-actions">
            <MinistryAIQuickAction action="task-plan" label="Plan next steps with AI" prompt={`Review the visible ${project.name} board tasks and suggest the next practical steps. Do not assign work or invent dates.`} getContext={() => ({ project: { key: project.key, name: project.name, team: project.team, status: project.status }, tasks: visibleTasks.map(({ key, title, description, status, priority, assignee, team, due }) => ({ key, title, description, status, priority, assignee, team, due })), filters: { search: query, priority: filter } })} />
            <button className="mp-primary-button mp-create-top" onClick={() => openCreate()} type="button"><Plus size={17} /> Create task</button>
          </div>
        </div>

        <nav aria-label={`${project.name} project`} className="mp-project-tabs">
          <a className="mp-view-tab" href={`${projectBase}/overview`}>Overview</a>
          <a aria-current="page" className="mp-view-tab is-active" href={`${projectBase}/board`}><span className="mp-tab-board-icon"><i /><i /><i /></span>Board</a>
          <a className="mp-view-tab" href={`${projectBase}/list`}><span className="mp-tab-list-icon"><i /><i /><i /></span>List</a>
          <a className="mp-view-tab" href={`${projectBase}/calendar`}><Calendar size={14} />Calendar</a>
        </nav>

        <div className="mp-board-toolbar">
          <div className="mp-toolbar-left">
            <label className="mp-search"><SearchLg aria-hidden="true" size={17} /><input aria-label={`Search ${project.name} tasks`} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" value={query} />{query && <button aria-label="Clear search" onClick={() => setQuery("")} type="button">×</button>}</label>
            <button aria-pressed={filter !== "all"} className={`mp-filter-button${filter !== "all" ? " is-filtered" : ""}`} onClick={() => setFilter((mode) => mode === "all" ? "open" : mode === "open" ? "high" : "all")} type="button"><FilterLines size={16} />{filter === "all" ? "Filter" : filter === "open" ? "Open tasks" : "High priority"}<ChevronDown size={14} /></button>
            <div aria-label="Ministry team members" className="mp-filter-avatars"><span className="mp-avatar mp-avatar-ej" title="Esther Johnson">EJ</span><span className="mp-avatar mp-avatar-jm" title="Joel Matthews">JM</span><span className="mp-avatar mp-avatar-mt" title="Maya Thomas">MT</span><span className="mp-avatar mp-avatar-more">+5</span></div>
          </div>
          <div className="mp-toolbar-right"><span className="mp-board-updated"><span /> {project.key === "NMC" ? "Service · Sun, Nov 29 · 9:00 AM" : `${project.team} · Due ${project.due}`}</span><div aria-label="Current board view" className="mp-view-options"><span className="mp-sliders-icon">☷</span> Grouped by status <ChevronDown size={14} /></div></div>
        </div>

        <div className="mp-board-notice">
          <div className="mp-notice-mark"><Calendar size={15} /></div>
          <div><strong>{project.key === "NMC" ? "Sunday, November 29 · 9:00 AM" : `${project.name} · ${project.due}`}</strong><span>{project.key === "NMC" ? "Two volunteer spots still need coverage. Please confirm your availability with your ministry lead by Friday." : project.description}</span></div>
        </div>

        <div className="mp-kanban-scroll"><div className="mp-kanban-grid">
            {MINISTRY_STATUSES.map((status) => {
              const columnTasks = visibleTasks.filter((task) => task.status === status);
              return <section aria-label={`${status} tasks`} className={`mp-column mp-column-${status.toLowerCase().replaceAll(" ", "-")}`} key={status} onDragOver={(event) => event.preventDefault()} onDrop={(event) => onDrop(event, status)}>
                <header className="mp-column-header"><div className={`mp-status-marker mp-marker-${status.toLowerCase().replaceAll(" ", "-")}`} /><h2>{status}</h2><span className="mp-column-count">{columnTasks.length}</span><button aria-label={`Add task to ${status}`} className="mp-column-add" onClick={() => openCreate(status)} type="button"><Plus size={17} /></button><button aria-label={`${status} options`} className="mp-column-menu" type="button"><DotsHorizontal size={18} /></button></header>
                <div className="mp-card-stack">
                  {columnTasks.map((task) => <button className={`mp-issue-card${draggedKey === task.key ? " is-dragging" : ""}`} draggable id={task.key} key={task.key} onClick={() => setActiveTask(task)} onDragStart={() => setDraggedKey(task.key)} onDragEnd={() => setDraggedKey(null)} type="button">
                    <span className="mp-card-key">{task.key}</span><strong>{task.title}</strong><span className="mp-card-label">{task.team}</span>
                    <span className="mp-card-footer"><span className={`mp-priority mp-priority-${task.priority.toLowerCase()}`} title={`${task.priority} priority`}><i />{task.priority}</span><span className="mp-card-meta"><span><Calendar size={13} />{task.due}</span>{task.comments > 0 && <span><MessageChatCircle size={13} />{task.comments}</span>}<span className={`mp-avatar mp-avatar-${task.initials.toLowerCase()}`} title={task.assignee}>{task.initials}</span></span></span>
                  </button>)}
                  <button className="mp-add-inline" onClick={() => openCreate(status)} type="button"><Plus size={16} /> Add task</button>
                </div>
              </section>;
            })}
          </div></div>
        <div className="mp-board-footer"><span><Check size={14} /> Demo tasks are examples; no volunteer messages are sent.</span><span>{project.lead} · New Mercy Church</span></div>
      </section>

      {(activeTask || newTaskStatus !== undefined) && <TaskForm key={activeTask?.key ?? `new-${newTaskStatus}`} initialStatus={newTaskStatus} task={activeTask ?? undefined} onClose={() => { setActiveTask(null); setNewTaskStatus(undefined); }} onSave={saveTask} />}
    </div>
  );
}
