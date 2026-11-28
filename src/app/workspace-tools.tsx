"use client";

import { useEffect, useState } from "react";
import { Dialog as UntitledDialog, Modal as UntitledModal, ModalOverlay as UntitledModalOverlay } from "@/components/application/modals/modal";
import { BadgeWithDot } from "@/components/base/badges/badges";
import { NativeSelect } from "@/components/base/select/select-native";
import { Toggle } from "@/components/base/toggle/toggle";
import { MinistryIcon } from "@/components/foundations/ministry-icon";
import type { MinistryIconName } from "@/components/foundations/ministry-icon";
import { DEMO_SETTINGS_STORAGE_KEY, DEMO_STATE_UPDATED_EVENT, readDemoState } from "@/lib/demo-state";
import AIServingPod from "@/app/ai-serving-pod";
import { SAMPLE_VOLUNTEERS, type VolunteerId } from "@/lib/pod-data";
import {
  ROLE_INFO,
  SERVICE_WEEKS,
  defaultWorkspaceState,
  readWorkspaceState,
  writeWorkspaceState,
  type AssignmentStatus,
  type WorkspaceAssignment,
  type WorkspaceRoleId,
  type WorkspaceState,
} from "@/lib/ministry-workspace";

type WorkspaceMode = "leader" | "volunteer" | "community";
type Props = {
  mode: WorkspaceMode;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onToast: (message: string) => void;
};

const events = [
  { id: "food-pantry", date: "Wed, Dec 2", day: "2", month: "Wed", time: "5:30 PM", title: "Community pantry pickup", detail: "Pack grocery boxes and welcome neighbors", place: "Fellowship Hall", count: 12, tag: "COMMUNITY CARE" },
  { id: "choir", date: "Thu, Dec 3", day: "3", month: "Thu", time: "7:00 PM", title: "Christmas choir rehearsal", detail: "All voices welcome; music and childcare provided", place: "Sanctuary", count: 18, tag: "WORSHIP" },
  { id: "advent-drive", date: "Sat, Dec 12", day: "12", month: "Sat", time: "9:00 AM", title: "Advent coat & pantry drive", detail: "Sort donations and help guests find what they need", place: "East entrance", count: 9, tag: "SERVE TOGETHER" },
];

const roleBriefs: Record<WorkspaceRoleId, string[]> = {
  "kids-check-in": ["Arrive 20 minutes before check-in opens.", "Welcome each family and verify the child pickup tag.", "Ask the Kids lead before handling a safety or allergy question."],
  "welcome-desk": ["Arrive 15 minutes before the service.", "Greet guests, point out coffee and restrooms, and offer help without pressure.", "Bring prayer or pastoral-care requests to the service lead."],
  "sound-booth": ["Arrive 45 minutes early for the sound check.", "Use the printed run-of-show and check each microphone before doors open.", "Contact the Production lead if equipment behaves unexpectedly."],
  "sunday-coffee": ["Arrive 60 minutes before the service.", "Set out coffee, cups, water, and the allergy labels.", "Keep the serving area clear and check in with Hospitality before leaving."],
};

function volunteerName(id: VolunteerId | null) {
  return SAMPLE_VOLUNTEERS.find((person) => person.id === id)?.name ?? "Unassigned";
}

function statusLabel(status: AssignmentStatus) {
  return {
    open: "OPEN",
    suggested: "AI DRAFT",
    pending: "AWAITING RESPONSE",
    confirmed: "CONFIRMED",
    "swap-requested": "SUB REQUESTED",
    served: "SERVED",
    missed: "MISSED",
  }[status];
}

function statusClass(status: AssignmentStatus) {
  return `workspace-status workspace-status-${status}`;
}

function assignmentKey(date: string, roleId: WorkspaceRoleId) {
  return `${date}:${roleId}`;
}

function Icon({ name }: { name: MinistryIconName }) {
  return <MinistryIcon name={name} size={16} />;
}

export default function WorkspaceTools({ mode, selectedDate, onSelectDate, onToast }: Props) {
  const [state, setState] = useState<WorkspaceState>(() => defaultWorkspaceState());
  const [hydrated, setHydrated] = useState(false);
  const [brief, setBrief] = useState<{ date: string; roleId: WorkspaceRoleId } | null>(null);
  const [closeoutPreviewOpen, setCloseoutPreviewOpen] = useState(false);
  const [showSampleEvents, setShowSampleEvents] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setState(readWorkspaceState());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const refreshEventPreference = () => {
      const preferences = readDemoState<{ publicEvents?: boolean } | null>(DEMO_SETTINGS_STORAGE_KEY, null);
      setShowSampleEvents(preferences?.publicEvents ?? true);
    };
    refreshEventPreference();
    window.addEventListener(DEMO_STATE_UPDATED_EVENT, refreshEventPreference);
    return () => window.removeEventListener(DEMO_STATE_UPDATED_EVENT, refreshEventPreference);
  }, []);

  useEffect(() => {
    if (hydrated) writeWorkspaceState(state);
  }, [state, hydrated]);

  function updateState(update: (current: WorkspaceState) => WorkspaceState) {
    setState((current) => update(current));
  }

  function updateAssignment(date: string, roleId: WorkspaceRoleId, update: (assignment: WorkspaceAssignment) => WorkspaceAssignment) {
    updateState((current) => ({
      ...current,
      assignments: {
        ...current.assignments,
        [date]: (current.assignments[date] ?? []).map((assignment) =>
          assignment.roleId === roleId ? update(assignment) : assignment,
        ),
      },
    }));
  }

  function isAvailable(date: string, volunteerId: VolunteerId) {
    const base = SAMPLE_VOLUNTEERS.find((person) => person.id === volunteerId)?.availability === "available";
    return state.availability[date]?.[volunteerId] ?? base;
  }

  const selectedVolunteer = SAMPLE_VOLUNTEERS.find((person) => person.id === state.selectedVolunteerId) ?? SAMPLE_VOLUNTEERS[0];
  const selectedWeek = SERVICE_WEEKS.find((week) => week.date === selectedDate) ?? SERVICE_WEEKS.find((week) => !week.past)!;
  const briefRole = brief ? ROLE_INFO[brief.roleId] : null;
  const briefWeek = brief ? SERVICE_WEEKS.find((week) => week.date === brief.date) : null;

  function toggleAvailability(date: string) {
    const next = !isAvailable(date, selectedVolunteer.id);
    updateState((current) => ({
      ...current,
      availability: {
        ...current.availability,
        [date]: { ...current.availability[date], [selectedVolunteer.id]: next },
      },
    }));
    onToast(next ? `Marked available for ${SERVICE_WEEKS.find((week) => week.date === date)?.label}.` : "Marked unavailable for that Sunday.");
  }

  function raiseHand(date: string, roleId: WorkspaceRoleId) {
    updateAssignment(date, roleId, (assignment) => ({ ...assignment, volunteerId: selectedVolunteer.id, status: "pending", response: "interest" }));
    onToast("Your interest is saved for the ministry lead to review.");
  }

  function answerInvitation(date: string, roleId: WorkspaceRoleId, accepted: boolean) {
    updateAssignment(date, roleId, (assignment) => accepted
      ? { ...assignment, status: "confirmed", response: undefined }
      : { ...assignment, volunteerId: null, status: "open", response: undefined });
    onToast(accepted ? "Serving commitment confirmed." : "The role is open again for the ministry lead.");
  }

  function requestSub(date: string, roleId: WorkspaceRoleId) {
    updateAssignment(date, roleId, (assignment) => ({ ...assignment, status: "swap-requested", requestedBy: selectedVolunteer.id }));
    onToast("Sub request saved. A leader can coordinate a replacement.");
  }

  if (mode === "leader") {
    const currentAssignments = state.assignments[selectedDate] ?? [];
    const openCount = currentAssignments.filter((item) => item.status === "open" || item.status === "swap-requested" || item.status === "suggested").length;
    const pendingCount = currentAssignments.filter((item) => item.status === "pending").length;
    const lastWeek = [...SERVICE_WEEKS].reverse().find((week) => week.past)!;
    const closeoutAssignments = state.assignments[lastWeek.date] ?? [];
    const checkedCount = closeoutAssignments.filter((item) => state.closeout[assignmentKey(lastWeek.date, item.roleId)]).length;
    const reservedVolunteerIds = currentAssignments
      .filter((item) => item.volunteerId && item.status !== "open" && item.status !== "suggested")
      .map((item) => item.volunteerId as VolunteerId);
    const coveredRoleIds = currentAssignments
      .filter((item) => item.status !== "open" && item.status !== "suggested" && item.status !== "swap-requested")
      .map((item) => item.roleId);

    function saveAgentDrafts(matches: { roleId: WorkspaceRoleId; volunteerId: VolunteerId; invitationDraft: string }[]) {
      const eligibleRoleIds = new Set(currentAssignments
        .filter((item) => item.status === "open" || item.status === "swap-requested" || item.status === "suggested")
        .map((item) => item.roleId));
      const applicable = matches.filter((match) => eligibleRoleIds.has(match.roleId));
      if (!applicable.length) return 0;

      updateState((current) => ({
        ...current,
        assignments: {
          ...current.assignments,
          [selectedDate]: (current.assignments[selectedDate] ?? []).map((assignment) => {
            const match = applicable.find((item) => item.roleId === assignment.roleId);
            return match
              ? { ...assignment, volunteerId: match.volunteerId, status: "suggested", response: undefined, requestedBy: undefined, invitationDraft: match.invitationDraft }
              : assignment;
          }),
        },
      }));
      onToast("AI matches saved as drafts. No invitation was sent.");
      return applicable.length;
    }

    async function copyInvitationDraft(body: string) {
      try {
        await navigator.clipboard.writeText(body);
        onToast("Invitation draft copied. Nothing was sent.");
      } catch {
        onToast("Could not copy this invitation draft from the browser.");
      }
    }

    return (
      <section className="workspace-tools" aria-label="Weekly ministry workflow">
        <div className="workspace-section-head">
          <div><div className="heading-overline">THE WHOLE SERVING RHYTHM</div><h2>Make every Sunday easier to lead.</h2><p>Plan the next weeks, help volunteers respond, then close the loop with care.</p></div>
          <BadgeWithDot type="modern" color="gray" size="sm" className="workspace-sample-tag">DEMO WORKSPACE</BadgeWithDot>
        </div>

        <AIServingPod
          serviceDate={selectedDate}
          availability={state.availability[selectedDate] ?? {}}
          reservedVolunteerIds={reservedVolunteerIds}
          coveredRoleIds={coveredRoleIds}
          onSave={saveAgentDrafts}
        />

        <div className="cycle-card card-surface" id="service-calendar">
          <div className="workspace-card-heading">
            <div><span className="workspace-icon-badge"><Icon name="calendar" /></span><div><div className="heading-overline">UPCOMING GATHERINGS</div><h3>Serving calendar</h3></div></div>
            <span className="workspace-muted">New Mercy Church · 9:00 AM</span>
          </div>
          <div className="service-week-grid">
            {SERVICE_WEEKS.filter((week) => !week.past).map((week) => {
              const assignments = state.assignments[week.date] ?? [];
              const open = assignments.filter((item) => item.status === "open" || item.status === "swap-requested" || item.status === "suggested").length;
              const pending = assignments.filter((item) => item.status === "pending").length;
              const confirmed = assignments.filter((item) => item.status === "confirmed").length;
              return (
                <button className={`service-week ${selectedDate === week.date ? "service-week-selected" : ""}`} type="button" key={week.date} onClick={() => onSelectDate(week.date)}>
                  <span className="service-week-top"><span>{week.label}</span><Icon name="arrow" /></span>
                  <strong>{week.fullDate.replace("Sunday, ", "")}</strong>
                  <span className="service-week-status"><i className={open ? "week-dot week-dot-open" : "week-dot week-dot-covered"} />{open ? `${open} role${open === 1 ? "" : "s"} need coverage` : "All roles covered"}</span>
                  <span className="service-week-meta">{confirmed} confirmed{pending ? ` · ${pending} awaiting` : ""}</span>
                </button>
              );
            })}
          </div>
          <div className="selected-service-line"><div><strong>{selectedWeek.fullDate}</strong><span>{selectedWeek.time} · New Mercy Church, fellowship campus</span></div><span className="service-summary-count">{openCount} need coverage{pendingCount ? ` · ${pendingCount} awaiting a reply` : ""}</span></div>
          <div className="service-assignment-list">
            {currentAssignments.map((assignment) => {
              const role = ROLE_INFO[assignment.roleId];
              const person = SAMPLE_VOLUNTEERS.find((item) => item.id === assignment.volunteerId);
              const coveredIds = new Set(currentAssignments.filter((item) => item.roleId !== assignment.roleId && item.volunteerId).map((item) => item.volunteerId));
              const coverCandidates = SAMPLE_VOLUNTEERS.filter((candidate) => candidate.id !== assignment.volunteerId && !coveredIds.has(candidate.id) && isAvailable(selectedDate, candidate.id) && candidate.recentSundays < 3 && (!role.skill || candidate.skills.includes(role.skill)));
              return <div className="service-assignment-row" key={assignment.roleId}>
                <div className="assignment-role-mark">{role.title.slice(0, 1)}</div>
                <div className="assignment-main"><strong>{role.title}</strong><span>{role.team} · {role.time}</span></div>
                <span className={statusClass(assignment.status)}>{statusLabel(assignment.status)}</span>
                <div className="assignment-person"><span className="mini-person-avatar">{person?.initials ?? "—"}</span><strong>{person?.name ?? (assignment.requestedBy ? `${volunteerName(assignment.requestedBy)} asked for a sub` : "Open role")}</strong>
                  {assignment.status === "suggested" && <details className="assignment-invite-draft"><summary>Review AI invitation draft</summary>{assignment.invitationDraft ? <><p>{assignment.invitationDraft}</p><div><button type="button" onClick={() => void copyInvitationDraft(assignment.invitationDraft!)}>Copy draft</button><button type="button" onClick={() => { updateAssignment(selectedDate, assignment.roleId, (current) => ({ ...current, status: "pending", response: "invitation" })); onToast("Marked as invited. Ministry Pod did not send the message."); }}>Mark invite sent</button></div><small>Only mark this after sending the invitation yourself.</small></> : <p>No invitation draft was returned. Write one before contacting this volunteer.</p>}</details>}
                </div>
                {assignment.status === "pending" && assignment.response === "interest" && <div className="leader-response-actions"><button type="button" onClick={() => { updateAssignment(selectedDate, assignment.roleId, (current) => ({ ...current, status: "confirmed", response: undefined })); onToast(`${volunteerName(assignment.volunteerId)} is confirmed for ${role.title}.`); }}>Approve interest</button><button type="button" onClick={() => { updateAssignment(selectedDate, assignment.roleId, (current) => ({ ...current, volunteerId: null, status: "open", response: undefined })); onToast("Interest declined; the role is open again."); }}>Decline</button></div>}
                {assignment.status === "swap-requested" && <label className="cover-select-wrap"><span>Choose a trained cover</span><select className="cover-select" defaultValue="" onChange={(event) => { const replacement = event.target.value as VolunteerId; if (replacement) { updateAssignment(selectedDate, assignment.roleId, (current) => ({ ...current, volunteerId: replacement, status: "confirmed", requestedBy: undefined })); onToast(`${volunteerName(replacement)} is saved as the replacement. No message was sent.`); } }}><option value="">{coverCandidates.length ? "Select volunteer…" : "No eligible cover"}</option>{coverCandidates.map((candidate) => <option value={candidate.id} key={candidate.id}>{candidate.name}</option>)}</select></label>}
                <button className="brief-link" type="button" onClick={() => setBrief({ date: selectedDate, roleId: assignment.roleId })}>Brief <Icon name="arrow" /></button>
              </div>;
            })}
          </div>
        </div>

        <div className="closeout-card card-surface">
          <div className="workspace-card-heading">
            <div><span className="workspace-icon-badge icon-badge-rose"><Icon name="heart" /></span><div><div className="heading-overline">LAST SUNDAY · {lastWeek.label.toUpperCase()}</div><h3>Close the loop with your team</h3></div></div>
            <span className="closeout-progress">{checkedCount} / {closeoutAssignments.length} checked</span>
          </div>
          <p className="workspace-card-intro">Record who served, then use the ready-to-review thank-you notes to follow up personally.</p>
          <div className="closeout-list">
            {closeoutAssignments.map((assignment) => {
              const role = ROLE_INFO[assignment.roleId];
              const key = assignmentKey(lastWeek.date, assignment.roleId);
              const status = state.closeout[key];
              return <div className="closeout-row" key={assignment.roleId}>
                <div><strong>{volunteerName(assignment.volunteerId)}</strong><span>{role.title}</span></div>
                {status ? <span className={statusClass(status)}>{statusLabel(status)}</span> : <span className="workspace-status workspace-status-open">NEEDS CHECK-IN</span>}
                <div className="closeout-actions"><button className={status === "served" ? "closeout-choice choice-active" : "closeout-choice"} type="button" onClick={() => updateState((current) => ({ ...current, closeout: { ...current.closeout, [key]: "served" } }))}>Served</button><button className={status === "missed" ? "closeout-choice choice-missed" : "closeout-choice"} type="button" onClick={() => updateState((current) => ({ ...current, closeout: { ...current.closeout, [key]: "missed" } }))}>Missed</button></div>
              </div>;
            })}
          </div>
          <div className="thank-you-note"><span><Icon name="heart" /></span><div><strong>{checkedCount === closeoutAssignments.length ? "Follow-up notes are ready" : "A thoughtful follow-up goes a long way"}</strong><p>{checkedCount === closeoutAssignments.length ? "Drafts are prepared for review; nothing is sent automatically." : "Finish the attendance check-in to prepare personal thank-you drafts."}</p></div><button type="button" disabled={checkedCount !== closeoutAssignments.length} onClick={() => setCloseoutPreviewOpen(true)}>Review drafts <Icon name="arrow" /></button></div>
        </div>
        <div className="leader-community-nudge"><span className="nudge-icon"><Icon name="people" /></span><span><strong>Bring the whole congregation into the loop.</strong><small>Share church events, let people RSVP, and surface practical ways to serve.</small></span><button className="button button-secondary button-small" type="button" onClick={() => onToast("Choose Church life in the top navigation to open events and RSVPs.")}>Explore church life <Icon name="arrow" /></button></div>
        {brief && briefRole && briefWeek && <ServiceBriefModal week={briefWeek} roleId={brief.roleId} onClose={() => setBrief(null)} />}
        {closeoutPreviewOpen && <CloseoutModal week={lastWeek} assignments={closeoutAssignments} closeout={state.closeout} onClose={() => setCloseoutPreviewOpen(false)} onToast={onToast} />}
      </section>
    );
  }

  if (mode === "volunteer") {
    const futureWeeks = SERVICE_WEEKS.filter((week) => !week.past);
    return (
      <section className="workspace-tools volunteer-workspace" aria-label="Volunteer workspace">
        <div className="workspace-hero-panel">
          <div><div className="heading-overline">YOUR PLACE TO SERVE</div><h1>Good to see you, <em>{selectedVolunteer.name.split(" ")[0]}.</em></h1><p>Your serving schedule, availability, and Sunday details in one place.</p></div>
          <div className="volunteer-picker"><span>VIEWING AS</span><NativeSelect aria-label="Choose volunteer preview" size="sm" value={selectedVolunteer.id} onChange={(event) => updateState((current) => ({ ...current, selectedVolunteerId: event.target.value as VolunteerId }))} options={SAMPLE_VOLUNTEERS.map((person) => ({ value: person.id, label: person.name }))} selectClassName="volunteer-select-control" /></div>
        </div>
        <div className="volunteer-workspace-grid">
          <div className="volunteer-main-column">
            <section className="card-surface workspace-panel-card">
              <div className="workspace-card-heading"><div><span className="workspace-icon-badge"><Icon name="calendar" /></span><div><div className="heading-overline">YOUR UPCOMING SUNDAYS</div><h3>Serving schedule</h3></div></div><span className="workspace-muted">Choose any response; it updates the leader view.</span></div>
              {futureWeeks.map((week) => {
                const assignments = state.assignments[week.date] ?? [];
                const relevant = assignments.filter((item) => item.status !== "suggested" && (item.volunteerId === selectedVolunteer.id || (item.status === "open" && ROLE_INFO[item.roleId].skill && selectedVolunteer.skills.includes(ROLE_INFO[item.roleId].skill!))));
                if (!relevant.length) return null;
                return <div className="volunteer-week-block" key={week.date}>
                  <div className="volunteer-week-head"><strong>{week.fullDate}</strong><span>{week.time} · New Mercy Church</span><Toggle className="availability-toggle" size="sm" isSelected={isAvailable(week.date, selectedVolunteer.id)} onChange={() => toggleAvailability(week.date)} label={isAvailable(week.date, selectedVolunteer.id) ? "Available" : "Unavailable"} aria-label={`Mark ${week.fullDate} ${isAvailable(week.date, selectedVolunteer.id) ? "unavailable" : "available"}`} /></div>
                  {relevant.map((assignment) => {
                    const role = ROLE_INFO[assignment.roleId];
                    const mine = assignment.volunteerId === selectedVolunteer.id;
                    const eligible = role.skill ? selectedVolunteer.skills.includes(role.skill) : false;
                    return <article className="volunteer-shift" key={`${week.date}-${assignment.roleId}`}>
                      <div className="volunteer-shift-copy"><span className="shift-mark">{role.title.slice(0, 1)}</span><div><strong>{role.title}</strong><span>{role.team} · {role.time}</span></div></div>
                      <div className="volunteer-shift-actions">
                        {mine ? assignment.status === "pending" ? <><button className="button button-approve button-small" type="button" onClick={() => answerInvitation(week.date, assignment.roleId, true)}>I can serve <Icon name="check" /></button><button className="subtle-action" type="button" onClick={() => answerInvitation(week.date, assignment.roleId, false)}>Can’t serve</button></> : assignment.status === "swap-requested" ? <span className={statusClass(assignment.status)}>SUB REQUESTED</span> : <><span className={statusClass(assignment.status)}>{statusLabel(assignment.status)}</span><button className="subtle-action" type="button" onClick={() => requestSub(week.date, assignment.roleId)}>Request a sub</button></> : assignment.status === "open" ? <button className="button button-secondary button-small" type="button" disabled={!eligible || !isAvailable(week.date, selectedVolunteer.id)} onClick={() => raiseHand(week.date, assignment.roleId)}>{isAvailable(week.date, selectedVolunteer.id) ? "I can help" : "Mark available first"}<Icon name="arrow" /></button> : <span className={statusClass(assignment.status)}>{statusLabel(assignment.status)}</span>}
                        <button className="brief-link" type="button" onClick={() => setBrief({ date: week.date, roleId: assignment.roleId })}>Service brief <Icon name="arrow" /></button>
                      </div>
                    </article>;
                  })}
                </div>;
              })}
              {!futureWeeks.some((week) => (state.assignments[week.date] ?? []).some((item) => item.status !== "suggested" && (item.volunteerId === selectedVolunteer.id || (item.status === "open" && ROLE_INFO[item.roleId].skill && selectedVolunteer.skills.includes(ROLE_INFO[item.roleId].skill!))))) && <div className="empty-workspace-state"><span className="workspace-icon-badge"><Icon name="check" /></span><strong>No matching shifts are listed yet.</strong><p>Check back as your ministry lead opens more serving roles.</p></div>}
            </section>
          </div>
          <aside className="volunteer-side-column">
            <section className="card-surface availability-card"><div className="heading-overline">YOUR AVAILABILITY</div><h3>Keep your Sundays in sync.</h3><p>Availability helps the team plan fairly. Update it for each date below.</p>{futureWeeks.map((week) => <button className="availability-date-row" type="button" key={week.date} onClick={() => toggleAvailability(week.date)}><span><strong>{week.label}</strong><small>{week.date === selectedDate ? "Selected service" : "Sunday service"}</small></span><span className={isAvailable(week.date, selectedVolunteer.id) ? "availability-pill is-available" : "availability-pill"}>{isAvailable(week.date, selectedVolunteer.id) ? "Available" : "Unavailable"}<i /></span></button>)}</section>
            <section className="service-care-card"><span className="care-card-icon"><Icon name="heart" /></span><div className="heading-overline">SERVING WITH CARE</div><h3>Your yes matters. So does your rest.</h3><p>It’s always okay to update your availability or ask for help finding a replacement.</p><button type="button" onClick={() => onToast("A ministry lead can follow up with you in this demo workspace.")}>Contact your ministry lead <Icon name="arrow" /></button></section>
          </aside>
        </div>
        {brief && briefRole && briefWeek && <ServiceBriefModal week={briefWeek} roleId={brief.roleId} onClose={() => setBrief(null)} />}
      </section>
    );
  }

  return (
    <section className="workspace-tools community-workspace" aria-label="Church events and ways to serve">
      <div className="workspace-hero-panel community-hero">
        <div><div className="heading-overline">LIFE AT NEW MERCY</div><h1>There’s room for <em>you.</em></h1><p>Find a gathering, lend a hand, or bring someone along.</p></div>
        <div className="community-hero-note"><span><Icon name="people" /></span><strong>Church life, made easier to join.</strong><small>Event details and RSVPs stay together in one simple place.</small></div>
      </div>
      <div className="community-content-grid">
        {showSampleEvents ? <div className="card-surface event-list-card"><div className="workspace-card-heading"><div><span className="workspace-icon-badge"><Icon name="calendar" /></span><div><div className="heading-overline">UPCOMING AT NEW MERCY</div><h3>Gather, serve, belong.</h3></div></div><span className="workspace-muted">Sample events · U.S. church demo</span></div>
          {events.map((event) => <article className="community-event" key={event.id}><div className="event-date-tile"><strong>{event.day}</strong><span>{event.month}</span></div><div className="event-detail"><span className="event-tag">{event.tag}</span><h4>{event.title}</h4><p>{event.detail}</p><span className="event-meta"><span><Icon name="clock" />{event.time}</span><span><Icon name="pin" />{event.place}</span></span><small className="event-going">{event.count + (state.rsvps[event.id] ? 1 : 0)} people going</small></div><button className={state.rsvps[event.id] ? "button button-approve button-small" : "button button-secondary button-small"} type="button" onClick={() => { updateState((current) => ({ ...current, rsvps: { ...current.rsvps, [event.id]: !current.rsvps[event.id] } })); onToast(state.rsvps[event.id] ? "RSVP removed." : "You’re on the RSVP list. See you there!"); }}>{state.rsvps[event.id] ? <>Going <Icon name="check" /></> : <>I’m going <Icon name="arrow" /></>}</button></article>)}
        </div> : <div className="card-surface event-list-card"><div className="workspace-card-heading"><div><span className="workspace-icon-badge"><Icon name="calendar" /></span><div><div className="heading-overline">UPCOMING AT NEW MERCY</div><h3>Event listings are hidden</h3></div></div></div><p className="workspace-muted">A ministry lead turned off sample public events in Settings.</p></div>}
        <aside className="community-side-column"><section className="community-announcement"><span className="announcement-mark"><Icon name="spark" /></span><div className="heading-overline">A NOTE FROM THE TEAM</div><h3>Small acts of welcome make a big difference.</h3><p>Whether you have one hour or a whole morning, there’s a way to be part of what’s happening.</p><button type="button" onClick={() => onToast("Thanks for being part of the New Mercy community.")}>See ways to help <Icon name="arrow" /></button></section><section className="card-surface community-ministry-card"><div className="heading-overline">WAYS TO GET INVOLVED</div><h3>Find your people.</h3><div className="ministry-interest-row"><span className="ministry-interest-icon">K</span><span><strong>Kids & families</strong><small>Welcome and care for families</small></span><span>↗</span></div><div className="ministry-interest-row"><span className="ministry-interest-icon interest-gold">H</span><span><strong>Hospitality</strong><small>Make Sunday feel like home</small></span><span>↗</span></div><div className="ministry-interest-row"><span className="ministry-interest-icon interest-lilac">C</span><span><strong>Community care</strong><small>Serve neighbors through the week</small></span><span>↗</span></div></section></aside>
      </div>
    </section>
  );
}

function CloseoutModal({ week, assignments, closeout, onClose, onToast }: { week: (typeof SERVICE_WEEKS)[number]; assignments: WorkspaceAssignment[]; closeout: WorkspaceState["closeout"]; onClose: () => void; onToast: (message: string) => void }) {
  const drafts = assignments.map((assignment) => {
    const person = SAMPLE_VOLUNTEERS.find((item) => item.id === assignment.volunteerId);
    const role = ROLE_INFO[assignment.roleId];
    const firstName = person?.name.split(" ")[0] ?? "there";
    const status = closeout[assignmentKey(week.date, assignment.roleId)];
    const body = status === "served"
      ? `Hi ${firstName}, thank you for serving as ${role.title} last Sunday. Your care helped make the morning welcoming, and we’re grateful you gave your time. — New Mercy Church`
      : `Hi ${firstName}, we hope you’re doing okay after Sunday. We missed you on the ${role.title} team. If you need a break or support, please let us know—there’s no pressure to take another shift. — New Mercy Church`;
    return { key: assignment.roleId, person, role, status, body };
  });

  async function copyDraft(body: string) {
    try {
      await navigator.clipboard.writeText(body);
      onToast("Follow-up draft copied. Nothing was sent.");
    } catch {
      onToast("Could not copy this draft from the browser.");
    }
  }

  return (
    <UntitledModalOverlay isOpen isDismissable className="workspace-modal-backdrop" onOpenChange={(open) => { if (!open) onClose(); }}>
      <UntitledModal className="untitled-modal-shell">
        <UntitledDialog aria-labelledby="closeout-modal-title" className="untitled-modal-dialog">
          <section className="service-brief-modal closeout-modal">
            <div className="brief-modal-top"><span className="workspace-icon-badge icon-badge-rose"><Icon name="heart" /></span><button className="brief-modal-close" type="button" aria-label="Close follow-up drafts" onClick={onClose}><Icon name="close" /></button></div>
            <div className="heading-overline">{week.label.toUpperCase()} · FOLLOW-UP DRAFTS</div>
            <h2 id="closeout-modal-title">A personal thank-you.</h2>
            <p className="brief-modal-date">Review or copy each draft. No messages are sent from this prototype.</p>
            <div className="closeout-draft-list">{drafts.map((draft) => <article className="closeout-draft" key={draft.key}><div><strong>{draft.person?.name ?? "Volunteer"}</strong><span>{draft.role.title} · {draft.status === "served" ? "Thank-you" : "Care check-in"}</span></div><p>{draft.body}</p><button type="button" onClick={() => void copyDraft(draft.body)}>Copy draft</button></article>)}</div>
            <div className="modal-actions"><button className="button button-secondary" type="button" onClick={onClose}>Close</button></div>
          </section>
        </UntitledDialog>
      </UntitledModal>
    </UntitledModalOverlay>
  );
}

function ServiceBriefModal({ week, roleId, onClose }: { week: (typeof SERVICE_WEEKS)[number]; roleId: WorkspaceRoleId; onClose: () => void }) {
  const role = ROLE_INFO[roleId];
  return (
    <UntitledModalOverlay isOpen isDismissable className="workspace-modal-backdrop" onOpenChange={(open) => { if (!open) onClose(); }}>
      <UntitledModal className="untitled-modal-shell">
        <UntitledDialog aria-labelledby="service-brief-title" className="untitled-modal-dialog">
          <section className="service-brief-modal">
            <div className="brief-modal-top"><span className="workspace-icon-badge"><Icon name="spark" /></span><button className="brief-modal-close" type="button" aria-label="Close service brief" onClick={onClose}><Icon name="close" /></button></div>
            <div className="heading-overline">YOUR SUNDAY SERVICE BRIEF</div>
            <h2 id="service-brief-title">{role.title}</h2>
            <p className="brief-modal-date">{week.fullDate} · {role.time}</p>
            <div className="brief-location"><Icon name="pin" /><span><strong>New Mercy Church</strong><small>Fellowship campus · Main entrance</small></span></div>
            <div className="brief-instructions"><strong>What to expect</strong><ol>{roleBriefs[roleId].map((instruction) => <li key={instruction}>{instruction}</li>)}</ol></div>
            <div className="brief-safety-note"><Icon name="heart" /><span>Questions or a schedule change? Let your ministry lead know; your wellbeing comes first.</span></div>
            <button className="button button-approve brief-done-button" type="button" onClick={onClose}>Got it <Icon name="check" /></button>
          </section>
        </UntitledDialog>
      </UntitledModal>
    </UntitledModalOverlay>
  );
}

