"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, ChevronDown, SearchLg } from "@untitledui/icons";
import { SidebarNavigationSimpleDemo } from "@/components/application/sidebar-navigation-simple-demo";
import MinistryAIAssistant from "@/app/ministry-ai-assistant";
import { CHURCH_PEOPLE, MINISTRY_PROJECTS, STARTER_MINISTRY_TASKS } from "@/lib/church-demo-data";

const navLabels: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/service": "Service plan",
  "/my-serving": "My serving",
  "/calendar": "Church calendar",
  "/church-life": "Church life",
  "/announcements": "Announcements",
  "/plan": "Plan with AI",
  "/projects/all": "Projects",
  "/projects/personal": "My projects",
  "/projects/team": "Ministry teams",
  "/projects/shared-with-me": "Shared with me",
  "/projects/archive": "Archived projects",
  "/tasks": "Tasks",
  "/reports": "Reports",
  "/ministry-council": "AI Council",
  "/community-pulse": "Community Pulse",
  "/people": "People",
  "/settings": "Settings",
  "/support": "Help & support",
};

export function ChurchAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const projectSlug = pathname.match(/^\/projects\/([^/]+)\/(?:overview|board|list|calendar)$/)?.[1];
  const projectName = projectSlug
    ? MINISTRY_PROJECTS.find((project) => project.href.split("/")[2] === projectSlug)?.name
      ?? projectSlug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    : undefined;
  const routeLabel = navLabels[pathname] ?? projectName ?? "Church workspace";

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    const tasks = STARTER_MINISTRY_TASKS.filter((item) => `${item.title} ${item.team} ${item.key}`.toLowerCase().includes(query)).slice(0, 4).map((item) => ({ title: item.title, detail: `${item.key} · ${item.team}`, href: `/tasks#${item.key}` }));
    const projects = MINISTRY_PROJECTS.filter((item) => `${item.name} ${item.team}`.toLowerCase().includes(query)).slice(0, 3).map((item) => ({ title: item.name, detail: `Project · ${item.team}`, href: item.href }));
    const people = CHURCH_PEOPLE.filter((item) => `${item.name} ${item.team}`.toLowerCase().includes(query)).slice(0, 3).map((item) => ({ title: item.name, detail: `Person · ${item.team}`, href: `/people#${item.initials.toLowerCase()}` }));
    return [...tasks, ...projects, ...people].slice(0, 6);
  }, [search]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  if (pathname === "/") return <>{children}</>;

  return (
    <div className="simple-start-shell">
      <SidebarNavigationSimpleDemo />
      <MinistryAIAssistant key={pathname ?? "/"} pageTitle={routeLabel} showLauncher={false} />
      <main aria-label="Church workspace" className="simple-start-canvas">
        <header className="mp-global-topbar">
          <div className="mp-global-crumb"><span className="mp-global-glyph">N</span><span>New Mercy Church</span><span className="mp-global-divider">/</span><strong>{routeLabel}</strong><ChevronDown size={13} /></div>
          <div className="mp-global-search-wrap">
            <label className="mp-global-search"><SearchLg size={16} /><input aria-label="Search church work" onBlur={() => window.setTimeout(() => setSearchOpen(false), 140)} onChange={(event) => { setSearch(event.target.value); setSearchOpen(true); }} onFocus={() => setSearchOpen(true)} onKeyDown={(event) => { if (event.key === "Enter" && matches[0]) router.push(matches[0].href); }} placeholder="Search tasks, projects, people" ref={searchInput} value={search} /><kbd>⌘ K</kbd></label>
            {searchOpen && search.trim() && <div className="mp-global-results">{matches.length ? matches.map((item) => <button key={`${item.title}-${item.href}`} onMouseDown={(event) => event.preventDefault()} onClick={() => { router.push(item.href); setSearch(""); setSearchOpen(false); }} type="button"><span className="mp-global-result-icon"><Calendar size={15} /></span><span><strong>{item.title}</strong><small>{item.detail}</small></span></button>) : <p>No matching church work found.</p>}</div>}
          </div>
          <button aria-label="Open church life" className="mp-global-profile" onClick={() => router.push("/people")} title="People and volunteers" type="button">EJ</button>
        </header>
        {children}
      </main>
    </div>
  );
}
