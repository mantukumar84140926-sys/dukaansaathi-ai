"use client";

import { useEffect, useMemo, useState } from "react";

type Prospect = {
  id: string;
  company: string;
  contact: string;
  website: string;
  email: string;
  notes: string;
  status: "New" | "Qualified" | "Contacted" | "In conversation";
};

type WebsiteAnalysis = {
  siteName: string;
  title: string;
  description: string;
  category: string;
  keywords: string[];
};

type SavedDraft = {
  id: string;
  prospectId: string;
  company: string;
  channel: string;
  subject: string;
  message: string;
  status: "Needs review" | "Approved";
  createdAt: string;
};

const DRAFTS_KEY = "buyer-hunter-outreach-drafts-v1";

function createMessage(prospect: Prospect, analysis: WebsiteAnalysis, channel: string) {
  const business = analysis.siteName || analysis.title || "our business";
  const offer = analysis.description?.trim() || (analysis.keywords || []).slice(0, 3).join(", ") || analysis.category || "business solutions";
  const greeting = prospect.contact ? `Hi ${prospect.contact},` : `Hello ${prospect.company} team,`;
  const context = prospect.notes ? ` I noticed this research note: ${prospect.notes}.` : "";
  if (channel === "WhatsApp") {
    return `${greeting} I’m reaching out from ${business}. We work around ${offer} and thought there may be a relevant fit for ${prospect.company}.${context} Would it be okay if I shared a short overview? If this isn’t relevant, no worries — I won’t follow up.`;
  }
  if (channel === "LinkedIn") {
    return `${greeting} I came across ${prospect.company} while researching businesses in this space. I’m associated with ${business}, focused on ${offer}. There may be a useful connection here. Would you be open to connecting and comparing notes?`;
  }
  if (channel === "Instagram") {
    return `${greeting} I’m reaching out from ${business}. We focus on ${offer} and thought it could be relevant to ${prospect.company}. If you’re the right person, may I send a brief introduction?`;
  }
  return `${greeting}\n\nI came across ${prospect.company} while researching organisations in this space. I’m reaching out from ${business}, where we focus on ${offer}. Based on the public information available, there may be an opportunity to explore whether this is relevant to your team.${context}\n\nWould you be open to a brief conversation or should I contact someone else on your team?\n\nBest regards,\n${business}`;
}

export default function OutreachDraftBuilder({ prospects, analysis }: { prospects: Prospect[]; analysis: WebsiteAnalysis | null }) {
  const [prospectId, setProspectId] = useState("");
  const [channel, setChannel] = useState("Email");
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [saved, setSaved] = useState<SavedDraft[]>([]);
  const [notice, setNotice] = useState("Choose a verified prospect to prepare a draft.");
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFTS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setSaved(parsed as SavedDraft[]);
      }
    } catch {
      setNotice("Saved drafts could not be loaded from this browser.");
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(saved));
    } catch {
      setNotice("Browser storage is unavailable; drafts remain available in this session only.");
    }
  }, [saved, storageReady]);

  const selected = useMemo(() => prospects.find((item) => item.id === prospectId), [prospects, prospectId]);

  function generate() {
    if (!selected) {
      setNotice("Add and select a prospect first.");
      return;
    }
    if (!analysis) {
      setNotice("Analyze your business website first so the draft has business context.");
      return;
    }
    setMessage(createMessage(selected, analysis, channel));
    setSubject(channel === "Email" ? `A possible fit for ${selected.company}` : "");
    setNotice("Draft prepared from your saved website profile and prospect notes. Review every detail before use.");
  }

  function saveDraft() {
    if (!selected || !message.trim()) {
      setNotice("Generate or write a message before saving.");
      return;
    }
    if (saved.length >= 10) {
      setNotice("You have reached the 10 saved-draft limit for this free demo.");
      return;
    }
    const draft: SavedDraft = {
      id: crypto.randomUUID(),
      prospectId: selected.id,
      company: selected.company,
      channel,
      subject: channel === "Email" ? subject.trim() : "",
      message: message.trim(),
      status: "Needs review",
      createdAt: new Date().toISOString(),
    };
    setSaved((items) => [draft, ...items]);
    setNotice("Draft saved to this browser. It is not sent; owner review is still required.");
  }

  function approve(id: string) {
    setSaved((items) => items.map((item) => item.id === id ? { ...item, status: "Approved" } : item));
    setNotice("Marked approved for your records only. No channel is connected and nothing was sent.");
  }

  async function copyMessage(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Message copied. Check consent and channel rules before sending it yourself.");
    } catch {
      setNotice("Copy was blocked by the browser. Select the message text and copy it manually.");
    }
  }

  return (
    <section className="panel outreach-builder-panel" id="draft-builder">
      <div className="panel-title">
        <div><span className="panel-icon amber">✉</span><div><h2>Personalized outreach drafts</h2><p>Prepare editable messages for a prospect you have researched.</p></div></div>
        <span className="step-pill">{saved.length} / 10 FREE</span>
      </div>
      <div className="outreach-form-grid">
        <label>Verified prospect
          <select value={prospectId} onChange={(event) => setProspectId(event.target.value)}>
            <option value="">Select a prospect</option>
            {prospects.map((item) => <option key={item.id} value={item.id}>{item.company}</option>)}
          </select>
        </label>
        <label>Channel
          <select value={channel} onChange={(event) => { setChannel(event.target.value); setMessage(""); }}>
            <option>Email</option><option>LinkedIn</option><option>WhatsApp</option><option>Instagram</option>
          </select>
        </label>
      </div>
      <div className="outreach-actions">
        <button type="button" className="btn btn-primary" onClick={generate} disabled={!prospects.length || !analysis}>Prepare draft</button>
        <span>{!analysis ? "Analyze your website first." : !prospects.length ? "Add a verified prospect first." : "Template-based draft · Not AI-generated"}</span>
      </div>
      {message && <div className="outreach-editor">
        {channel === "Email" && <label>Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={160} /></label>}
        <label>Message<textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={8} maxLength={4000} /></label>
        <div className="outreach-actions"><button type="button" className="btn btn-primary" onClick={saveDraft} disabled={saved.length >= 10}>Save for review</button><button type="button" className="btn btn-outline btn-small" onClick={() => copyMessage(message)}>Copy message</button></div>
      </div>}
      <p className="outreach-notice" role="status">{notice}</p>
      {saved.length > 0 && <div className="saved-outreach-list">
        <h3>Saved drafts</h3>
        {saved.map((draft) => <article className="saved-outreach-item" key={draft.id}>
          <div className="saved-outreach-head"><b>{draft.company}</b><span>{draft.channel}</span><span className={draft.status === "Approved" ? "draft-status approved" : "draft-status"}>{draft.status}</span></div>
          {draft.subject && <b className="saved-outreach-subject">{draft.subject}</b>}
          <p>{draft.message}</p>
          <div className="outreach-actions"><button type="button" className="btn btn-small btn-outline" onClick={() => copyMessage(draft.message)}>Copy</button>{draft.status !== "Approved" && <button type="button" className="btn btn-small btn-approve" onClick={() => approve(draft.id)}>Mark approved</button>}</div>
        </article>)}
      </div>}
      <div className="approval-safety">Safety: drafts are stored only in this browser. “Mark approved” is a record-keeping step, not a send action. WhatsApp and Instagram outreach must follow opt-in and platform rules; LinkedIn outreach must follow LinkedIn terms. Verify every claim and recipient before use.</div>
    </section>
  );
}
