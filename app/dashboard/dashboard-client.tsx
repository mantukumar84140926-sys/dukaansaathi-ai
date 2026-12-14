"use client";

import Link from "next/link";
import { useState } from "react";

const initialDrafts = [
  { id: 1, company: "Northstar Supply Co.", type: "Email draft", text: "Hi there, I came across Northstar Supply and thought our inventory platform may help your team simplify supplier discovery and keep purchasing organized.", initials: "N", color: "blue" },
  { id: 2, company: "Evergreen Retail Group", type: "Email draft", text: "Hello, I noticed Evergreen Retail is expanding its product range. We help retail teams coordinate stock and supplier updates in one place.", initials: "E", color: "green" },
];

export default function DashboardClient() {
  const [drafts, setDrafts] = useState(initialDrafts);
  const [notice, setNotice] = useState("Demo workspace · Connect your account to activate real data.");
  const [url, setUrl] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function markReviewed(id: number) {
    setDrafts((items) => items.filter((item) => item.id !== id));
    setNotice("Draft marked as reviewed in this demo. No message was sent.");
  }

  function analyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!url.trim()) return;
    setSubmitted(true);
    setNotice("Website saved in this demo. Real website analysis will be enabled after backend setup.");
  }

  return (
    <main className="dashboard-shell">
      <aside className="sidebar">
        <Link className="brand side-brand" href="/"><span className="brand-mark">BH</span><span>buyer<span className="brand-accent">hunter</span></span></Link>
        <div className="workspace-label">WORKSPACE</div>
        <Link className="side-link active" href="/dashboard"><span>▦</span> Overview</Link>
        <a className="side-link" href="#leads"><span>◎</span> Prospects <small>20</small></a>
        <a className="side-link" href="#approvals"><span>✉</span> Approvals <small>{drafts.length}</small></a>
        <a className="side-link" href="#website"><span>⌘</span> Business profile</a>
        <div className="sidebar-bottom"><div className="free-card"><span className="free-spark">✳</span><b>Free forever</b><p>Your starter workspace is active.</p><div className="usage-row"><span>Prospects</span><b>0 / 20</b></div><div className="usage-track"><i style={{ width: "0%" }} /></div><div className="usage-row"><span>AI drafts</span><b>0 / 10</b></div><div className="usage-track"><i style={{ width: "0%" }} /></div><Link href="/#pricing">Compare plans →</Link></div><div className="user-mini"><div className="user-avatar">U</div><div><b>Your workspace</b><small>Free plan</small></div><span>•••</span></div></div>
      </aside>

      <section className="dashboard-main">
        <header className="dash-topbar"><div><span className="crumb">Workspace</span><span className="crumb-sep">/</span><b>Overview</b></div><div className="top-actions"><span className="status-chip"><i /> Demo mode</span><button type="button" className="help-button" onClick={() => setNotice("Help center and support will be available at launch.")}>? Help</button></div></header>
        <div className="dash-content">
          <div className="welcome-row"><div><div className="eyebrow">MONDAY, YOUR NEXT MOVE STARTS HERE</div><h1>Good to have you here.</h1><p>Build a focused pipeline, one thoughtful conversation at a time.</p></div><span className="welcome-mark">✳</span></div>
          <div className="notice-bar"><span>ⓘ</span>{notice}</div>
          <div className="stat-grid"><div className="stat-card"><span>Potential prospects</span><strong>0 <small>/ 20</small></strong><div className="stat-foot">Your monthly free allowance</div></div><div className="stat-card"><span>AI message drafts</span><strong>0 <small>/ 10</small></strong><div className="stat-foot">Drafts available this month</div></div><div className="stat-card"><span>Awaiting approval</span><strong>{drafts.length}</strong><div className="stat-foot">Demo drafts for preview</div></div><div className="stat-card"><span>Messages sent</span><strong>0</strong><div className="stat-foot">Nothing sends without approval</div></div></div>

          <div className="dash-grid">
            <section className="panel website-panel" id="website"><div className="panel-title"><div><span className="panel-icon">⌘</span><div><h2>Start with your website</h2><p>Tell us where to learn about your business.</p></div></div><span className="step-pill">STEP 01</span></div><form className="website-form" onSubmit={analyze}><label htmlFor="business-url">Business website URL</label><div className="url-input"><span>↗</span><input id="business-url" type="url" placeholder="https://yourbusiness.com" value={url} onChange={(e) => setUrl(e.target.value)} required /><button type="submit">Save website →</button></div><small>We’ll ask you to review the business profile before using it.</small>{submitted && <div className="inline-success">✓ Website saved in demo mode: {url}</div>}</form></section>
            <section className="panel setup-panel"><div className="panel-title"><div><span className="panel-icon purple">✦</span><div><h2>Your next steps</h2><p>A simple path to your first campaign.</p></div></div></div><div className="check-list"><div><span className="check-empty">1</span><div><b>Add your business website</b><small>Help AI understand what you offer.</small></div><span className="todo-tag">START HERE</span></div><div><span className="check-empty">2</span><div><b>Define your ideal customer</b><small>Choose the people you want to reach.</small></div></div><div><span className="check-empty">3</span><div><b>Review your first prospects</b><small>Check relevance before outreach.</small></div></div></div></section>
          </div>

          <section className="panel approvals-panel" id="approvals"><div className="panel-title approval-title"><div><span className="panel-icon amber">✉</span><div><h2>Message approval queue</h2><p>Review each draft before it can be sent.</p></div></div><span className="count-pill">{drafts.length} drafts</span></div>{drafts.length ? <div className="draft-list">{drafts.map((draft) => <article className="draft-row" key={draft.id}><div className={"company-avatar " + draft.color}>{draft.initials}</div><div className="draft-body"><div className="draft-meta"><b>{draft.company}</b><span>{draft.type}</span></div><p>{draft.text}</p><small>AI-generated preview · Verify details before use</small></div><div className="draft-buttons"><button type="button" className="btn btn-small btn-outline" onClick={() => markReviewed(draft.id)}>Mark reviewed</button><button type="button" className="btn btn-small btn-approve" onClick={() => setNotice("Approval is a preview only. Connect an authorized sending channel before any real message can be sent.")}>Review & approve</button></div></article>)}</div> : <div className="empty-queue"><span>✓</span><b>You’re all caught up.</b><p>No drafts are waiting for review.</p></div>}<div className="approval-safety">🔒 Approval buttons are preview-only. No outbound messages are enabled in this demo.</div></section>

          <section className="panel prospects-panel" id="leads"><div className="panel-title"><div><span className="panel-icon green">◎</span><div><h2>Prospect pipeline</h2><p>Your reviewed opportunities will appear here.</p></div></div><span className="step-pill">COMING NEXT</span></div><div className="pipeline"><div><span>New</span><strong>0</strong></div><div><span>Qualified</span><strong>0</strong></div><div><span>Contacted</span><strong>0</strong></div><div><span>In conversation</span><strong>0</strong></div></div></section>
          <footer className="dash-footer">AI Buyer Hunter · Free forever means free forever. <Link href="/">Back to website ↗</Link></footer>
        </div>
      </section>
    </main>
  );
}