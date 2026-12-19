"use client";

import { useEffect, useMemo, useState } from "react";
import GmailConnection from "./gmail-connection";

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
  status: "Needs review" | "Approved" | "Sent";
  sentAt?: string | null;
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

export default function OutreachDraftBuilder({ prospects, analysis, cloudToken }: { prospects: Prospect[]; analysis: WebsiteAnalysis | null; cloudToken: string }) {
  const [prospectId, setProspectId] = useState("");
  const [channel, setChannel] = useState("Email");
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [saved, setSaved] = useState<SavedDraft[]>([]);
  const [notice, setNotice] = useState("Choose a researched prospect to prepare a draft.");
  const [storageReady, setStorageReady] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [savingGmailDraftId, setSavingGmailDraftId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDrafts() {
      let localDrafts: SavedDraft[] = [];
      try {
        const raw = window.localStorage.getItem(DRAFTS_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed)) localDrafts = parsed as SavedDraft[];
        }
      } catch {
        setNotice("Saved drafts could not be loaded from this browser.");
      }
      if (active) {
        setSaved(localDrafts);
        setStorageReady(true);
      }
      if (!cloudToken) return;
      try {
        const headers = { Authorization: "Bearer " + cloudToken };
        const response = await fetch("/api/outreach-drafts", { headers });
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.drafts)) throw new Error(payload.error || "Cloud drafts could not be loaded.");
        let remote = payload.drafts as SavedDraft[];
        if (remote.length === 0 && localDrafts.length > 0) {
          for (const draft of localDrafts) {
            const migrated = await fetch("/api/outreach-drafts", {
              method: "POST",
              headers: { ...headers, "Content-Type": "application/json" },
              body: JSON.stringify(draft),
            });
            const result = await migrated.json();
            if (!migrated.ok) throw new Error(result.error || "A saved draft could not be migrated.");
          }
          const refreshed = await fetch("/api/outreach-drafts", { headers });
          const refreshedData = await refreshed.json();
          if (!refreshed.ok || !Array.isArray(refreshedData.drafts)) throw new Error("Could not confirm migrated drafts.");
          remote = refreshedData.drafts as SavedDraft[];
        }
        if (active) {
          setSaved(remote);
          setNotice("Cloud drafts connected · saved drafts sync with this workspace.");
        }
      } catch (error) {
        if (active) setNotice(error instanceof Error ? error.message + " Browser copies are still available." : "Cloud draft sync is unavailable; browser copies remain available.");
      }
    }
    void loadDrafts();
    return () => { active = false; };
  }, [cloudToken]);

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

  async function saveDraft() {
    if (!selected || !message.trim()) {
      setNotice("Generate or write a message before saving.");
      return;
    }
    if (!editingDraftId && saved.length >= 10) {
      setNotice("You have reached the 10 saved-draft limit for this free demo.");
      return;
    }
    if (editingDraftId) {
      const updated: SavedDraft = {
        ...(saved.find((item) => item.id === editingDraftId) as SavedDraft),
        prospectId: selected.id, company: selected.company, channel,
        subject: channel === "Email" ? subject.trim() : "", message: message.trim(),
        status: "Needs review",
        sentAt: null,
      };
      if (cloudToken) {
        try {
          const response = await fetch("/api/outreach-drafts", { method: "PATCH", headers: { Authorization: "Bearer " + cloudToken, "Content-Type": "application/json" }, body: JSON.stringify(updated) });
          const payload = await response.json();
          if (!response.ok) throw new Error(payload.error || "Cloud draft update failed.");
        } catch (error) {
          setNotice(error instanceof Error ? error.message : "Cloud draft update failed. Browser copy is retained.");
          return;
        }
      }
      setSaved((items) => items.map((item) => item.id === editingDraftId ? updated : item));
      setEditingDraftId(null);
      setNotice("Draft changes saved. Its approval status was reset to Needs review.");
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
    if (cloudToken) {
      try {
        const response = await fetch("/api/outreach-drafts", { method: "POST", headers: { Authorization: "Bearer " + cloudToken, "Content-Type": "application/json" }, body: JSON.stringify(draft) });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Cloud draft save failed.");
        setSaved((items) => [payload.draft as SavedDraft, ...items]);
        setNotice("Draft saved to your cloud workspace. It is not sent; owner review is still required.");
        return;
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Cloud save failed. Draft was not saved.");
        return;
      }
    }
    setSaved((items) => [draft, ...items]);
    setNotice("Draft saved to this browser. It is not sent; owner review is still required.");
  }

  function editDraft(draft: SavedDraft) {
    const prospect = prospects.find((item) => item.id === draft.prospectId);
    if (!prospect) {
      setNotice("This draft's prospect is no longer in your pipeline. You can still copy or export the saved draft.");
      return;
    }
    setProspectId(draft.prospectId);
    setChannel(draft.channel);
    setSubject(draft.subject);
    setMessage(draft.message);
    setEditingDraftId(draft.id);
    setNotice("Editing saved draft. Saving changes will return it to Needs review.");
    document.getElementById("draft-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function deleteDraft(id: string) {
    if (cloudToken) {
      try {
        const response = await fetch("/api/outreach-drafts", { method: "DELETE", headers: { Authorization: "Bearer " + cloudToken, "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
        if (!response.ok) throw new Error("Cloud draft delete failed.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Could not delete the cloud draft.");
        return;
      }
    }
    setSaved((items) => items.filter((item) => item.id !== id));
    if (editingDraftId === id) setEditingDraftId(null);
    setNotice(cloudToken ? "Draft deleted from your cloud workspace." : "Draft deleted from this browser.");
  }

  function exportDrafts() {
    if (!saved.length) {
      setNotice("There are no saved drafts to export yet.");
      return;
    }
    const columns: (keyof SavedDraft)[] = ["company", "channel", "subject", "message", "status", "createdAt"];
    const cell = (value: unknown) => {
      let text = String(value ?? "");
      if (/^[=+@\-\t\r]/.test(text)) text = String.fromCharCode(39) + text;
      return String.fromCharCode(34) + text.replace(/"/g, '""') + String.fromCharCode(34);
    };
    const csv = [columns.join(","), ...saved.map((draft) => columns.map((key) => cell(draft[key])).join(","))].join(String.fromCharCode(13, 10));
    const blob = new Blob([String.fromCharCode(0xfeff), csv], { type: "text/csv;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = "buyer-hunter-outreach-drafts.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    setNotice("Saved draft CSV exported. Keep recipient information secure; export does not send messages.");
  }

  async function approve(id: string) {
    if (cloudToken) {
      try {
        const draft = saved.find((item) => item.id === id);
        if (!draft) return;
        const response = await fetch("/api/outreach-drafts", { method: "PATCH", headers: { Authorization: "Bearer " + cloudToken, "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, status: "Approved" }) });
        if (!response.ok) throw new Error("Cloud approval status could not be saved.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Cloud approval status could not be saved.");
        return;
      }
    }
    setSaved((items) => items.map((item) => item.id === id ? { ...item, status: "Approved" } : item));
    setNotice("Marked approved for your records only. Nothing has been sent yet.");
  }

  async function markSentManually(id: string) {
    const draft = saved.find((item) => item.id === id);
    if (!draft || draft.status !== "Approved") {
      setNotice("Only an approved draft can be marked as manually sent.");
      return;
    }
    if (!window.confirm("Have you already sent this message yourself in Gmail or the selected channel? LeadHunt will only record the status.")) return;
    if (cloudToken) {
      try {
        const response = await fetch("/api/outreach-drafts", {
          method: "PATCH",
          headers: { Authorization: "Bearer " + cloudToken, "Content-Type": "application/json" },
          body: JSON.stringify({ ...draft, status: "Sent" }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Sent status could not be saved.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Sent status could not be saved.");
        return;
      }
    }
    setSaved((items) => items.map((item) => item.id === id ? { ...item, status: "Sent", sentAt: new Date().toISOString() } : item));
    setNotice("Marked as manually sent. LeadHunt did not send the message; confirm it was sent in the channel first.");
  }

  function openGmailCompose(draft: SavedDraft) {
    if (draft.channel !== "Email") {
      setNotice("Gmail compose is available for Email drafts only.");
      return;
    }
    const recipient = prospects.find((item) => item.id === draft.prospectId)?.email.trim() || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      setNotice("Add a valid work email to this prospect before opening Gmail compose.");
      return;
    }
    const params = new URLSearchParams({ view: "cm", fs: "1", to: recipient, su: draft.subject, body: draft.message });
    window.open("https://mail.google.com/mail/?" + params.toString(), "_blank", "noopener,noreferrer");
    setNotice("Gmail compose opened with the recipient, subject and draft. Review it in Gmail and press Send yourself; LeadHunt has not sent anything.");
  }

  async function saveToGmail(draft: SavedDraft) {
    if (draft.channel !== "Email" || draft.status !== "Approved") {
      setNotice("Only approved Email drafts can be saved to Gmail.");
      return;
    }
    const recipient = prospects.find((item) => item.id === draft.prospectId)?.email.trim() || "";
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(recipient)) {
      setNotice("Add a valid recipient email to this prospect first.");
      return;
    }
    if (!cloudToken) {
      setNotice("Connect the secure LeadHunt workspace first.");
      return;
    }
    setSavingGmailDraftId(draft.id);
    try {
      const response = await fetch("/api/gmail/drafts", {
        method: "POST",
        headers: { Authorization: "Bearer " + cloudToken, "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true, to: recipient, subject: draft.subject, message: draft.message }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gmail draft could not be saved.");
      setNotice("Saved to your Gmail Drafts folder. LeadHunt did not send the email.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save the Gmail draft.");
    } finally {
      setSavingGmailDraftId(null);
    }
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
      <GmailConnection cloudToken={cloudToken} />
      <div className="outreach-form-grid">
        <label>Researched prospect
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
        <div className="outreach-actions"><button type="button" className="btn btn-primary" onClick={saveDraft} disabled={!editingDraftId && saved.length >= 10}>{editingDraftId ? "Save changes" : "Save for review"}</button>{editingDraftId && <button type="button" className="btn btn-outline btn-small" onClick={() => { setEditingDraftId(null); setMessage(""); setSubject(""); }}>Cancel edit</button>}<button type="button" className="btn btn-outline btn-small" onClick={() => copyMessage(message)}>Copy message</button></div>
      </div>}
      <p className="outreach-notice" role="status">{notice}</p>
      {saved.length > 0 && <div className="saved-outreach-list">
        <div className="saved-outreach-toolbar"><h3>Saved drafts</h3><button type="button" className="btn btn-small btn-outline" onClick={exportDrafts}>Export drafts CSV</button></div>
        {saved.map((draft) => <article className="saved-outreach-item" key={draft.id}>
          <div className="saved-outreach-head"><b>{draft.company}</b><span>{draft.channel}</span><span className={draft.status === "Sent" ? "draft-status sent" : draft.status === "Approved" ? "draft-status approved" : "draft-status"}>{draft.status === "Sent" ? "Sent manually" : draft.status}</span></div>
          {draft.subject && <b className="saved-outreach-subject">{draft.subject}</b>}
          <p>{draft.message}</p>
          <div className="outreach-actions"><button type="button" className="btn btn-small btn-outline" onClick={() => editDraft(draft)}>Edit</button><button type="button" className="btn btn-small btn-outline" onClick={() => copyMessage(draft.message)}>Copy</button>{draft.channel === "Email" && draft.status === "Approved" && <><button type="button" className="btn btn-small btn-primary" onClick={() => saveToGmail(draft)} disabled={savingGmailDraftId === draft.id}>{savingGmailDraftId === draft.id ? "Saving..." : "Save to Gmail Drafts"}</button><button type="button" className="btn btn-small btn-outline" onClick={() => openGmailCompose(draft)}>Open Gmail compose</button></>}{draft.status === "Approved" && <button type="button" className="btn btn-small btn-approve" onClick={() => markSentManually(draft.id)}>Mark sent manually</button>}{draft.status === "Needs review" && <button type="button" className="btn btn-small btn-approve" onClick={() => approve(draft.id)}>Mark approved</button>}<button type="button" className="btn btn-small btn-outline" onClick={() => deleteDraft(draft.id)}>Delete</button></div>
        </article>)}
      </div>}
      <div className="approval-safety">Storage: drafts sync to your token-protected Neon workspace when cloud sync is connected; a browser copy is also retained. “Mark approved” is a review record; after you actually send a message yourself, use “Mark sent manually” to update the tracker. That button does not send anything. “Open in Gmail” is available only after an Email draft is marked Approved and opens a prefilled Gmail compose window; you must review and press Send in Gmail yourself. The connected Gmail option saves an approved email to your Gmail Drafts folder only; it never sends. The compose handoff remains available as a manual alternative. WhatsApp and Instagram outreach must follow opt-in and platform rules; LinkedIn outreach must follow LinkedIn terms. Verify every claim and recipient before use.</div>
    </section>
  );
}
