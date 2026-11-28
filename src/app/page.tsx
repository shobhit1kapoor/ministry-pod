import type { Metadata } from "next";
import MinistryPodLandingPage from "./ministry-pod-landing-page";

export const metadata: Metadata = {
  title: "Ministry Pod — Make room for the work of care",
  description: "A thoughtful workspace to plan Sundays, support volunteers, and keep church ministry moving together.",
};

export default function Home() {
  return <MinistryPodLandingPage />;
}
