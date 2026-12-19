"use client";
import { useEffect, useState, type FormEvent } from "react";
type SalesProfile = { business:string; offer:string; idealCustomer:string; proof:string; priceFrom:string; discountLimit:string; mode:"Approval"|"Assisted"|"Autopilot" };
const KEY="leadhunt-sales-agent-profile-v1";
const EMPTY:SalesProfile={business:"",offer:"",idealCustomer:"",proof:"",priceFrom:"",discountLimit:"0",mode:"Approval"};
export default function SalesAgentSetup(){
 const [profile,setProfile]=useState<SalesProfile>(EMPTY); const [saved,setSaved]=useState(false);
 useEffect(()=>{try{const raw=localStorage.getItem(KEY);if(raw)setProfile({...EMPTY,...JSON.parse(raw) as Partial<SalesProfile>});}catch{/* Keep defaults. */}},[]);
 function update(field:keyof SalesProfile,value:string){setProfile(current=>({...current,[field]:value}));setSaved(false);}
 function save(event:FormEvent<HTMLFormElement>){event.preventDefault();try{localStorage.setItem(KEY,JSON.stringify(profile));setSaved(true);}catch{setSaved(false);}}
 return <section className="panel sales-agent-panel" id="sales-agent">
  <div className="panel-title"><div><span className="panel-icon purple">✦</span><div><h2>AI Sales Agent setup</h2><p>Teach LeadHunt what you sell, who you serve and what it may offer.</p></div></div><span className="todo-tag">FOUNDATION</span></div>
  <form className="sales-agent-form" onSubmit={save}>
   <label>Business name<input value={profile.business} onChange={e=>update("business",e.target.value)} placeholder="Your company or brand" maxLength={120}/></label>
   <label>What do you sell, and what result do customers get?<textarea value={profile.offer} onChange={e=>update("offer",e.target.value)} placeholder="Describe services, deliverables and customer benefits." maxLength={2000} rows={3}/></label>
   <label>Who is your ideal customer?<textarea value={profile.idealCustomer} onChange={e=>update("idealCustomer",e.target.value)} placeholder="Industry, company size, location, decision-maker and typical need." maxLength={1200} rows={2}/></label>
   <label>Proof, guarantees or FAQs the agent may mention<textarea value={profile.proof} onChange={e=>update("proof",e.target.value)} placeholder="Only add claims you can substantiate." maxLength={1200} rows={2}/></label>
   <div className="sales-agent-grid"><label>Minimum price (optional)<input inputMode="decimal" value={profile.priceFrom} onChange={e=>update("priceFrom",e.target.value)} placeholder="e.g. 500" maxLength={30}/></label><label>Maximum discount (%)<input type="number" min="0" max="100" value={profile.discountLimit} onChange={e=>update("discountLimit",e.target.value)}/></label></div>
   <label>Agent autonomy<select value={profile.mode} onChange={e=>update("mode",e.target.value as SalesProfile["mode"])}><option>Approval</option><option>Assisted</option><option>Autopilot</option></select></label>
   <p className="sales-agent-safety">Safety default: this profile saves instructions in this browser only. No customer messages are sent. Autonomous replies and deal closing still need connected AI, messaging/payment integrations and operating limits.</p>
   <div className="sales-agent-actions"><button className="btn btn-primary" type="submit">Save sales profile</button>{saved&&<span role="status">Profile saved on this device.</span>}</div>
  </form>
 </section>;
}