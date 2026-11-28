# Ministry Pod

Made by Madison Nguyen.

An agentic church operations prototype for U.S. congregations. Leaders can plan multiple Sundays, volunteers can manage availability and serving responses, and the congregation can find events and RSVP. Three AI workers help leaders review role matches and prepare invitation drafts.

## Run locally

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env.local` and add your DeepSeek API key.
3. Start the app with `npm run dev`, then open `http://localhost:3000`.

## Agent workflow

1. **Roster Planner** proposes role matches using the sample roster.
2. **Care Check** reviews the plan for skills, availability, and recent serving load. The server validates assignments too.
3. **Invite Writer** creates short invitation drafts for the care-approved matches.

The app shows each agent's output and token usage. A ministry lead selects and approves matches; drafts can be copied, but no messages are sent. Volunteer responses, availability, attendance closeout, and event RSVPs are saved to this browser's local storage as demo data.

## Prototype surfaces

- **Leader:** multi-week coverage view, agent review, pending responses, backup coordination, and last-Sunday attendance/thank-you follow-up.
- **My serving:** sample volunteer switcher, date-specific availability, accept/decline, sub requests, and role-specific service briefs.
- **Church life:** fictional U.S. church events, RSVP counts, announcements, and ministry discovery.
- **Community Pulse:** anonymous notes, an illustrative priority poll, and an AI action that can turn a leading idea into reviewable task drafts.
- **Demo data:** the church, volunteers, events, locations, and attendance records are fictional. Browser data can be reset by clearing local storage for the site.
- **Demo persistence:** service responses, RSVPs, poll choice, AI task drafts, project boards, created projects and people, announcement read state, and workspace preferences persist in the current browser only. They are not shared with another visitor or device.
- **Community vote:** the poll starts with fictional sample counts. A visitor can save or change one choice on their device; the screen adds that local choice to the illustrative tally. It does not aggregate across visitors or verify one vote per person. For a real church poll, connect a shared database and a suitable voter identity or poll-token flow.

## Configuration

- `DEEPSEEK_API_KEY` is required and is read only by the server route.
- `DEEPSEEK_MODEL` is optional; it defaults to `deepseek-flash`.
- Supabase, email, SMS, and other integration keys are not used.

The roster and church in this prototype are fictional. The API route has basic same-origin and in-memory request limits but no user authentication, so add authentication and durable rate limiting before a public deployment. No Supabase, email, SMS, or external church-management integration is connected. The current Vercel deployment is a public prototype demo, not a shared church system.
