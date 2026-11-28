export type VolunteerId = "esther" | "joel" | "maya" | "aaron" | "calvin" | "nina" | "marcus" | "lena";
export type RoleId = "kids-check-in" | "welcome-desk";

export type Volunteer = {
  id: VolunteerId;
  name: string;
  initials: string;
  skills: string[];
  availability: "available" | "rest" | "unavailable";
  recentSundays: number;
  note: string;
};

export type ServingRole = {
  id: RoleId;
  title: string;
  team: string;
  time: string;
  requiredSkill: string;
};

export const SAMPLE_VOLUNTEERS: Volunteer[] = [
  {
    id: "esther",
    name: "Esther Johnson",
    initials: "EJ",
    skills: ["kids check-in", "family welcome"],
    availability: "available",
    recentSundays: 2,
    note: "Available this Sunday; trained for Kids check-in.",
  },
  {
    id: "joel",
    name: "Joel Matthews",
    initials: "JM",
    skills: ["welcome desk", "hospitality"],
    availability: "available",
    recentSundays: 1,
    note: "Available this Sunday; experienced in welcoming guests.",
  },
  {
    id: "maya",
    name: "Maya Thomas",
    initials: "MT",
    skills: ["welcome desk", "coffee"],
    availability: "rest",
    recentSundays: 3,
    note: "Already serving coffee; three Sundays in a row, so avoid extra roles.",
  },
  {
    id: "aaron",
    name: "Aaron Davis",
    initials: "AD",
    skills: ["sound", "kids check-in"],
    availability: "unavailable",
    recentSundays: 1,
    note: "Marked unavailable this Sunday.",
  },
  {
    id: "calvin",
    name: "Calvin Brooks",
    initials: "CB",
    skills: ["kids check-in", "family welcome"],
    availability: "available",
    recentSundays: 0,
    note: "Available as a backup; trained for Kids check-in.",
  },
  {
    id: "nina",
    name: "Nina Parker",
    initials: "NP",
    skills: ["welcome desk", "hospitality"],
    availability: "available",
    recentSundays: 1,
    note: "Available as a backup; experienced in welcoming guests.",
  },
  {
    id: "marcus",
    name: "Marcus Reed",
    initials: "MR",
    skills: ["sound", "production"],
    availability: "available",
    recentSundays: 1,
    note: "Available to cover sound booth; trained on the Sunday setup.",
  },
  {
    id: "lena",
    name: "Lena Carter",
    initials: "LC",
    skills: ["coffee", "hospitality"],
    availability: "available",
    recentSundays: 0,
    note: "Available to help with Sunday coffee and hospitality.",
  },
];

export const OPEN_ROLES: ServingRole[] = [
  {
    id: "kids-check-in",
    title: "Kids check-in",
    team: "Kids team",
    time: "8:40–10:15 AM",
    requiredSkill: "kids check-in",
  },
  {
    id: "welcome-desk",
    title: "Welcome desk",
    team: "Hospitality",
    time: "8:30–9:30 AM",
    requiredSkill: "welcome desk",
  },
];

export const SUNDAY_SERVICE = {
  date: "Sunday, November 15, 2026",
  shortDate: "Nov 15",
  start: "9:00 AM",
  church: "New Mercy Church",
};
