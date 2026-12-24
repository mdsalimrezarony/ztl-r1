"use client";
import { useMemo, useState } from "react";
import type { Draft, PrefItem, PrefKind, RequestFields, State } from "@/lib/types";
import { frontOffice, gradeLabel, isUsable, SKILLS, SUBJECTS } from "@/lib/agents";
import { addDays, fmt, fmtTime, parse, schoolDay, span, today } from "@/lib/dates";
import { KNOWLEDGE } from "@/lib/knowledge";
import { alerts, createDraft, deletePref, label, me, outlook, PURPOSES, requestRows, savePref, schoolOf, setMemory, setRoutines, subName, titleOf, toCSV, togglePreferredSchool, togglePreferredSub, toggleUnavailable, updateDraft } from "@/lib/store";
import { useStore } from "./store-provider";
import { Badge, Button, download, Empty, Field, inputCls, Panel, Simulated } from "./ui";
import { FieldsForm, OptionList, RequestDetail } from "./request";

export function Requests({ s, only }: { s: State; only?: string[] }) {
  const u = me(s), [open, setOpen] = useState(""), [status, setStatus] = useState("");
  const list = s.requests.filter((r) => (u.role === "substitute" ? r.subId === u.subId && ["approved", "confirmed", "completed"].includes(r.status) : true) && (!only || only.includes(r.status)) && (!status || r.status === status));
  const sorted = only ? [...list].sort((a, b) => Number(schoolOf(s, b.schoolId).highNeed) - Number(schoolOf(s, a.schoolId).highNeed) || (a.fields.date ?? "").localeCompare(b.fields.date ?? "")) : list;
  return <div>
    {!only && <div className="mb-4 max-w-xs"><Field label="Status">{(id) => <select id={id} className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{(u.role === "substitute" ? ["approved", "confirmed", "completed"] : ["needs_info", "no_match", "pending_approval", "approved", "confirmed", "completed", "rejected", "cancelled"]).map((x) => <option key={x} value={x}>{label(x)}</option>)}</select>}</Field></div>}
    {!sorted.length && <Empty>{only ? "The queue is clear. New requests from schools appear here." : u.role === "substitute" ? "No offers yet. When the district approves you for a class, it appears here." : "No requests here. Choose another status, or request cover."}</Empty>}
    <ul className="space-y-3">{sorted.map((r) => <li key={r.id} className="rounded-md border border-rule bg-white"><button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? "" : r.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-4 text-left hover:bg-wash"><span className="font-slab text-lg font-bold text-ink">{titleOf(r)}</span><Badge s={r.status} />{only && schoolOf(s, r.schoolId).highNeed && <Badge s="medium" text="High-need school" />}<span className="text-soft">{schoolOf(s, r.schoolId).name}, {r.fields.date ? fmt(r.fields.date, s.lang) : "no date yet"}{r.subId && `, ${subName(s, r.subId)}`}</span><span className="ml-auto text-sm text-soft">{r.id}</span></button>{open === r.id && <div className="border-t border-rule p-4"><RequestDetail id={r.id} /></div>}</li>)}</ul>
  </div>;
}

export function CalendarView({ s }: { s: State }) {
  const u = me(s), [offset, setOffset] = useState(0), [open, setOpen] = useState(""); const base = schoolDay(today(), 0), mon = addDays(base, 1 - parse(base).getDay() + offset * 7);
  const days = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11].map((n) => addDays(mon, n)), sub = s.subs.find((x) => x.id === u.subId);
  const list = s.requests.filter((r) => r.fields.date && !["rejected", "cancelled"].includes(r.status) && (!sub || (r.subId === sub.id && r.status !== "pending_approval")));
  return <Panel title={`${fmt(days[0], s.lang)} to ${fmt(days[9], s.lang)}`} note={sub ? "Your jobs. Mark days you can't work, and you won't be offered those dates." : "Every open and covered class, by day."} action={<div className="flex gap-2"><Button kind="plain" onClick={() => setOffset(offset - 1)}>Earlier</Button><Button kind="plain" onClick={() => setOffset(0)}>Today</Button><Button kind="plain" onClick={() => setOffset(offset + 1)}>Later</Button></div>}>
    <ol className="grid gap-2 sm:grid-cols-5">{days.map((d) => <li key={d} className={`min-h-28 rounded-md border p-2 ${d === today() ? "border-2 border-ink bg-wash" : "border-rule"}`}><p className="mb-1 text-sm font-semibold">{fmt(d, s.lang)}{d === today() && ", today"}</p>{list.filter((r) => span(r.fields.date!, r.fields.days).includes(d)).map((r) => <button type="button" key={r.id} aria-pressed={open === r.id} onClick={() => setOpen(r.id)} className="mb-1.5 block w-full rounded border border-rule bg-white p-1.5 text-left text-sm hover:border-ink"><span className="block font-semibold">{titleOf(r)}</span><span className="block text-soft">{r.subId ? subName(s, r.subId) : "No one yet"}</span><Badge s={r.status} /></button>)}{sub && d >= today() && <Avail d={d} off={sub.unavailable.includes(d)} />}</li>)}</ol>
    {open && s.requests.some((r) => r.id === open) && <div className="mt-5 border-t border-rule pt-5"><RequestDetail key={open} id={open} /></div>}
  </Panel>;
}
function Avail({ d, off }: { d: string; off: boolean }) { const { run } = useStore(); return <button type="button" aria-pressed={off} className={`text-sm underline ${off ? "font-semibold text-stop" : "text-ink"}`} onClick={() => run((x) => toggleUnavailable(x, d))}>{off ? "Unavailable. Make available" : "Mark unavailable"}</button>; }

interface Hit { id: string; type: string; title: string; detail: string; status: string; hay: string }
export function SearchView({ s }: { s: State }) {
  const [q, setQ] = useState(""), [type, setType] = useState(""), [status, setStatus] = useState(""), [open, setOpen] = useState(""); const admin = me(s).role === "admin", sub = me(s).role === "substitute";
  const all = useMemo<Hit[]>(() => {
    const h = (id: string, type: string, title: string, detail: string, status: string, extra = "") => ({ id, type, title, detail, status, hay: `${id} ${type} ${title} ${detail} ${label(status)} ${extra}`.toLowerCase() });
    return [
      ...(sub ? [] : s.requests.map((r) => h(r.id, "Request", titleOf(r), `${schoolOf(s, r.schoolId).name}, ${r.fields.date ? parse(r.fields.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "no date"}, ${r.subId ? subName(s, r.subId) : "nobody assigned"}`, r.status, `${r.text} ${r.fields.needs.join(" ")}`))),
      ...(sub ? [] : s.subs.map((x) => h(x.id, "Substitute", x.name, `${x.subjects.join(", ")}, grades ${x.gradeMin === 0 ? "K" : x.gradeMin} to ${x.gradeMax}, ${x.zone} zone${x.skills.length ? `, ${x.skills.join(", ")}` : ""}`, x.credentials.find((c) => c.status !== "verified")?.status ?? "verified", Array.from({ length: x.gradeMax - x.gradeMin + 1 }, (_, i) => `grade ${x.gradeMin + i}`).join(" ")))),
      ...s.schools.map((x) => h(x.id, "School", x.name, `${x.zone} zone, starts ${x.startTime}. ${x.routines}`, x.highNeed ? "high need" : "standard")),
      ...s.districts.map((x) => h(x.id, "District", x.name, `${x.steps.filter((y) => y.done).length} of ${x.steps.length} onboarding steps`, x.status)),
      ...(admin ? s.pay.map((p) => h(p.id, "Pay record", subName(s, p.subId), `${p.hours} hours, $${p.amount.toFixed(2)}, ${p.requestId}`, p.status, p.reason)) : []),
      ...KNOWLEDGE.map((x) => h(x.id, "Knowledge", x.title, x.body, x.category, x.tags.join(" "))),
    ];
  }, [s, admin, sub]);
  const words = q.toLowerCase().split(/[\s,]+/).filter((w) => w && !["a", "the", "in", "for", "on", "who", "can", "with", "and", "teach", "teaches"].includes(w));
  const ofType = all.filter((x) => !type || x.type === type), hits = ofType.filter((x) => (!status || x.status === status) && words.every((w) => /^\d+$/.test(w) ? new RegExp(`\\b${w}\\b`).test(x.hay) : x.hay.includes(w)));
  return <Panel title="Search every record" note="Use everyday words, such as “math grade 8 verified” or “Tuesday waiting”.">
    <div className="mb-4 grid gap-4 sm:grid-cols-3"><Field label="Search">{(id) => <input id={id} type="search" maxLength={100} className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} />}</Field><Field label="Type">{(id) => <select id={id} className={inputCls} value={type} onChange={(e) => { setType(e.target.value); setStatus(""); }}><option value="">All types</option>{[...new Set(all.map((x) => x.type))].map((x) => <option key={x}>{x}</option>)}</select>}</Field><Field label="Status or category">{(id) => <select id={id} className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any</option>{[...new Set(ofType.map((x) => x.status))].sort().map((x) => <option key={x} value={x}>{label(x)}</option>)}</select>}</Field></div>
    <p aria-live="polite" className="mb-2 text-soft">{hits.length} of {all.length} records</p>
    {!hits.length && <Empty>Nothing matches. Use fewer words, or set both filters back to all.</Empty>}
    <ul className="divide-y divide-rule">{hits.slice(0, 40).map((x) => <li key={x.type + x.id} className="py-3"><div className="flex flex-wrap items-center gap-x-3"><strong>{x.title}</strong><span className="text-sm text-soft">{x.type} {x.id}</span><Badge s={x.status} />{x.type === "Request" && <button type="button" aria-expanded={open === x.id} className="ml-auto text-ink underline" onClick={() => setOpen(open === x.id ? "" : x.id)}>{open === x.id ? "Close" : "Open"}</button>}</div><p className="text-soft">{x.detail}</p>{open === x.id && <div className="mt-3"><RequestDetail id={x.id} /></div>}</li>)}</ul>{hits.length > 40 && <p className="text-soft">Showing the first 40. Add a word to narrow this down.</p>}
  </Panel>;
}

export function Messages({ s }: { s: State }) {
  const { run } = useStore(); const list = s.requests.filter((r) => !["rejected", "cancelled"].includes(r.status)); const [req, setReq] = useState(list[0]?.id ?? ""), [purpose, setPurpose] = useState(PURPOSES[0]);
  if (me(s).role === "substitute") return <Empty>Schools and the district write messages. Ones sent to you arrive in Notifications.</Empty>;
  return <div className="space-y-5"><Panel title="Draft a message" note="The assistant writes a first version. You approve it before it can be sent." action={<Simulated />}>{list.length ? <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]"><Field label="About">{(id) => <select id={id} className={inputCls} value={req} onChange={(e) => setReq(e.target.value)}>{list.map((r) => <option key={r.id} value={r.id}>{r.id}, {titleOf(r)}</option>)}</select>}</Field><Field label="Purpose">{(id) => <select id={id} className={inputCls} value={purpose} onChange={(e) => setPurpose(e.target.value)}>{PURPOSES.map((p) => <option key={p}>{p}</option>)}</select>}</Field><Button onClick={() => run((x) => createDraft(x, req, purpose))}>Write draft</Button></div> : <Empty>Request cover first, then you can write about it.</Empty>}</Panel>
    {!s.drafts.length && <Empty>No messages yet.</Empty>}{s.drafts.map((d) => <DraftCard key={d.id + d.updatedAt} d={d} />)}</div>;
}
function DraftCard({ d }: { d: Draft }) {
  const { run } = useStore(); const [body, setBody] = useState(d.body); const live = d.status === "draft";
  return <Panel><div className="mb-3 flex flex-wrap items-center gap-3"><h3 className="text-xl">{d.purpose}</h3><Badge s={d.status} /><span className="text-soft">To {d.to}, about {d.requestId}</span></div>{live ? <Field label="Message">{(id) => <textarea id={id} rows={7} maxLength={2000} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)} />}</Field> : <p className="whitespace-pre-line rounded bg-wash p-3">{d.body}</p>}<div className="mt-3 flex flex-wrap gap-3">{live && <><Button onClick={() => run((s) => updateDraft(s, d.id, "approved", body))}>Approve draft</Button><Button kind="plain" onClick={() => run((s) => updateDraft(s, d.id, "draft", body))}>Save changes</Button></>}{d.status === "approved" && <><Button onClick={() => run((s) => updateDraft(s, d.id, "sent"))}>Send (simulated)</Button><Button kind="plain" onClick={() => run((s) => updateDraft(s, d.id, "draft"))}>Edit again</Button></>}{(live || d.status === "approved") && <Button kind="stop" onClick={() => run((s) => updateDraft(s, d.id, "discarded"))}>Discard</Button>}</div></Panel>;
}

export function AlertsView({ s }: { s: State }) {
  const list = alerts(s);
  if (me(s).role === "substitute") return <Empty>Alerts are for schools and the district.</Empty>;
  return <Panel title={`${list.length} thing${list.length === 1 ? "" : "s"} to look at`} note="Checked against the current records each time you open this page.">{!list.length && <Empty>No risks found right now.</Empty>}<ul className="divide-y divide-rule">{list.map((a) => <li key={a.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 py-3"><Badge s={a.level} text={a.level === "high" ? "Urgent" : "Check"} /><div className="min-w-0 flex-1 basis-64"><strong>{a.title}</strong><p className="text-soft">Why: {a.why}</p></div><a className="text-ink underline" href={a.href}>Open the record</a></li>)}</ul></Panel>;
}

const FACTORS = [["subject", "Subject"], ["grade", "Grade"], ["distance", "Distance"], ["reliability", "Reliability"], ["needs", "Class needs"], ["fit", "Classroom preferences"]] as const;
export function WhatIf({ s }: { s: State }) {
  const start: RequestFields = { subject: "Science", grade: 7, date: schoolDay(today(), 8), days: 1, period: "full", needs: ["Spanish-speaking"], reason: "Leave" };
  const [f, setF] = useState(start), [w, setW] = useState(s.rules.weights), [school, setSchool] = useState("SCH-01"); const sc = schoolOf(s, school);
  const calc = (fields: RequestFields, weights = s.rules.weights, sch = schoolOf(s, "SCH-01")) => frontOffice({ text: "what-if", fields, school: sch, subs: s.subs, requests: s.requests, rules: { ...s.rules, weights }, today: today() });
  const valid = Number.isInteger(f.days) && f.days >= 1 && f.days <= 90, a = calc(start), b = valid ? calc(f, w, sc) : null; const top = (o: typeof a | null) => o?.options.find((x) => isUsable(x, s.rules)); const ta = top(a), tb = top(b);
  return <Panel title="Change one thing and watch the suggestion" note="Nothing here is saved. It uses the same scoring as real requests, without anyone's memory." action={<Simulated />}>
    <div className="space-y-5"><Field label="School">{(id) => <select id={id} className={`${inputCls} max-w-xs`} value={school} onChange={(e) => setSchool(e.target.value)}>{s.schools.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</Field><FieldsForm value={f} onChange={setF} />
      <fieldset><legend className="mb-2 font-semibold">How much each factor counts</legend><div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">{FACTORS.map(([k, l]) => <label key={k} className="block">{l}: <strong>{w[k]}</strong><input type="range" min={0} max={60} value={w[k]} onChange={(e) => setW({ ...w, [k]: Number(e.target.value) })} className="w-full accent-[#1b2d70]" /></label>)}</div></fieldset>
      <Button kind="plain" onClick={() => { setF(start); setW(s.rules.weights); setSchool("SCH-01"); }}>Back to the starting case</Button>
      <div aria-live="polite" className="rounded-md bg-wash p-4 text-lg">Starting case (Science, {gradeLabel(7)}, Larkspur Middle): <strong>{ta ? `${subName(s, ta.subId)}, ${ta.score}` : "no match"}</strong>. With your changes: <strong>{tb ? `${subName(s, tb.subId)}, ${tb.score}` : "no match"}</strong>. {ta?.subId === tb?.subId ? "The suggestion stays the same." : "The suggestion changes."}</div>
      {b?.notSure && <p className="rounded-md bg-[#ffefc2] p-3 font-semibold text-bus-deep">{b.notSure}</p>}{!valid && <p role="alert" className="font-semibold text-stop">Days must be a whole number from 1 to 90.</p>}
      {b && <OptionList state={s} options={b.options} selected={tb?.subId} name="whatif" />}</div>
  </Panel>;
}

const values = (s: State, k: PrefKind): [string, string][] => k === "substitute" ? s.subs.map((x) => [x.id, x.name]) : k === "zone" ? ["North", "Central", "South", "East"].map((z) => [z, `${z} zone`]) : SKILLS.map((x) => [x, x]);
export function MemoryView({ s }: { s: State }) {
  const { run } = useStore(); const p = s.preferences[s.currentUserId] ?? { enabled: true, items: [] }; const [kind, setKind] = useState<PrefKind>("skill"), [value, setValue] = useState(SKILLS[0]);
  return <Panel title={`What BellReady remembers for ${me(s).name}`} note="Memory adds up to 8 points to a match. It never hides anyone. Approved choices are remembered while memory is on." action={<Button kind="plain" aria-pressed={p.enabled} onClick={() => run((x) => setMemory(x, !p.enabled))}>{p.enabled ? "Turn memory off" : "Turn memory on"}</Button>}>
    {!p.items.length && <Empty>Nothing remembered yet. Add a preference below.</Empty>}
    <ul className="divide-y divide-rule">{p.items.map((x) => <PrefRow key={x.id} s={s} x={x} />)}</ul>
    <div className="mt-5 grid items-end gap-4 border-t border-rule pt-5 sm:grid-cols-[1fr_1fr_auto]"><Field label="Prefer a">{(id) => <select id={id} className={inputCls} value={kind} onChange={(e) => { const k = e.target.value as PrefKind; setKind(k); setValue(values(s, k)[0][0]); }}><option value="skill">Skill</option><option value="substitute">Substitute</option><option value="zone">Zone</option></select>}</Field><Field label="Value">{(id) => <select id={id} className={inputCls} value={value} onChange={(e) => setValue(e.target.value)}>{values(s, kind).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</Field><Button onClick={() => run((y) => savePref(y, { kind, value }))}>Add preference</Button></div>
    {p.items.length > 0 && <Button kind="stop" className="mt-5" onClick={() => { if (confirm("Delete everything BellReady remembers for this user?")) run((x) => deletePref(x)); }}>Delete all memory</Button>}
  </Panel>;
}
function PrefRow({ s, x }: { s: State; x: PrefItem }) { const { run } = useStore(); return <li className="flex flex-wrap items-center gap-3 py-3"><label className="flex flex-wrap items-center gap-2"><span className="w-24 capitalize">{x.kind}</span><select className="rounded-md border border-soft/50 bg-white px-2 py-1.5" value={x.value} onChange={(e) => run((y) => savePref(y, { ...x, value: e.target.value }))}>{values(s, x.kind).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label><span className="text-sm text-soft">{x.source === "learned" ? "Learned from an approval" : "You added this"}</span><label className="ml-auto flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#1b2d70]" checked={x.active} onChange={(e) => run((y) => savePref(y, { ...x, active: e.target.checked }))} />Use this</label><Button kind="stop" aria-label={`Delete preference ${x.value}`} onClick={() => run((y) => deletePref(y, x.id))}>Delete</Button></li>; }

export function Classroom({ s }: { s: State }) {
  const { run } = useStore(); const u = me(s), [id, setId] = useState(u.schoolId ?? s.schools[0].id), sc = schoolOf(s, id), sub = s.subs.find((x) => x.id === u.subId);
  if (sub) return <Panel title="Schools you prefer" note="When you and a school prefer each other, your match score rises."><ul className="space-y-2">{s.schools.map((x) => <li key={x.id}><label className="flex items-center gap-3"><input type="checkbox" className="size-4 accent-[#1b2d70]" checked={sub.preferredSchoolIds.includes(x.id)} onChange={() => run((y) => togglePreferredSchool(y, x.id))} />{x.name}<span className="text-soft">{x.zone} zone</span></label></li>)}</ul></Panel>;
  return <Panel title="How this school likes to work" note="Routines go on every pass. Preferred substitutes score higher."><div className="space-y-5"><Field label="School">{(i) => <select id={i} className={`${inputCls} max-w-sm`} value={id} onChange={(e) => setId(e.target.value)}>{s.schools.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</Field><Routines key={id + sc.routines} id={id} text={sc.routines} /><fieldset><legend className="mb-2 font-semibold">Preferred substitutes</legend><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{s.subs.map((x) => <label key={x.id} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#1b2d70]" checked={sc.preferredSubIds.includes(x.id)} onChange={() => run((y) => togglePreferredSub(y, id, x.id))} />{x.name}</label>)}</div></fieldset></div></Panel>;
}
function Routines({ id, text }: { id: string; text: string }) { const { run } = useStore(), [v, setV] = useState(text); return <div><Field label="Classroom routines">{(i) => <textarea id={i} rows={3} maxLength={400} className={inputCls} value={v} onChange={(e) => setV(e.target.value)} />}</Field><Button className="mt-2" disabled={v === text} onClick={() => run((s) => setRoutines(s, id, v))}>Save routines</Button></div>; }

export function Outlook({ s }: { s: State }) {
  const [subject, setSubject] = useState("Science"); const days = outlook(s, subject), thin = days.filter((d) => d.thin).length;
  return <Panel title="Who is free, day by day" note="Counts people who teach the subject, pass every check and have no booking. Use it to ask early on thin days."><div className="mb-4 max-w-xs"><Field label="Subject">{(id) => <select id={id} className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>{SUBJECTS.map((x) => <option key={x}>{x}</option>)}</select>}</Field></div>
    <p aria-live="polite" className="mb-3 text-lg">{thin ? `${thin} of the next 10 school days are thin for ${subject}.` : `Every one of the next 10 school days has cover to spare for ${subject}.`}</p>
    <ol className="grid gap-2 sm:grid-cols-5">{days.map((d) => <li key={d.date} className="rounded-md border border-rule p-3"><p className="font-semibold">{fmt(d.date, s.lang)}</p><p><span className="font-slab text-2xl font-bold text-ink">{d.free.length}</span> free, {d.open} open</p>{d.thin && <Badge s="medium" text="Thin" />}<p className="text-sm text-soft">{d.free.join(", ") || "Nobody passes every check"}</p></li>)}</ol></Panel>;
}

export function metrics(s: State) {
  const n = (x: string[]) => s.requests.filter((r) => x.includes(r.status)).length, covered = n(["confirmed", "completed"]), counted = s.requests.length - n(["cancelled", "rejected"]);
  const ok = s.approvals.filter((a) => a.decision === "approved"), waits = ok.map((a) => { const r = s.requests.find((x) => x.id === a.requestId); return r ? (new Date(a.at).getTime() - new Date(r.createdAt).getTime()) / 36e5 : 0; });
  return { covered, counted, fill: counted ? Math.round((covered / counted) * 100) : 0, wait: waits.length ? Math.round((waits.reduce((a, b) => a + b, 0) / waits.length) * 10) / 10 : 0, agree: ok.length ? Math.round((ok.filter((a) => !a.override).length / ok.length) * 100) : 0, cost: s.pay.reduce((a, p) => a + p.amount, 0), waiting: n(["pending_approval"]) };
}
export function Reports({ s }: { s: State }) {
  const m = metrics(s), day = today(), u = me(s); if (u.role === "substitute") return <Empty>Reports are for schools and the district. You can export your own data on the Your data page.</Empty>;
  const csv = (name: string, rows: Record<string, unknown>[]) => download(`bellready-${name}-${day}.csv`, toCSV(rows), "text/csv;charset=utf-8");
  return <Panel title="Cover report" note={`Made ${fmtTime(new Date().toISOString())} by ${u.name}. Fictional demo data.`} action={<div className="no-print flex flex-wrap gap-2"><Button onClick={() => window.print()}>Print report</Button><Button kind="plain" disabled={!s.requests.length} onClick={() => csv("requests", requestRows(s))}>Requests CSV</Button>{u.role === "admin" && <Button kind="plain" disabled={!s.pay.length} onClick={() => csv("pay", s.pay.map((p) => ({ ...p, substitute: subName(s, p.subId) })))}>Pay CSV</Button>}<Button kind="plain" onClick={() => download(`bellready-report-${day}.json`, JSON.stringify({ metrics: m, requests: requestRows(s) }, null, 2), "application/json")}>Report JSON</Button></div>}>
    <p className="mb-4 text-lg"><strong>{m.covered} of {m.counted}</strong> requests are covered ({m.fill}%). {m.waiting} wait for approval.</p>
    {!s.requests.length ? <Empty>No requests to report yet.</Empty> : <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Requests table"><table className="w-full min-w-[640px] text-left"><thead><tr className="border-b-2 border-ink">{["ID", "Class", "School", "Date", "Substitute", "Status"].map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead><tbody>{s.requests.map((r) => <tr key={r.id} className="border-b border-rule"><td className="py-2 pr-3">{r.id}</td><td className="pr-3">{titleOf(r)}</td><td className="pr-3">{schoolOf(s, r.schoolId).name}</td><td className="pr-3">{r.fields.date ? fmt(r.fields.date) : "Not set"}</td><td className="pr-3">{r.subId ? subName(s, r.subId) : "None"}</td><td>{label(r.status)}</td></tr>)}</tbody></table></div>}
  </Panel>;
}
