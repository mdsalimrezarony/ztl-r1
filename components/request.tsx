"use client";
import { useState } from "react";
import type { CoverRequest, Option, Period, RequestFields, State } from "@/lib/types";
import { buildDayPlan, gradeLabel, isUsable, MAX_TEXT, SKILLS, SUBJECTS } from "@/lib/agents";
import { fmt, fmtTime, today } from "@/lib/dates";
import { cancelRequest, chooseOption, decide, editRequest, finishJob, me, recOf, respondOffer, scheduled, schoolOf, subName, switchUser, titleOf } from "@/lib/store";
import { useStore } from "./store-provider";
import { Badge, Button, Field, inputCls, KbChips, Simulated } from "./ui";

const periodText: Record<Period, string> = { full: "Full day", morning: "Morning", afternoon: "Afternoon" };
export function FieldsForm({ value, onChange }: { value: RequestFields; onChange: (f: RequestFields) => void }) {
  const { t } = useStore(); const set = (x: Partial<RequestFields>) => onChange({ ...value, ...x });
  const miss = (v: unknown) => v === undefined ? "Missing. Needed for a ranking." : undefined;
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    <Field label={t("Subject")} hint={miss(value.subject)}>{(id) => <select id={id} className={inputCls} value={value.subject ?? ""} onChange={(e) => set({ subject: e.target.value || undefined })}><option value="">Choose a subject</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>}</Field>
    <Field label={t("Grade")} hint={miss(value.grade)}>{(id) => <select id={id} className={inputCls} value={value.grade ?? ""} onChange={(e) => set({ grade: e.target.value === "" ? undefined : Number(e.target.value) })}><option value="">Choose a grade</option>{Array.from({ length: 13 }, (_, g) => <option key={g} value={g}>{gradeLabel(g)}</option>)}</select>}</Field>
    <Field label={t("Date")} hint={miss(value.date)}>{(id) => <input id={id} type="date" min={today()} className={inputCls} value={value.date ?? ""} onChange={(e) => set({ date: e.target.value || undefined })} />}</Field>
    <Field label={t("School days")}>{(id) => <input id={id} type="number" min={1} max={90} className={inputCls} value={Number.isFinite(value.days) ? value.days : ""} onChange={(e) => set({ days: e.target.value === "" ? NaN : Number(e.target.value) })} />}</Field>
    <Field label={t("Time")}>{(id) => <select id={id} className={inputCls} value={value.period} onChange={(e) => set({ period: e.target.value as Period })}>{Object.entries(periodText).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field>
    <Field label={t("Teacher")}>{(id) => <input id={id} maxLength={60} className={inputCls} value={value.teacher ?? ""} onChange={(e) => set({ teacher: e.target.value || undefined })} />}</Field>
    <fieldset className="sm:col-span-2 lg:col-span-3"><legend className="mb-1 font-semibold">{t("Class needs")}</legend><div className="flex flex-wrap gap-x-5 gap-y-2">{SKILLS.map((k) => <label key={k} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#1b2d70]" checked={value.needs.includes(k)} onChange={() => set({ needs: value.needs.includes(k) ? value.needs.filter((n) => n !== k) : [...value.needs, k] })} />{k}</label>)}</div></fieldset>
  </div>;
}

export function OptionList({ state, options, selected, onSelect, name }: { state: State; options: Option[]; selected?: string; onSelect?: (id: string) => void; name: string }) {
  const { t } = useStore(), [all, setAll] = useState(false);
  const open = options.filter((o) => !o.blocks.length), shut = options.filter((o) => o.blocks.length), shown = all ? open : open.slice(0, 3);
  const top = open.find((o) => isUsable(o, state.rules))?.subId;
  return <div>
    <ol className="space-y-3">{shown.map((o) => {
      const s = state.subs.find((x) => x.id === o.subId)!, best = [...o.factors].sort((a, b) => b.points - a.points), mem = o.factors.find((f) => f.key === "memory");
      const on = selected === o.subId;
      return <li key={o.subId} className={`rounded-md border p-3 sm:p-4 ${on ? "border-2 border-ink bg-wash" : "border-rule"}`}>
        <label className="flex flex-wrap items-center gap-x-3 gap-y-1">{onSelect && <input type="radio" name={name} checked={on} onChange={() => onSelect(o.subId)} className="size-4 accent-[#1b2d70]" />}<span className="font-slab text-xl font-bold text-ink">{s.name}</span>{o.subId === top && <span className="rounded bg-bus px-2 text-sm font-semibold text-[#221a00]">{t("Top suggestion")}</span>}{!isUsable(o, state.rules) && <span className="text-sm text-stop">Below the bar, needs a reason</span>}<span className="ml-auto font-bold tabular-nums">{o.score} of 100</span></label>
        <div aria-hidden className="mt-2 h-1.5 rounded bg-rule"><div className="h-1.5 rounded bg-ink" style={{ width: `${o.score}%` }} /></div>
        <p className="mt-2">{best.filter((f) => f.key !== "memory").slice(0, 3).map((f) => f.why).join(". ")}.</p>
        {mem && <p className="mt-1 font-semibold text-ink">{mem.why} (+{mem.points})</p>}
        {o.flags.map((f) => <p key={f} className="mt-1 font-semibold text-bus-deep">Check: {f}</p>)}
        <details className="mt-1"><summary className="text-ink underline underline-offset-2">See every factor</summary><table className="mt-2 w-full text-left text-sm"><thead><tr><th className="py-1">Factor</th><th>Points</th><th>Why</th></tr></thead><tbody>{o.factors.map((f) => <tr key={f.key} className="border-t border-rule"><td className="py-1 pr-2">{f.label}</td><td className="whitespace-nowrap pr-3 tabular-nums">{f.points} of {f.max}</td><td>{f.why}</td></tr>)}</tbody></table></details>
        <KbChips ids={o.kbIds} />
      </li>; })}</ol>
    {open.length > 3 && <button type="button" className="mt-3 font-semibold text-ink underline" onClick={() => setAll(!all)}>{all ? "Show the top 3" : `Show all ${open.length} available`}</button>}
    {shut.length > 0 && <details className="mt-3"><summary className="font-semibold text-stop">{t("Can't be assigned")} ({shut.length})</summary><ul className="mt-2 space-y-1">{shut.map((o) => <li key={o.subId}><strong>{subName(state, o.subId)}</strong>, {o.score} of 100. {o.blocks.join(". ")}.</li>)}</ul></details>}
  </div>;
}

export function Rail({ r }: { r: CoverRequest }) {
  const { t } = useStore(); const at = { needs_info: 0, no_match: 0, pending_approval: 1, approved: 2, confirmed: 3, completed: 4, rejected: 1, cancelled: 0 }[r.status];
  return <ol aria-label="Progress" className="my-4 grid grid-cols-5 text-center text-sm">{["Asked", "Ranked", "Approved", "Accepted", "Taught"].map((l, i) => <li key={l} aria-current={i === at ? "step" : undefined} className={`border-t-4 pt-1 ${i <= at ? "border-ink font-semibold text-ink" : "border-rule text-soft"}`}>{t(l)}</li>)}</ol>;
}

export function Pass({ r, state }: { r: CoverRequest; state: State }) {
  const { t } = useStore(); const school = schoolOf(state, r.schoolId), plan = buildDayPlan(r, school), s = state.subs.find((x) => x.id === r.subId);
  if (!s) return null;
  return <article className="pass reveal rounded-xl p-5 sm:p-7">
    <div className="mb-4 flex items-start justify-between gap-4"><div><h2 className="text-3xl">{t("Ready-to-Teach Pass")}</h2><p className="text-lg font-semibold">{s.name}, {titleOf(r)}</p><p>{school.name}, {r.fields.date && fmt(r.fields.date)}, {periodText[r.fields.period].toLowerCase()}, {r.fields.days} school day{r.fields.days > 1 ? "s" : ""}{r.fields.teacher && `, for ${r.fields.teacher}`}</p></div><span aria-hidden className="size-9 shrink-0 rounded-full bg-page shadow-inner" /></div>
    <div className="grid gap-5 rounded-md bg-white p-4 md:grid-cols-[1fr_15rem]">
      <div><h3 className="mb-2 text-xl">Plan for the class</h3><p className="mb-3 text-soft">{plan.basis}</p><ol className="space-y-2">{plan.blocks.map((b) => <li key={b.time} className="grid grid-cols-[3.5rem_1fr] gap-2 border-t border-rule pt-2"><span className="font-bold tabular-nums">{b.time}</span><span><strong>{b.title}.</strong> {b.detail}</span></li>)}</ol></div>
      <div className="space-y-4"><div><h3 className="mb-1 text-xl">Checks</h3><ul>{s.credentials.map((c) => <li key={c.id}>{c.kind}: <strong>{c.status}</strong></li>)}</ul></div><div><h3 className="mb-1 text-xl">Bring</h3><ul className="list-disc pl-5">{plan.bring.map((b) => <li key={b}>{b}</li>)}</ul></div><div><h3 className="mb-1 text-xl">Privacy</h3><p>Ask the office about medical alerts. The reason for the absence is not shared.</p></div></div>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2"><Simulated /><KbChips ids={plan.kbIds} /><Button kind="plain" className="no-print ml-auto" onClick={() => window.print()}>Print this page</Button></div>
    </div>
  </article>;
}

function EditForm({ r }: { r: CoverRequest }) {
  const { run, t } = useStore(); const [f, setF] = useState(r.fields), [notes, setNotes] = useState(r.lessonNotes);
  return <details open={r.status !== "pending_approval"} className="my-3 rounded-md border border-rule p-3"><summary className="font-semibold text-ink">Edit details</summary><div className="mt-3 space-y-4"><FieldsForm value={f} onChange={setF} /><Field label={t("Lesson notes from the teacher (optional)")}>{(id) => <textarea id={id} rows={2} maxLength={MAX_TEXT} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field><Button onClick={() => run((s) => editRequest(s, r.id, f, notes))}>{t("Update ranking")}</Button></div></details>;
}
function Continue({ id, children }: { id?: string; children: string }) { const { run, state } = useStore(); const u = state?.users.find((x) => x.id === id); return u ? <Button kind="bus" onClick={() => run((s) => switchUser(s, u.id))}>{children} {u.name}</Button> : null; }

export function RequestDetail({ id }: { id: string }) {
  const { state, run, t } = useStore(); const [note, setNote] = useState(""), [pick, setPick] = useState<string>(), [hours, setHours] = useState(""), [hand, setHand] = useState("");
  const r = state?.requests.find((x) => x.id === id); if (!state || !r) return null;
  const u = me(state), rec = recOf(state, r), isSub = u.role === "substitute", editable = ["needs_info", "no_match", "pending_approval"].includes(r.status), chosen = pick && rec?.options.some((o) => o.subId === pick && !o.blocks.length) ? pick : r.subId;
  const mine = isSub && u.subId === r.subId; if (isSub && !mine) return <p className="text-soft">This request belongs to someone else now.</p>;
  const last = state.approvals.find((a) => a.requestId === id), admin = state.users.find((x) => x.role === "admin")?.id, subUser = state.users.find((x) => x.subId === r.subId)?.id;
  return <div>
    <div className="flex flex-wrap items-center gap-3"><h3 className="text-2xl">{titleOf(r)}</h3><Badge s={r.status} /><span className="text-soft">{r.id}, {schoolOf(state, r.schoolId).name}{r.fields.date && `, ${fmt(r.fields.date, state.lang)}`}</span></div>
    <Rail r={r} />
    {!isSub && <p className="mb-3 border-l-4 border-rule pl-3">{r.text}</p>}
    {last && <p className="mb-3"><strong>{last.decision === "approved" ? "Approved" : "Rejected"}</strong> {fmtTime(last.at)}{last.override && ", as an override"}. {last.note}</p>}
    {!isSub && rec?.notSure && editable && <p className="mb-3 rounded-md bg-[#ffefc2] p-3 font-semibold text-bus-deep">{rec.notSure}</p>}
    {!isSub && rec?.flags.map((f) => editable && <p key={f} className="mb-2 text-bus-deep">Check: {f}</p>)}
    {!isSub && editable && <EditForm key={r.updatedAt} r={r} />}
    {!isSub && rec && rec.options.length > 0 && ["pending_approval", "no_match"].includes(r.status) && <div className="my-4"><div className="mb-3 flex flex-wrap items-center gap-3"><h4 className="font-slab text-xl font-bold text-ink">{t("Ranked substitutes")}</h4><Simulated /><span>{t("Confidence")}: <strong>{rec.confidence}%</strong></span></div>
      <OptionList state={state} options={rec.options} name={`o-${id}`} selected={chosen} onSelect={r.status === "pending_approval" ? (x) => u.role === "admin" ? setPick(x) : run((s) => chooseOption(s, id, x)) : undefined} /></div>}
    {r.status === "pending_approval" && u.role === "admin" && <div className="mt-4 rounded-md bg-wash p-4"><Field label={t("Reason or note")} hint="Needed to reject, or to choose someone other than the top suggestion.">{(i) => <input id={i} maxLength={500} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />}</Field><div className="mt-3 flex flex-wrap gap-3"><Button onClick={() => run((s) => decide(s, id, "approved", { note, subId: chosen }))}>{t("Approve")} {subName(state, chosen)}</Button><Button kind="stop" onClick={() => run((s) => decide(s, id, "rejected", { note }))}>{t("Reject")}</Button></div></div>}
    {r.status === "pending_approval" && u.role === "coordinator" && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md bg-wash p-4"><p>The district has to approve this. In the demo you can take that role.</p><Continue id={admin}>Continue as</Continue></div>}
    {r.status === "approved" && (mine ? <div className="mt-4 flex flex-wrap gap-3"><Button onClick={() => run((s) => respondOffer(s, id, true))}>{t("Accept job")}</Button><Button kind="stop" onClick={() => run((s) => respondOffer(s, id, false))}>{t("Decline")}</Button></div> : <div className="mt-4 flex flex-wrap items-center gap-3 rounded-md bg-wash p-4"><p>{subName(state, r.subId)} has been offered this job and needs to answer.</p><Continue id={subUser}>Continue as</Continue></div>)}
    {["approved", "confirmed", "completed"].includes(r.status) && <div className="mt-5"><Pass r={r} state={state} /></div>}
    {r.status === "confirmed" && mine && <div className="mt-5 rounded-md bg-wash p-4"><h4 className="mb-3 font-slab text-xl font-bold text-ink">{t("Finish job")}</h4><div className="grid gap-4 sm:grid-cols-[10rem_1fr]"><Field label={t("Hours worked")} hint={`Scheduled: ${scheduled(r)}`}>{(i) => <input id={i} type="number" min={0.5} step={0.5} className={inputCls} value={hours} onChange={(e) => setHours(e.target.value)} />}</Field><Field label={t("Handover for the teacher")} hint="What you covered, and what comes next. No student names.">{(i) => <textarea id={i} rows={2} maxLength={MAX_TEXT} className={inputCls} value={hand} onChange={(e) => setHand(e.target.value)} />}</Field></div><Button className="mt-3" onClick={() => run((s) => finishJob(s, id, Number(hours), hand))}>Send hours and handover</Button></div>}
    {r.status === "confirmed" && !mine && <div className="mt-4 flex flex-wrap items-center gap-3"><p>Covered. After class, the substitute sends hours and a handover.</p><Continue id={subUser}>Continue as</Continue></div>}
    {r.handover && <div className="margin-line mt-5 rounded-r-md bg-wash p-4"><h4 className="font-slab text-xl font-bold text-ink">Handover</h4><p>{r.handover}</p></div>}
    {!isSub && ["needs_info", "no_match", "pending_approval", "approved", "confirmed"].includes(r.status) && <Button kind="plain" className="mt-4" onClick={() => { if (confirm(`Cancel ${id}? This can't be undone.`)) run((s) => cancelRequest(s, id)); }}>{t("Cancel request")}</Button>}
  </div>;
}
