# Ministry Pod prototype design

## Goal

Build a U.S.-church prototype for the weekly work around serving: leaders plan multiple Sundays, volunteers respond to assignments and availability requests, and the congregation can find events and RSVP. Three AI specialists support the leader's planning and invitation workflow.

## User flow

1. The leader chooses an upcoming Sunday, reviews role coverage, and runs the agent pod.
2. The roster planner proposes role matches, the care check reviews skills and serving load, and the invite writer creates drafts. The leader reviews the agent handoffs and selects which matches to approve.
3. A volunteer can switch to their sample profile, set date-specific availability, accept or decline a pending assignment, raise a hand for a suitable open role, or ask for a substitute.
4. The leader sees those local responses, approves volunteer interest, coordinates an eligible backup, and closes out the previous service as served or missed.
5. The Church Life view lists fictional church events and allows local RSVPs. Events and messages are not published or sent.
6. Role-specific service briefs provide arrival, task, and escalation guidance.

## Architecture and boundaries

- Next.js App Router with TypeScript and Tailwind installed.
- Next.js App Router with a client-side dashboard and fictional sample data.
- The agent API route calls DeepSeek server-side and validates the structured assignment output. The key stays in the server environment.
- Volunteer availability, RSVPs, closeout, and assignments are persisted in browser local storage. There is no login, Supabase/database, email/SMS delivery, or external church management integration.
- Responsive leader, volunteer, and congregation views share a warm custom CSS design system.

## Safety and error handling

- Sample church, volunteer, event, location, and attendance data are fictional and set in the U.S.
- Every agent output is presented as a suggestion; the human remains the decision maker.
- Invitation drafts are never sent automatically. Volunteer responses and RSVPs are local demo interactions, not external communication.
- The UI shows assignment statuses, blocks unsuitable volunteer matches, and keeps availability and rest visible.

## Review criteria

- The leader calendar, shared agent room, volunteer self-service, service briefs, closeout, and event RSVP flow are visible.
- Main actions give a clear state change or toast.
- The layout remains usable on narrow screens.
- No real personal information is used.

No automated tests were added or run for this prototype.
