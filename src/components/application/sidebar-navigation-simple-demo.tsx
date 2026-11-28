"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  Archive,
  Bell01,
  Calendar,
  CheckDone01,
  Grid03,
  HomeLine,
  MessageChatCircle,
  PieChart03,
  Rows01,
  Settings01,
  Stars01,
  User01,
  Users01,
  UsersPlus,
  HeartHand,
} from "@untitledui/icons";
import type { NavItemType } from "@/components/application/app-navigation/config";
import { SidebarNavigationSimple } from "@/components/application/app-navigation/sidebar-navigation/sidebar-simple";
import { MinistryPodLogoMark } from "@/components/foundations/ministry-pod-logo-mark";
import { MinistryIcon } from "@/components/foundations/ministry-icon";
import { MINISTRY_PROJECTS } from "@/lib/church-demo-data";
import { requestMinistryAI } from "@/lib/ministry-ai-events";

const navItems: NavItemType[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: HomeLine,
    items: [
      { label: "Overview", href: "/dashboard", icon: Grid03 },
      { label: "Service plan", href: "/service", icon: Calendar },
      { label: "My serving", href: "/my-serving", icon: Users01 },
      { label: "Church calendar", href: "/calendar", icon: Calendar },
      { label: "Church life", href: "/church-life", icon: Bell01 },
      { label: "Announcements", href: "/announcements", icon: Bell01 },
      { label: "Plan with AI", href: "/plan", icon: Stars01 },
    ],
  },
  {
    label: "Projects",
    href: "/projects/all",
    icon: Rows01,
    items: [
      { label: "All projects", href: "/projects/all", icon: Rows01 },
      { label: "Sunday service", href: "/projects/sunday-service/overview", icon: Calendar },
      { label: "My projects", href: "/projects/personal", icon: User01 },
      { label: "Ministry teams", href: "/projects/team", icon: Users01 },
      { label: "Shared with me", href: "/projects/shared-with-me", icon: UsersPlus },
      { label: "Archived", href: "/projects/archive", icon: Archive },
    ],
  },
  { label: "Tasks", href: "/tasks", icon: CheckDone01 },
  { label: "Reports", href: "/reports", icon: PieChart03 },
  { label: "AI Council", href: "/ministry-council", icon: Stars01 },
  { label: "Community Pulse", href: "/community-pulse", icon: HeartHand },
  { label: "People", href: "/people", icon: Users01 },
];

export function SidebarNavigationSimpleDemo({ assistant }: { assistant?: ReactNode }) {
  const pathname = usePathname();
  const projectSlug = pathname.match(/^\/projects\/([^/]+)\/(?:overview|board|list|calendar)$/)?.[1];
  const currentProject = projectSlug
    ? MINISTRY_PROJECTS.find((project) => project.href.split("/")[2] === projectSlug)
    : undefined;
  const currentProjectLabel = currentProject?.name
    ?? projectSlug?.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  const projectNavItems = navItems.map((item) => item.label === "Projects" && projectSlug && projectSlug !== "sunday-service"
    ? { ...item, items: [...(item.items ?? []).slice(0, 2), { label: currentProjectLabel ?? "Ministry project", href: `/projects/${projectSlug}/overview`, icon: Calendar }, ...(item.items ?? []).slice(2)] }
    : item);
  const projectListPaths = ["/projects/all", "/projects/personal", "/projects/team", "/projects/shared-with-me", "/projects/archive"];
  const activeUrl = projectSlug ? `/projects/${projectSlug}/overview`
    : pathname.startsWith("/projects/") && projectListPaths.includes(pathname) ? pathname
      : pathname;

  return (
    <SidebarNavigationSimple
      activeUrl={activeUrl}
      logo={(
        <Link aria-label="Ministry Pod dashboard" className="mp-sidebar-brand" href="/dashboard">
          <MinistryPodLogoMark className="mp-sidebar-brand-mark" size={31} />
          <span><strong>Ministry Pod</strong><small>New Mercy Church</small></span>
        </Link>
      )}
      items={projectNavItems}
      footerContent={assistant ?? (
        <div className="mp-sidebar-ai-launch">
          <button aria-haspopup="dialog" onClick={() => requestMinistryAI({ action: "operations-review", prompt: "" })} type="button">
            <MinistryIcon name="spark" size={16} />
            <span>Ministry AI</span>
          </button>
        </div>
      )}
      footerItems={[
        { label: "Settings", href: "/settings", icon: Settings01 },
        { label: "Help & support", href: "/support", icon: MessageChatCircle },
      ]}
      showAccountCard={false}
    />
  );
}
