import { get, put } from "@vercel/blob";
import type { MinistryPlan } from "@/lib/ministry-plans";

const BLOB_PATH = "workspace/ministry-plans.json";

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}

async function readPlans(): Promise<MinistryPlan[]> {
  const stored = await get(BLOB_PATH, { access: "private" });
  if (!stored || stored.statusCode !== 200) return [];
  const data: unknown = await new Response(stored.stream).json();
  if (!Array.isArray(data)) return [];
  return data.slice(0, 40) as MinistryPlan[];
}

export async function GET() {
  if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.NODE_ENV !== "production") {
    return Response.json({ source: "local-demo", plans: [] }, { headers: { "Cache-Control": "no-store" } });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "Private workspace storage is not configured." }, { status: 503 });
  try {
    return Response.json({ source: "blob", plans: await readPlans() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not load the saved ministry workspace." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Same-origin requests only." }, { status: 403 });
  if (!process.env.BLOB_READ_WRITE_TOKEN && process.env.NODE_ENV !== "production") {
    try {
      const body = await request.json();
      return Response.json({ source: "local-demo", plans: Array.isArray(body?.plans) ? body.plans : [] });
    } catch { return Response.json({ error: "Invalid workspace data." }, { status: 400 }); }
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "Private workspace storage is not configured." }, { status: 503 });
  try {
    const raw = await request.text();
    if (raw.length > 100_000) return Response.json({ error: "Workspace update is too large." }, { status: 413 });
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || !Array.isArray((body as Record<string, unknown>).plans)) return Response.json({ error: "Workspace data must include a plans list." }, { status: 400 });
    const plans = (body as { plans: unknown[] }).plans;
    if (plans.length > 40 || plans.some((plan) => !plan || typeof plan !== "object" || typeof (plan as Record<string, unknown>).id !== "string" || typeof (plan as Record<string, unknown>).title !== "string" || !Array.isArray((plan as Record<string, unknown>).tasks))) {
      return Response.json({ error: "One or more ministry plans are invalid." }, { status: 400 });
    }
    await put(BLOB_PATH, JSON.stringify(plans), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
    return Response.json({ source: "blob", plans }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not save the ministry workspace." }, { status: 502 });
  }
}
