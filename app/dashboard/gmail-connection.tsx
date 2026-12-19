"use client";

import { useEffect, useState } from "react";

export default function GmailConnection({ cloudToken }: { cloudToken: string }) {
  const [connected, setConnected] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Gmail is not connected.");

  useEffect(() => {
    if (!cloudToken) return;
    let active = true;
    fetch("/api/gmail/status", { headers: { Authorization: "Bearer " + cloudToken } }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not check Gmail.");
      if (active) {
        setConnected(Boolean(data.connected));
        setEmail(typeof data.email === "string" ? data.email : "");
        setMessage(data.connected ? "Gmail connected. LeadHunt can save approved drafts; it cannot send mail." : "Connect Gmail to save approved drafts directly to your Gmail Drafts folder.");
      }
    }).catch((error) => { if (active) setMessage(error instanceof Error ? error.message : "Gmail status unavailable."); });
    return () => { active = false; };
  }, [cloudToken]);

  async function connect() {
    setBusy(true);
    setMessage("Starting secure Google authorization...");
    try {
      const response = await fetch("/api/gmail/connect", { method: "POST", headers: { Authorization: "Bearer " + cloudToken } });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") throw new Error(data.error || "Could not start Gmail connection.");
      window.location.assign(data.url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gmail connection failed.");
      setBusy(false);
    }
  }
  async function disconnect() {
    if (!window.confirm("Disconnect Gmail from this LeadHunt workspace?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/gmail/disconnect", { method: "POST", headers: { Authorization: "Bearer " + cloudToken } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not disconnect Gmail.");
      setConnected(false); setEmail(""); setMessage("Gmail disconnected. Existing drafts in your Gmail account are not deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not disconnect Gmail.");
    } finally { setBusy(false); }
  }
  return <div className="gmail-connection">
    <div><b>Gmail connection</b><p>{message}</p>{connected && <small>Connected account: {email}</small>}</div>
    {connected
      ? <button type="button" className="btn btn-small btn-outline" onClick={disconnect} disabled={busy}>Disconnect</button>
      : <button type="button" className="btn btn-small btn-primary" onClick={connect} disabled={busy || !cloudToken}>{busy ? "Please wait..." : "Connect Gmail"}</button>}
  </div>;
}
