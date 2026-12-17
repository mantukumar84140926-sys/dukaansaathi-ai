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
      { name: "Retail stores and multi-location retailers", reason: "Retail operators may need products, services or tools that improve assortment, operations or customer experience.", roles: ["Owner", "Retail buyer", "Category manager"], query: "retail stores retailers looking for " + topic },
      { name: "Distributors and wholesalers", reason: "Distribution businesses can be relevant partners or volume buyers when your offer supports their catalogue or operations.", roles: ["Purchasing manager", "Procurement lead", "Managing director"], query: "distributors wholesalers " + topic },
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
      { name: "Industrial buyers and manufacturers", reason: "Manufacturers may need dependable inputs, components, equipment or specialist services.", roles: ["Procurement manager", "Plant manager", "Sourcing head"], query: "manufacturers industrial companies buying " + topic },
      { name: "Regional distributors and stockists", reason: "Channel partners can help reach multiple downstream business customers.", roles: ["Distributor owner", "Channel sales manager", "Wholesale buyer"], query: "distributors stockists wholesalers " + topic },
      { name: "Importers and export businesses", reason: "Trade businesses may be relevant for cross-region sourcing and supply relationships.", roles: ["Import manager", "Export manager", "Trade buyer"], query: "importers exporters sourcing " + topic },
    ],
    "Education": [
      { name: "Schools and colleges", reason: "Education institutions may need tools, supplies, training or services related to your offer.", roles: ["Principal", "Administrator", "Procurement officer"], query: "schools colleges " + topic },
      { name: "Training and coaching providers", reason: "Training organisations can be direct customers or distribution partners.", roles: ["Training director", "Institute owner", "Academic head"], query: "training institutes coaching centres " + topic },
      { name: "Corporate learning teams", reason: "Companies investing in employee development may have a relevant need.", roles: ["Learning and development manager", "HR head", "Training manager"], query: "companies corporate learning teams " + topic },
    ],
    "Healthcare": [
      { name: "Clinics and healthcare providers", reason: "Healthcare organisations may need relevant products or services, subject to applicable procurement and compliance rules.", roles: ["Clinic owner", "Practice manager", "Procurement lead"], query: "clinics healthcare providers " + topic },
      { name: "Diagnostic and wellness centres", reason: "Specialist centres may have a focused operational or supplier requirement.", roles: ["Centre director", "Operations manager", "Purchase manager"], query: "diagnostic wellness centres " + topic },
      { name: "Healthcare distributors", reason: "Authorised distributors may be useful channel partners for suitable healthcare products and services.", roles: ["Distributor owner", "Channel manager", "Category buyer"], query: "healthcare medical distributors " + topic },
    ],
    "Food / Hospitality": [
      { name: "Restaurants and hospitality groups", reason: "Operators may need supplies, technology or services that improve daily operations.", roles: ["Restaurant owner", "Operations head", "Purchase manager"], query: "restaurants hospitality groups " + topic },
      { name: "Hotels and catering businesses", reason: "Larger operators may have recurring purchasing needs and defined supplier processes.", roles: ["Hotel procurement manager", "F&B director", "General manager"], query: "hotels catering companies " + topic },
      { name: "Food distributors and retailers", reason: "Trade buyers can help reach multiple outlets when the offer is suitable for resale or supply.", roles: ["Food distributor", "Wholesale buyer", "Category manager"], query: "food distributors wholesalers retailers " + topic },
    ],
  };
  const fallback: BuyerSegment[] = [
    { name: "Businesses with a matching operational need", reason: "Start with organisations whose public website mentions the same problem, product category or service area.", roles: ["Founder", "Operations manager", "Department head"], query: "businesses companies " + topic },
    { name: "Specialist resellers and channel partners", reason: "Partners can help distribute a relevant product or refer suitable customers.", roles: ["Partnerships manager", "Channel manager", "Distributor owner"], query: "resellers distributors partners " + topic },
    { name: "Industry associations and business networks", reason: "Industry groups can reveal member companies and credible routes to market.", roles: ["Membership director", "Business development lead", "Association manager"], query: "industry associations business networks " + topic },
  ];
  const selected = byCategory[analysis.category] || fallback;
  return selected.map((segment) => ({
    ...segment,
    reason: segment.reason + " This is a suggested audience for " + product + ", not a confirmed buyer list.",
  }));
}

export default function BuyerDiscovery({ analysis }: { analysis: WebsiteAnalysis }) {
  const [market, setMarket] = useState("Global");
  const segments = useMemo(() => buildSegments(analysis), [analysis]);
  const topic = analysis.keywords.slice(0, 3).join(", ") || analysis.category;
  return (
    <section className="panel buyer-discovery-panel" id="buyer-discovery">
      <div className="panel-title">
        <div><span className="panel-icon purple">⌕</span><div><h2>Buyer discovery plan</h2><p>Suggested audiences and research searches based on your website profile.</p></div></div>
        <span className="step-pill">STEP 02</span>
      </div>
      <div className="buyer-plan-intro">
        <div><span className="analysis-kicker">BUSINESS SIGNALS</span><b>{analysis.siteName || analysis.title || "Your business"}</b><small>Category: {analysis.category} · Topics: {topic}</small></div>
        <label htmlFor="buyer-market">Target market<input id="buyer-market" value={market} onChange={(event) => setMarket(event.target.value)} placeholder="e.g. India, USA, UK" maxLength={80} /></label>
      </div>
      <div className="buyer-segment-grid">
        {segments.map((segment, index) => {
          const query = [segment.query, market.trim() && market.trim().toLowerCase() !== "global" ? market.trim() : "", "business contact"].filter(Boolean).join(" ");
          const searchUrl = "https://www.google.com/search?q=" + encodeURIComponent(query);
          return <article className="buyer-segment" key={segment.name}>
            <span className="buyer-segment-number">AUDIENCE 0{index + 1}</span>
            <h3>{segment.name}</h3>
            <p>{segment.reason}</p>
            <div className="buyer-roles"><b>Roles to research</b><div>{segment.roles.map((role) => <span key={role}>{role}</span>)}</div></div>
            <a href={searchUrl} target="_blank" rel="noreferrer">Search this audience ↗</a>
          </article>;
        })}
      </div>
      <div className="buyer-plan-note">Research assistant only: these are suggested buyer segments and search queries, not discovered companies or verified contacts. Open results, check fit and source, then add only verified prospects to your pipeline. Respect privacy, consent and platform terms.</div>
    </section>
  );
}
