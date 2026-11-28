import { Suspense } from "react";
import { ChurchWorkspacePage } from "@/components/church-workspace-pages";

async function WorkspaceRoute({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return <ChurchWorkspacePage path={`/${path.join("/")}`} />;
}

export default function NestedWorkspacePage({ params }: { params: Promise<{ path: string[] }> }) {
  return <Suspense fallback={<div className="mp-route-loading">Loading this church page…</div>}><WorkspaceRoute params={params} /></Suspense>;
}
