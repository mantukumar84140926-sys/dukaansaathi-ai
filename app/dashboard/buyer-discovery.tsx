"use client";

import { useMemo, useState } from "react";

type WebsiteAnalysis = {
  url: string;
  title: string;
  description: string;
  siteName: string;
  headings: string[];
  keywords: string[];
  wordCount: number;
  language: string;
  category: string;
};

type SearchResult = { title: string; url: string; content: string; score: number };

type BuyerSegment = {
  name: string;
  reason: string;
  roles: string[];
  query: string;
};

function buildSegments(analysis: WebsiteAnalysis): BuyerSegment[] {
  const topic = analysis.keywords.slice(0, 3).join(" ") || analysis.category.toLowerCase();
  const product = analysis.siteName || analysis.title || "your product or service";
  const byCategory: Record<string, BuyerSegment[]> = {
    "E-commerce / Retail": [
      { name: "Retail stores and multi-location retailers", reason: "Retail operators may need products, services or tools that improve assortment, operations or customer experience.", roles: ["Owner", "Retail buyer", "Category manager"], query: "retail stores retailers buying " + topic },
      { name: "Distributors and wholesalers", reason: "Distribution businesses can be relevant partners or volume buyers when your offer supports their catalogue or operations.", roles: ["Purchasing manager", "Procurement lead", "Managing director"], query: "distributors wholesalers sourcing " + topic },
      { name: "Online stores and marketplace sellers", reason: "E-commerce operators may be interested when your offer helps them source, sell or manage products.", roles: ["E-commerce manager", "Founder", "Sourcing manager"], query: "ecommerce online stores sellers " + topic },
    ],
    "Software / Technology": [
      { name: "Growing small and mid-sized businesses", reason: "Teams adopting software often seek practical ways to improve productivity and reduce manual work.", roles: ["Founder", "Operations manager", "IT manager"], query: "small medium businesses adopting " + topic },
      { name: "Agencies and technology service providers", reason: "Service firms may become customers, implementation partners or referral partners.", roles: ["Agency owner", "Partnerships lead", "Technical director"], query: "agencies technology consultants " + topic },
      { name: "Industry-specific teams", reason: "Businesses already working in your topic area may have a clearer use case than a broad audience.", roles: ["Department head", "Product manager", "Operations lead"], query: "companies using " + topic + " businesses" },
    ],
    "Professional Services": [
      { name: "SMEs seeking specialist support", reason: "Smaller businesses may need outside expertise instead of hiring a full-time team.", roles: ["Founder", "Managing director", "Operations manager"], query: "small businesses seeking " + topic + " services" },
      { name: "Established firms needing delivery partners", reason: "Complementary service providers can refer work or subcontract specialist projects.", roles: ["Partnerships manager", "Practice lead", "Agency owner"], query: "consulting agencies service firms " + topic },
      { name: "New and expanding businesses", reason: "Newly launched or growing businesses may be actively reviewing suppliers and professional support.", roles: ["Founder", "Business development lead", "Procurement manager"], query: "startups expanding businesses " + topic + " services" },
    ],
    "Manufacturing / Wholesale": [
      { name: "Industrial buyers and manufacturers", reason: "Manufacturers may need dependable inputs, components, equipment or specialist services.", roles: ["Procurement manager", "Plant manager", "Sourcing head"], query: "manufacturers industrial companies sourcing " + topic },
      { name: "Regional distributors and stockists", reason: "Channel partners can help reach multiple downstream business customers.", roles: ["Distributor owner", "Channel sales manager", "Wholesale buyer"], query: "distributors stockists wholesalers " + topic },
      { name: "Importers and export businesses", reason: "Trade businesses may be relevant for cross-region sourcing and supply relationships.", roles: ["Import manager", "Export manager", "Trade buyer"], query: "importers exporters sourcing " + topic },
    ],
    "Education": [
      { name: "Schools and colleges", reason: "Education institutions may need tools, supplies, training or services related to your offer.", roles: ["Principal", "Administrator", "Procurement officer"], query: "schools colleges procurement " + topic },
      { name: "Training and coaching providers", reason: "Training organisations can be direct customers or distribution partners.", roles: ["Training director", "Institute owner", "Academic head"], query: "training institutes coaching centres " + topic },
      { name: "Corporate learning teams", reason: "Companies investing in employee development may have a relevant need.", roles: ["Learning and development manager", "HR head", "Training manager"], query: "companies corporate learning teams " + topic },
    ],
    "Healthcare": [
      { name: "Clinics and healthcare providers", reason: "Healthcare organisations may need relevant products or services, subject to applicable procurement and compliance rules.", roles: ["Clinic owner", "Practice manager", "Procurement lead"], query: "clinics healthcare providers " + topic },
      { name: "Diagnostic and wellness centres", reason: "Specialist centres may have a focused operational or supplier requirement.", roles: ["Centre director", "Operations manager", "Purchase manager"], query: "diagnostic wellness centres " + topic },
      { name: "Healthcare distributors", reason: "Authorised distributors may be useful channel partners for suitable healthcare products and services.", roles: ["Distributor owner", "Channel manager", "Category buyer"], query: "healthcare medical distributors " + topic },
    ],
    "Food / Hospitality": [
      { name: "Restaurants and hospitality groups", reason: "Operators may need supplies, technology or services that improve daily operations.", roles: ["Restaurant owner", "Operations head", "Purchase manager"], query: "restaurants hospitality groups purchasing " + topic },
      { name: "Hotels and catering businesses", reason: "Larger operators may have recurring purchasing needs and defined supplier processes.", roles: ["Hotel procurement manager", "F&B director", "General manager"], query: "hotels catering companies sourcing " + topic },
      { name: "Food distributors and retailers", reason: "Trade buyers can help reach multiple outlets when the offer is suitable for resale or supply.", roles: ["Food distributor", "Wholesale buyer", "Category manager"], query: "food distributors wholesalers retailers " + topic },
    ],
  };
  const fallback: BuyerSegment[] = [
    { name: "Businesses with a matching operational need", reason: "Start with organisations whose public website mentions the same problem, product category or service area.", roles: ["Founder", "Operations manager", "Department head"], query: "businesses companies " + topic },
    { name: "Specialist resellers and channel partners", reason: "Partners can help distribute a relevant product or refer suitable customers.", roles: ["Partnerships manager", "Channel manager", "Distributor owner"], query: "resellers distributors partners " + topic },
    { name: "Industry associations and business networks", reason: "Industry groups can reveal member companies and credible routes to market.", roles: ["Membership director", "Business development lead", "Association manager"], query: "industry associations business networks " + topic },
  ];
  return (byCategory[analysis.category] || fallback).map((segment) => ({
    ...segment,
    reason: segment.reason + " Suggested audience for " + product + "; this is not a confirmed buyer list.",
  }));
}

function searchUrl(engine: "Google" | "Bing" | "LinkedIn", query: string) {
  const encoded = encodeURIComponent(query);
  if (engine === "Bing") return "https://www.bing.com/search?q=" + encoded;
  if (engine === "LinkedIn") return "https://www.linkedin.com/search/results/companies/?keywords=" + encoded;
  return "https://www.google.com/search?q=" + encoded;
}

export default function BuyerDiscovery({ analysis, onPrepareProspect, cloudToken }: { analysis: WebsiteAnalysis; onPrepareProspect: (segmentName: string, reason: string) => void; cloudToken: string }) {
  const [market, setMarket] = useState("Global");
  const [intent, setIntent] = useState("supplier OR purchasing OR procurement");
  const [engine, setEngine] = useState<"Google" | "Bing" | "LinkedIn">("Google");
  const [liveResults, setLiveResults] = useState<Record<string, SearchResult[]>>({});
  const [searchingSegment, setSearchingSegment] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<Record<string, string>>({});

  async function findLiveBuyers(segmentName: string, query: string) {
    if (searchingSegment) return;
    setSearchingSegment(segmentName);
    setSearchError((current) => ({ ...current, [segmentName]: "" }));
    try {
      const response = await fetch("/api/buyer-search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + cloudToken },
        body: JSON.stringify({ query, maxResults: 5 }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Live search could not be completed.");
      setLiveResults((current) => ({ ...current, [segmentName]: Array.isArray(payload.results) ? payload.results : [] }));
    } catch (error) {
      setSearchError((current) => ({ ...current, [segmentName]: error instanceof Error ? error.message : "Search failed. Please try again." }));
    } finally {
      setSearchingSegment(null);
    }
  }
  const segments = useMemo(() => buildSegments(analysis), [analysis]);
  const topic = analysis.keywords.slice(0, 3).join(", ") || analysis.category;
  const marketSuffix = market.trim() && market.trim().toLowerCase() !== "global" ? market.trim() : "";
  const intentSuffix = intent.trim() ? "(" + intent.trim() + ")" : "";

  return (
    <section className="panel buyer-discovery-panel" id="buyer-discovery">
      <div className="panel-title">
        <div><span className="panel-icon purple">⌕</span><div><h2>Buyer discovery workspace</h2><p>Build targeted public-web searches from your website profile and capture only leads you verify.</p></div></div>
        <span className="step-pill">STEP 02</span>
      </div>
      <div className="buyer-plan-intro">
        <div><span className="analysis-kicker">BUSINESS SIGNALS</span><b>{analysis.siteName || analysis.title || "Your business"}</b><small>Category: {analysis.category} · Topics: {topic}</small></div>
        <label htmlFor="buyer-market">Target market<input id="buyer-market" value={market} onChange={(event) => setMarket(event.target.value)} placeholder="e.g. India, USA, UK" maxLength={80} /></label>
      </div>
      <div className="buyer-search-controls">
        <label htmlFor="buyer-intent">Buyer-intent signals<input id="buyer-intent" value={intent} onChange={(event) => setIntent(event.target.value)} maxLength={120} placeholder="e.g. procurement OR supplier" /></label>
        <div className="buyer-engine-picker" role="group" aria-label="Search provider">
          {(["Google", "Bing", "LinkedIn"] as const).map((item) => <button type="button" key={item} className={engine === item ? "active" : ""} onClick={() => setEngine(item)}>{item}</button>)}
        </div>
      </div>
      <div className="buyer-segment-grid">
        {segments.map((segment, index) => {
          const query = [segment.query, marketSuffix, intentSuffix, "company website"].filter(Boolean).join(" ");
          const roleQuery = [segment.roles.join(" OR "), segment.name, marketSuffix].filter(Boolean).join(" ");
          return <article className="buyer-segment" key={segment.name}>
            <span className="buyer-segment-number">AUDIENCE 0{index + 1}</span>
            <h3>{segment.name}</h3>
            <p>{segment.reason}</p>
            <div className="buyer-roles"><b>Roles to research</b><div>{segment.roles.map((role) => <span key={role}>{role}</span>)}</div></div>
            <div className="buyer-search-links">
              <a href={searchUrl(engine, query)} target="_blank" rel="noreferrer">Find companies ↗</a>
              <a href={searchUrl(engine, roleQuery)} target="_blank" rel="noreferrer">Find decision-makers ↗</a><button type="button" className="buyer-capture-button" onClick={() => findLiveBuyers(segment.name, query)} disabled={searchingSegment !== null || !cloudToken}>{!cloudToken ? "Connect cloud workspace to search" : searchingSegment === segment.name ? "Searching the web..." : "Find live companies ↗"}</button><button type="button" className="buyer-capture-button" onClick={() => onPrepareProspect(segment.name, segment.reason)}>Use this segment in lead form ↓</button>
            </div>
          {searchError[segment.name] && <p className="buyer-search-error" role="alert">{searchError[segment.name]}</p>}
          {liveResults[segment.name] && <div className="buyer-live-results"><b>Web results · Review before saving</b>{liveResults[segment.name].length ? liveResults[segment.name].map((result) => <article key={result.url}><a href={result.url} target="_blank" rel="noreferrer">{result.title || result.url} ↗</a><p>{result.content}</p><small>Search relevance: {Math.round(result.score * 100)}%</small></article>) : <p>No results returned for this search. Try changing the market or search terms.</p>}</div>}
          </article>;
        })}
      </div>
      <div className="buyer-intent-guide">
        <b>What to verify before saving a lead</b>
        <ul><li>Company website and a real business presence.</li><li>Evidence that the company fits your product, service or buyer segment.</li><li>Public business contact details and the source page where they were found.</li><li>Decision-maker role, if publicly available; do not guess personal emails.</li></ul>
      </div>
      <div className="buyer-plan-note">Transparent discovery mode: this workspace suggests audience segments, creates Google, Bing and LinkedIn search links, and can retrieve up to five live web results per segment through Tavily. Search results and relevance scores are research signals only, not proof of a buyer or verified contact. Open each source, verify the company and contact independently, then add it to your pipeline. Respect privacy laws, platform terms, consent and opt-out requests.</div>
    </section>
  );
}
