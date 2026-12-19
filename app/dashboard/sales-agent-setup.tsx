"use client";
import { useEffect, useState, type FormEvent } from "react";
type SalesProfile = { business:string; offer:string; idealCustomer:string; proof:string; priceFrom:string; discountLimit:string; mode:"Approval"|"Assisted"|"Autopilot" };
const KEY="leadhunt-sales-agent-profile-v1";
const EMPTY:SalesProfile={business:"",offer:"",idealCustomer:"",proof:"",priceFrom:"",discountLimit:"0",mode:"Approval"};
export default function SalesAgentSetup({ cloudToken }: { cloudToken: string }){
 const [profile,setProfile]=useState<SalesProfile>(EMPTY); const [saved,setSaved]=useState(false); const [saving,setSaving]=useState(false); const [syncMessage,setSyncMessage]=useState("Waiting for cloud workspace..."); const [customerName,setCustomerName]=useState(""); const [customerMessage,setCustomerMessage]=useState(""); const [channel,setChannel]=useState("Email"); const [replyDraft,setReplyDraft]=useState(""); const [replyBusy,setReplyBusy]=useState(false); const [replyError,setReplyError]=useState("");
 useEffect(()=>{try{const raw=localStorage.getItem(KEY);if(raw)setProfile({...EMPTY,...JSON.parse(raw) as Partial<SalesProfile>});}catch{/* Keep defaults. */}},[]);
 useEffect(()=>{if(!cloudToken)return;let active=true;(async()=>{try{const response=await fetch("/api/sales-profile",{headers:{Authorization:"Bearer "+cloudToken}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Cloud profile unavailable.");if(data.profile&&active){const loaded={...EMPTY,...data.profile};setProfile(loaded);localStorage.setItem(KEY,JSON.stringify(loaded));}if(active)setSyncMessage("Cloud profile connected.");}catch{if(active)setSyncMessage("Cloud profile could not be loaded; local copy is available.");}})();return()=>{active=false;};},[cloudToken]);
 async function generateReply(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!cloudToken){setReplyError("Connect the cloud workspace before generating a reply.");return;}setReplyBusy(true);setReplyError("");setReplyDraft("");try{const response=await fetch("/api/sales-agent/reply",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+cloudToken},body:JSON.stringify({customerName,customerMessage,channel})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not generate a reply.");setReplyDraft(data.draft||"");}catch(error){setReplyError(error instanceof Error?error.message:"Reply generation failed.");}finally{setReplyBusy(false);}}
 function update(field:keyof SalesProfile,value:string){setProfile(current=>({...current,[field]:value}));setSaved(false);}
 async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();setSaving(true);setSaved(false);try{localStorage.setItem(KEY,JSON.stringify(profile));if(cloudToken){const response=await fetch("/api/sales-profile",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+cloudToken},body:JSON.stringify(profile)});const data=await response.json();if(!response.ok)throw new Error(data.error||"Cloud save failed.");setSyncMessage("Saved and synced to your cloud workspace.");}else{setSyncMessage("Saved on this device. Cloud workspace is not connected.");}setSaved(true);}catch(error){setSyncMessage(error instanceof Error?error.message:"Cloud sync failed; local copy remains saved.");setSaved(true);}finally{setSaving(false);}}
 return <section className="panel sales-agent-panel" id="sales-agent">
  <div className="panel-title"><div><span className="panel-icon purple">✦</span><div><h2>AI Sales Agent setup</h2><p>Teach LeadHunt what you sell, who you serve and what it may offer.</p></div></div><span className="todo-tag">FOUNDATION</span></div>
  <form className="sales-agent-form" onSubmit={save}>
   <label>Business name<input value={profile.business} onChange={e=>update("business",e.target.value)} placeholder="Your company or brand" maxLength={120}/></label>
   <label>What do you sell, and what result do customers get?<textarea value={profile.offer} onChange={e=>update("offer",e.target.value)} placeholder="Describe services, deliverables and customer benefits." maxLength={2000} rows={3}/></label>
   <label>Who is your ideal customer?<textarea value={profile.idealCustomer} onChange={e=>update("idealCustomer",e.target.value)} placeholder="Industry, company size, location, decision-maker and typical need." maxLength={1200} rows={2}/></label>
   <label>Proof, guarantees or FAQs the agent may mention<textarea value={profile.proof} onChange={e=>update("proof",e.target.value)} placeholder="Only add claims you can substantiate." maxLength={1200} rows={2}/></label>
   <div className="sales-agent-grid"><label>Minimum price (optional)<input inputMode="decimal" value={profile.priceFrom} onChange={e=>update("priceFrom",e.target.value)} placeholder="e.g. 500" maxLength={30}/></label><label>Maximum discount (%)<input type="number" min="0" max="100" value={profile.discountLimit} onChange={e=>update("discountLimit",e.target.value)}/></label></div>
   <label>Agent autonomy<select value={profile.mode} onChange={e=>update("mode",e.target.value as SalesProfile["mode"])}><option>Approval</option><option>Assisted</option><option>Autopilot</option></select></label>
   <p className="sales-agent-sync" role="status">{syncMessage}</p>
   <p className="sales-agent-safety">Safety default: this profile saves instructions in this browser only. No customer messages are sent. Autonomous replies and deal closing still need connected AI, messaging/payment integrations and operating limits.</p>
   <div className="sales-agent-actions"><button className="btn btn-primary" type="submit" disabled={saving}>{saving?"Saving...":"Save sales profile"}</button>{saved&&<span role="status">Profile saved on this device.</span>}</div>
  </form>
  <section className="sales-agent-reply">
   <h3>Customer reply assistant</h3>
   <p>Paste a customer message and generate a suggested response using your saved business profile.</p>
   <form className="sales-agent-form" onSubmit={generateReply}>
    <label>Customer name (optional)<input value={customerName} onChange={e=>setCustomerName(e.target.value)} maxLength={120} placeholder="Customer name"/></label>
    <label>Channel<select value={channel} onChange={e=>setChannel(e.target.value)}><option>Email</option><option>Website chat</option><option>WhatsApp</option><option>LinkedIn</option><option>Instagram</option></select></label>
    <label>Customer message<textarea value={customerMessage} onChange={e=>setCustomerMessage(e.target.value)} rows={4} maxLength={5000} required placeholder="Paste the customer's question or message here."/></label>
    <div className="sales-agent-actions"><button className="btn btn-primary" type="submit" disabled={replyBusy||!customerMessage.trim()}>{replyBusy?"Generating...":"Generate reply draft"}</button></div>
   </form>
   {replyError&&<p className="sales-agent-error" role="alert">{replyError}</p>}
   {replyDraft&&<div className="sales-agent-draft"><label>Suggested reply — review before sending<textarea value={replyDraft} onChange={e=>setReplyDraft(e.target.value)} rows={7}/></label><button className="btn" type="button" onClick={()=>{void navigator.clipboard?.writeText(replyDraft);}}>Copy reply</button><p>Nothing is sent automatically. Check facts, price and commitments before sending.</p></div>}
  </section>
 </section>;
}