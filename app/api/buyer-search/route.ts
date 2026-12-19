import { NextResponse } from "next/server";
import { getWorkspaceId, isSameOrigin } from "@/lib/workspace-auth";

export const runtime = "nodejs";

 type TavilyResult = { title?: unknown; url?: unknown; content?: unknown; score?: unknown };

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Connect your cloud workspace before using live search." }, { status: 503 });
  try {
    const workspaceId = await getWorkspaceId(request);
    if (!workspaceId) return NextResponse.json({ error: "Connect your cloud workspace before using live search." }, { status: 401 });
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Live search is not configured yet. Add TAVILY_API_KEY in the hosting environment." }, { status: 503 });
    const body = await request.json() as { query?: unknown; maxResults?: unknown };
    if (typeof body.query !== "string" || body.query.trim().length < 3 || body.query.length > 500) {
      return NextResponse.json({ error: "Enter a search query between 3 and 500 characters." }, { status: 400 });
    }
    const maxResults = typeof body.maxResults === "number" ? Math.max(1, Math.min(5, Math.floor(body.maxResults))) : 5;
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ api_key: apiKey, query: body.query.trim(), search_depth: "basic", max_results: maxResults, include_answer: false, include_raw_content: false }),
    });
    if (!response.ok) {
      const status = response.status;
      return NextResponse.json({ error: status === 401 || status === 403 ? "Tavily rejected the API key. Check the TAVILY_API_KEY value in the hosting settings." : status === 429 ? "Tavily search limit reached. Please try again later." : "The web search provider returned an error. Please try again." }, { status: status === 429 ? 429 : 502 });
    }
    const data = await response.json() as { results?: TavilyResult[] };
    const results = (Array.isArray(data.results) ? data.results : []).slice(0, maxResults).flatMap((item) => {
      if (typeof item.url !== "string" || !/^https?:\/\//i.test(item.url)) return [];
      let url: URL;
      try { url = new URL(item.url); } catch { return []; }
      if (url.protocol !== "http:" && url.protocol !== "https:") return [];
      return [{ title: typeof item.title === "string" ? item.title.slice(0, 240) : url.hostname, url: url.toString(), content: typeof item.content === "string" ? item.content.slice(0, 700) : "", score: typeof item.score === "number" && Number.isFinite(item.score) ? Math.max(0, Math.min(1, item.score)) : 0 }];
    });
    return NextResponse.json({ ok: true, results });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError" ? "Web search timed out. Please try again." : "Live web search failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
