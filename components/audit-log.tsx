"use client";
import { useState } from "react";
import { fmtTime, today } from "@/lib/dates";
import { toCSV } from "@/lib/store";
import { Button, download, Empty, Field, inputCls, Panel, Ready } from "./ui";
export function AuditLog() {
  const [q, setQ] = useState(""), [role, setRole] = useState(""), [action, setAction] = useState("");
  return <Ready>{(s) => { const w = q.toLowerCase().trim(), rows = s.audit.filter((e) => (!role || e.role === role) && (!action || e.action === action) && (!w || `${e.actor} ${e.action} ${e.entityId} ${e.why} ${e.before} ${e.after}`.toLowerCase().includes(w)));
    return <Panel title={`${rows.length} of ${s.audit.length} events`} note="Newest first. Sample events come with the demo data. Yours are added as you work." action={<div className="flex gap-2"><Button disabled={!rows.length} onClick={() => download(`bellready-log-${today()}.csv`, toCSV(rows.map((e) => ({ ...e }))), "text/csv;charset=utf-8")}>Export CSV</Button><Button kind="plain" disabled={!rows.length} onClick={() => download(`bellready-log-${today()}.json`, JSON.stringify(rows, null, 2), "application/json")}>Export JSON</Button></div>}>
      <div className="mb-5 grid gap-4 sm:grid-cols-3"><Field label="Search the log">{(i) => <input id={i} type="search" maxLength={100} className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} />}</Field><Field label="Role">{(i) => <select id={i} className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}><option value="">Everyone</option>{["coordinator", "substitute", "admin"].map((r) => <option key={r}>{r}</option>)}</select>}</Field><Field label="Action">{(i) => <select id={i} className={inputCls} value={action} onChange={(e) => setAction(e.target.value)}><option value="">Any action</option>{[...new Set(s.audit.map((e) => e.action))].sort().map((a) => <option key={a}>{a}</option>)}</select>}</Field></div>
      {!rows.length && <Empty>{s.audit.length ? "No events match. Clear a filter to see more." : "The log is empty. Your next action will appear here."}</Empty>}
      <ol className="divide-y divide-rule">{rows.slice(0, 150).map((e) => <li key={e.id} className="grid gap-x-5 gap-y-1 py-3 md:grid-cols-[11rem_1fr_1fr]"><div><time dateTime={e.at} className="block text-sm text-soft">{fmtTime(e.at)}</time><strong>{e.actor}</strong><span className="block text-sm text-soft">{e.role}</span></div><div><strong>{e.action}</strong> <span className="text-soft">{e.entityId}</span><p>Why: {e.why}</p></div><div className="min-w-0 break-words text-sm"><p><span className="text-soft">Before:</span> {e.before}</p><p><span className="text-soft">After:</span> {e.after}</p></div></li>)}</ol>{rows.length > 150 && <p>Showing the newest 150. The export has all of them.</p>}
    </Panel>; }}</Ready>;
}
