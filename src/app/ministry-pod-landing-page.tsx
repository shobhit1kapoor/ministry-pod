import Link from "next/link";
import { MinistryPodLogoMark } from "@/components/foundations/ministry-pod-logo-mark";
import { DotMatrixHands } from "./dot-matrix-hands";
import styles from "./ministry-pod-landing-page.module.css";

const ministryAreas = [
  { name: "Sunday services", path: "M10 2v16M2 10h16" },
  { name: "Volunteer teams", path: "M7 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6 8v-1a5 5 0 0 0-10 0v1m12-8a3 3 0 1 0 0-6m3 15v-1a5 5 0 0 0-3-4.58" },
  { name: "Church calendar", path: "M3 5h14v13H3zM6 2v5m8-5v5M3 9h14" },
  { name: "Ministry projects", path: "m10 2 8 4v8l-8 4-8-4V6zm-8 4 8 4 8-4m-8 4v8" },
  { name: "Community care", path: "M10 18s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 17 9c0 4.6-7 9-7 9Zm7-11h3m-1.5-1.5v3" },
  { name: "Church life", path: "M10 2 12.5 7.5 18 10l-5.5 2.5L10 18l-2.5-5.5L2 10l5.5-2.5z" },
];

const links = [
  { label: "Workspace", href: "/dashboard" },
  { label: "Service planning", href: "/service" },
  { label: "Ministry AI", href: "/plan" },
  { label: "Church life", href: "/church-life" },
];

export default function MinistryPodLandingPage() {
  return (
    <section aria-labelledby="landing-title" className={styles.hero}>
      <DotMatrixHands />

      <nav aria-label="Main navigation" className={styles.nav}>
        <Link aria-label="Ministry Pod home" className={styles.brand} href="/">
          <MinistryPodLogoMark className={styles.brandMark} size={30} />
          <span>Ministry Pod</span>
        </Link>
        <div className={styles.navLinks}>
          {links.map((link) => <Link href={link.href} key={link.label}>{link.label}</Link>)}
        </div>
        <Link className={styles.workspaceLink} href="/dashboard">Open workspace</Link>
      </nav>

      <main className={styles.copy}>
        <h1 id="landing-title"><span>Make room for</span>the work of care.</h1>
        <p>Plan Sundays, support volunteers, and bring ministry work together in one thoughtful workspace.</p>
        <div className={styles.cta}>
          <Link href="/dashboard">Explore Ministry Pod <span aria-hidden="true">↗</span></Link>
        </div>
      </main>

      <div aria-label="Ministry Pod supports every part of church life" className={styles.areas}>
        <span className={styles.areasLabel}>ONE WORKSPACE FOR</span>
        <div className={styles.areaList}>
          {ministryAreas.map((area) => (
            <span className={styles.area} key={area.name}>
              <svg aria-hidden="true" fill="none" viewBox="0 0 20 20"><path d={area.path} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.45" /></svg>
              {area.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
