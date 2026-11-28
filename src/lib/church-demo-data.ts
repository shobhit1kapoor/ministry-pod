export type MinistryStatus = "Backlog" | "To do" | "In progress" | "Done";
export type MinistryPriority = "Highest" | "High" | "Medium" | "Low";

export type MinistryTask = {
  key: string;
  title: string;
  description: string;
  status: MinistryStatus;
  priority: MinistryPriority;
  assignee: string;
  initials: string;
  team: string;
  due: string;
  comments: number;
  origin?: "ai-draft";
  projectKey?: string;
  suggestedOwner?: string;
};

export const MINISTRY_STATUSES: MinistryStatus[] = ["Backlog", "To do", "In progress", "Done"];

export const STARTER_MINISTRY_TASKS: MinistryTask[] = [
  {
    key: "NMC-31",
    title: "Prepare the Sunday welcome table",
    description: "Set out connection cards, service guides, and name tags before the doors open.",
    status: "Backlog",
    priority: "Medium",
    assignee: "Joel Matthews",
    initials: "JM",
    team: "Hospitality",
    due: "Nov 26",
    comments: 2,
  },
  {
    key: "NMC-33",
    title: "Plan the youth group meal",
    description: "Confirm the menu, allergy notes, and volunteer count for Wednesday youth group.",
    status: "Backlog",
    priority: "Low",
    assignee: "Nina Parker",
    initials: "NP",
    team: "Youth ministry",
    due: "Nov 27",
    comments: 1,
  },
  {
    key: "NMC-34",
    title: "Review this Sunday’s service order",
    description: "Check the timing and transitions with the worship and teaching teams.",
    status: "Backlog",
    priority: "High",
    assignee: "Maya Thomas",
    initials: "MT",
    team: "Worship",
    due: "Nov 25",
    comments: 0,
  },
  {
    key: "NMC-28",
    title: "Find two kids check-in volunteers",
    description: "Two check-in spots remain open for the 9:00 AM service. Confirm trained volunteers before Friday.",
    status: "To do",
    priority: "Highest",
    assignee: "Esther Johnson",
    initials: "EJ",
    team: "Kids ministry",
    due: "Nov 22",
    comments: 4,
  },
  {
    key: "NMC-29",
    title: "Send the Sunday team schedule",
    description: "Share arrival times and role details with volunteers after the team lead approves the schedule.",
    status: "To do",
    priority: "High",
    assignee: "Joel Matthews",
    initials: "JM",
    team: "Hospitality",
    due: "Nov 21",
    comments: 3,
  },
  {
    key: "NMC-30",
    title: "Set up coffee and refreshments",
    description: "Prepare coffee, water, cups, and allergy labels in the fellowship hall.",
    status: "To do",
    priority: "Medium",
    assignee: "Lena Carter",
    initials: "LC",
    team: "Hospitality",
    due: "Nov 22",
    comments: 0,
  },
  {
    key: "NMC-25",
    title: "Check volunteer availability against the roster",
    description: "Review submitted availability and flag any schedule conflicts for the ministry leads.",
    status: "In progress",
    priority: "High",
    assignee: "Maya Thomas",
    initials: "MT",
    team: "Service planning",
    due: "Nov 21",
    comments: 5,
  },
  {
    key: "NMC-26",
    title: "Prepare the first-time guest welcome cards",
    description: "Make sure the welcome cards and follow-up information are ready at both entrances.",
    status: "In progress",
    priority: "Medium",
    assignee: "Esther Johnson",
    initials: "EJ",
    team: "Guest care",
    due: "Nov 22",
    comments: 2,
  },
  {
    key: "NMC-22",
    title: "Confirm worship team arrival times",
    description: "Confirm call times with the worship team and update the service order.",
    status: "Done",
    priority: "Medium",
    assignee: "Maya Thomas",
    initials: "MT",
    team: "Worship",
    due: "Nov 20",
    comments: 2,
  },
  {
    key: "NMC-23",
    title: "Publish the Sunday volunteer schedule",
    description: "Share the approved schedule with ministry leads and volunteers.",
    status: "Done",
    priority: "High",
    assignee: "Joel Matthews",
    initials: "JM",
    team: "Service planning",
    due: "Nov 20",
    comments: 6,
  },
];

export const MINISTRY_PROJECTS = [
  { key: "NMC", name: "Sunday service", description: "Prepare the service and coordinate Sunday volunteers.", team: "Service planning", lead: "Esther Johnson", due: "Every Sunday", status: "In progress", href: "/projects/sunday-service/overview", initials: "SS", tone: "blue" },
  { key: "CARE", name: "Community meal", description: "Welcome neighbors and serve a shared meal each month.", team: "Community care", lead: "Joel Matthews", due: "Dec 5", status: "To do", href: "/projects/community-meal/overview", initials: "CM", tone: "green" },
  { key: "YOUTH", name: "Wednesday youth group", description: "Plan a welcoming weekly gathering for middle and high school students.", team: "Youth ministry", lead: "Nina Parker", due: "Nov 25", status: "In progress", href: "/projects/youth-group/overview", initials: "YG", tone: "purple" },
  { key: "CARE-2", name: "Thanksgiving pantry", description: "Pack grocery boxes and greet families before the holiday.", team: "Community care", lead: "Calvin Brooks", due: "Nov 25", status: "To do", href: "/projects/thanksgiving-pantry/overview", initials: "TP", tone: "orange" },
  { key: "WORSHIP", name: "Christmas worship night", description: "Coordinate music, hospitality, and setup for the December gathering.", team: "Worship", lead: "Maya Thomas", due: "Dec 12", status: "Backlog", href: "/projects/christmas-worship/overview", initials: "CW", tone: "rose" },
  { key: "SUMMER", name: "Summer family picnic", description: "Bring church families together for an afternoon in the park.", team: "Community care", lead: "Esther Johnson", due: "Aug 10", status: "Done", href: "/projects/summer-picnic/overview", initials: "FP", tone: "green" },
];

export const MINISTRY_PROJECT_TASKS: Record<string, MinistryTask[]> = {
  "community-meal": [
    { key: "CARE-1", title: "Confirm the menu and allergy options", description: "Choose a simple meal and check dietary needs with the hospitality team.", status: "To do", priority: "High", assignee: "Joel Matthews", initials: "JM", team: "Community care", due: "Dec 1", comments: 2 },
    { key: "CARE-2", title: "Invite neighbors and share the RSVP link", description: "Prepare a welcoming invitation for nearby families and community partners.", status: "In progress", priority: "Medium", assignee: "Nina Parker", initials: "NP", team: "Community care", due: "Dec 2", comments: 1 },
    { key: "CARE-3", title: "Set up tables and serving stations", description: "Confirm room layout, serving supplies, and cleanup volunteers.", status: "Backlog", priority: "Low", assignee: "Lena Carter", initials: "LC", team: "Hospitality", due: "Dec 4", comments: 0 },
  ],
  "youth-group": [
    { key: "YOUTH-1", title: "Choose this week’s discussion guide", description: "Review the lesson and prepare a few questions for middle and high school students.", status: "In progress", priority: "High", assignee: "Nina Parker", initials: "NP", team: "Youth ministry", due: "Nov 23", comments: 2 },
    { key: "YOUTH-2", title: "Confirm dinner and allergy notes", description: "Check the meal count and dietary needs with parents before Wednesday.", status: "To do", priority: "Medium", assignee: "Joel Matthews", initials: "JM", team: "Hospitality", due: "Nov 24", comments: 1 },
    { key: "YOUTH-3", title: "Prepare the welcome activity", description: "Set out name tags and a low-pressure activity for students arriving for the first time.", status: "Backlog", priority: "Low", assignee: "Esther Johnson", initials: "EJ", team: "Youth ministry", due: "Nov 25", comments: 0 },
  ],
  "thanksgiving-pantry": [
    { key: "PAN-1", title: "Confirm grocery box count with pantry partner", description: "Verify expected family count and any priority food items before packing.", status: "In progress", priority: "Highest", assignee: "Calvin Brooks", initials: "CB", team: "Community care", due: "Nov 23", comments: 3 },
    { key: "PAN-2", title: "Pack pantry boxes and label pickup times", description: "Organize a volunteer shift for packing and mark each family pickup slot.", status: "To do", priority: "High", assignee: "Joel Matthews", initials: "JM", team: "Community care", due: "Nov 24", comments: 2 },
    { key: "PAN-3", title: "Prepare the welcome table", description: "Set out signs, a check-in list, and directions for guests at the fellowship hall entrance.", status: "Backlog", priority: "Medium", assignee: "Lena Carter", initials: "LC", team: "Hospitality", due: "Nov 25", comments: 0 },
  ],
  "christmas-worship": [
    { key: "WOR-1", title: "Confirm the song list with the worship team", description: "Agree on the set list and share keys and arrangements with musicians.", status: "To do", priority: "High", assignee: "Maya Thomas", initials: "MT", team: "Worship", due: "Dec 1", comments: 2 },
    { key: "WOR-2", title: "Plan rehearsal and sound-check times", description: "Coordinate musician arrival, sound check, and a full run-through.", status: "Backlog", priority: "Medium", assignee: "Aaron Davis", initials: "AD", team: "Production", due: "Dec 5", comments: 1 },
    { key: "WOR-3", title: "Prepare a welcome and seating plan", description: "Plan greeter coverage, accessible seating, and clear directions for guests.", status: "Backlog", priority: "Low", assignee: "Joel Matthews", initials: "JM", team: "Hospitality", due: "Dec 10", comments: 0 },
  ],
  "summer-picnic": [
    { key: "SUM-1", title: "Confirm park reservation and shelter access", description: "Check the reservation details and weather backup with the park office.", status: "Done", priority: "High", assignee: "Esther Johnson", initials: "EJ", team: "Community care", due: "Aug 1", comments: 1 },
    { key: "SUM-2", title: "Share the family picnic invitation", description: "Send the date, directions, and what to bring to church families.", status: "Done", priority: "Medium", assignee: "Nina Parker", initials: "NP", team: "Community care", due: "Aug 5", comments: 3 },
    { key: "SUM-3", title: "Thank volunteers and record supplies to return", description: "Close out the serving list and return borrowed equipment to storage.", status: "Done", priority: "Low", assignee: "Joel Matthews", initials: "JM", team: "Hospitality", due: "Aug 10", comments: 0 },
  ],
};

export const CHURCH_PEOPLE = [
  { name: "Esther Johnson", initials: "EJ", team: "Kids ministry", role: "Kids check-in lead", status: "Serving this Sunday", email: "esther@newmercy.church", tone: "orange" },
  { name: "Joel Matthews", initials: "JM", team: "Hospitality", role: "Welcome team", status: "Serving this Sunday", email: "joel@newmercy.church", tone: "purple" },
  { name: "Maya Thomas", initials: "MT", team: "Worship", role: "Worship team", status: "Available", email: "maya@newmercy.church", tone: "teal" },
  { name: "Aaron Davis", initials: "AD", team: "Production", role: "Sound booth", status: "Available", email: "aaron@newmercy.church", tone: "blue" },
  { name: "Calvin Brooks", initials: "CB", team: "Kids ministry", role: "Kids check-in", status: "Available", email: "calvin@newmercy.church", tone: "green" },
  { name: "Nina Parker", initials: "NP", team: "Youth ministry", role: "Youth group host", status: "Available", email: "nina@newmercy.church", tone: "rose" },
  { name: "Marcus Reed", initials: "MR", team: "Production", role: "Sound booth", status: "Available", email: "marcus@newmercy.church", tone: "orange" },
  { name: "Lena Carter", initials: "LC", team: "Hospitality", role: "Coffee team", status: "Available", email: "lena@newmercy.church", tone: "teal" },
];

export const UPCOMING_SERVICES = [
  { date: "Sunday, November 29", time: "9:00 AM", name: "Sunday worship", filled: 20, total: 22, status: "2 volunteer spots open" },
  { date: "Sunday, December 6", time: "9:00 AM", name: "Sunday worship", filled: 22, total: 22, status: "Team confirmed" },
  { date: "Sunday, December 13", time: "9:00 AM", name: "Sunday worship", filled: 19, total: 22, status: "3 volunteer spots open" },
];

export const CHURCH_EVENTS = [
  { id: "food-pantry", date: "Wed, Dec 2", time: "5:30 PM", title: "Community pantry pickup", description: "Pack grocery boxes and welcome neighbors.", place: "Fellowship Hall", team: "Community care", attendees: 12 },
  { id: "choir", date: "Thu, Dec 3", time: "7:00 PM", title: "Christmas choir rehearsal", description: "All voices welcome; music and childcare provided.", place: "Sanctuary", team: "Worship", attendees: 18 },
  { id: "advent-drive", date: "Sat, Dec 12", time: "9:00 AM", title: "Advent coat and pantry drive", description: "Sort donations and help guests find what they need.", place: "East entrance", team: "Community care", attendees: 9 },
];
