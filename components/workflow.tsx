"use client";
import { useEffect, useRef, useState } from "react";
import type { RequestFields } from "@/lib/types";
import { frontOffice, isUsable, MAX_TEXT, type OrchestratorOutput } from "@/lib/agents";
import { today } from "@/lib/dates";
import { EXAMPLE, EXAMPLE_NOTES } from "@/lib/seed";
import { checkFields, chooseOption, me, schoolOf, submitRequest, switchUser } from "@/lib/store";
import { useStore } from "./store-provider";
import { Button, Field, inputCls, Panel, Simulated } from "./ui";
import { FieldsForm, OptionList, RequestDetail } from "./request";
export function Workflow({ prefill }: { prefill: boolean }) {
  const { state, run, t } = useStore(); const s = state!; const u = me(s);
  const [text, setText] = useState(prefill ? EXAMPLE : ""), [notes, setNotes] = useState(prefill ? EXAMPLE_NOTES : ""), [school, setSchool] = useState(u.schoolId ?? s.schools[0].id);
  const [out, setOut] = useState<OrchestratorOutput | null>(null), [step, setStep] = useState(0), [fields, setFields] = useState<RequestFields>(), [pick, setPick] = useState<string>(), [error, setError] = useState(""), [sent, setSent] = useState<string>();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null); useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const role = u.role;
  if (sent && s.requests.some((r) => r.id === sent)) return <Panel action={role !== "substitute" ? <Button kind="plain" onClick={() => { setSent(undefined); setOut(null); setText(""); setNotes(""); }}>{t("Start over")}</Button> : undefined} title={`Following ${sent}`} note="Each step below is waiting for a person."><RequestDetail id={sent} /></Panel>;
  if (role === "substitute") return <Panel title={t("Request cover")}><p className="mb-3">Substitutes answer offers. Schools and the district request cover.</p><Button onClick={() => run((x) => switchUser(x, "USR-01"))}>Continue as Dana Whitlock, school coordinator</Button></Panel>;
  const go = (f?: RequestFields) => {
    const v = text.trim();
    const e = !v ? "Describe the class first. For example: “7th grade science next Tuesday”." : v.length > MAX_TEXT ? `Shorten the request to ${MAX_TEXT} characters. It has ${v.length}.` : f ? checkFields(f, today()) : undefined;
    if (e) { setError(e); return; }
    setError(""); const o = frontOffice({ text: v, fields: f, school: schoolOf(s, school), subs: s.subs, requests: s.requests, rules: s.rules, preferences: s.preferences[u.id], today: today() });
    setOut(o); setFields(o.fields); setPick(o.options.find((x) => isUsable(x, s.rules))?.subId); setStep(1);
    if (timer.current) clearInterval(timer.current);
    let n = 1; timer.current = setInterval(() => { n++; setStep(n); if (n >= 5 && timer.current) clearInterval(timer.current); }, 420);
  };
  const send = () => {
    if (!out || !fields) return; const top = out.options.find((x) => isUsable(x, s.rules))?.subId;
    const r = run((x) => { const a = submitRequest(x, { text, schoolId: school, lessonNotes: notes, fields }); if (!a.ok || !a.id || !pick || pick === top) return a; const b = chooseOption(a.state, a.id, pick); return { ...a, state: b.state }; });
    if (r.ok) setSent(r.id); else setError(r.message);
  };
  const done = step >= 5, stale = JSON.stringify(fields) !== JSON.stringify(out?.fields);
  return <div className="space-y-6">
    <Panel title={t("Which class needs cover?")} note={t("Say it the way you would tell the front office.")} action={<Simulated />}>
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="space-y-4">
        <Field label={t("Your request")} hint={`${text.length} of ${MAX_TEXT} characters. English or Bangla. Leave out health details and student names.`}>{(id) => <textarea id={id} rows={3} aria-invalid={!!error} className={`${inputCls} ruled margin-line !py-0 text-lg`} value={text} onChange={(e) => { setText(e.target.value); setOut(null); setStep(0); }} placeholder="Subject, grade, day, and anything the class needs" />}</Field>
        <div className="grid gap-4 sm:grid-cols-[16rem_1fr]">
          <Field label={t("School")}>{(id) => <select id={id} className={inputCls} value={school} onChange={(e) => { setSchool(e.target.value); setOut(null); setStep(0); }}>{s.schools.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</Field>
          <Field label={t("Lesson notes from the teacher (optional)")}>{(id) => <textarea id={id} rows={2} maxLength={MAX_TEXT} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Where the class left off, and what comes next" />}</Field>
        </div>
        {error && <p role="alert" className="rounded-md bg-[#fbe1e2] p-3 font-semibold text-stop">{error}</p>}
        <div className="flex flex-wrap gap-3"><Button type="submit">{t("Find cover")}</Button><Button kind="plain" onClick={() => { setText(EXAMPLE); setNotes(EXAMPLE_NOTES); setOut(null); setStep(0); setError(""); }}>{t("Use the example")}</Button></div>
      </form>
    </Panel>
    {out && <Panel title={done ? t("What we understood") : t("Reading your request")} note="Front Office runs four agents in order. Open any one to see its work.">
      <ol aria-live="polite" className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{out.steps.map((x, i) => <li key={x.agent} className={`rounded-md border p-3 ${step > i ? "border-ink/40 bg-wash" : "border-rule text-soft"}`}><p className="font-slab text-lg font-bold">{x.agent}</p><p className="text-sm text-soft">{x.job}</p>{step > i + 1 ? <><p className="mt-1">{x.summary}</p>{x.details.length > 0 && <details className="text-sm"><summary className="text-ink underline">Details</summary><ul className="mt-1 list-disc pl-4">{x.details.map((d) => <li key={d}>{d}</li>)}</ul></details>}</> : <p className="mt-1">{step > i ? "Working…" : "Waiting"}</p>}</li>)}</ol>
      {done && fields && <div className="reveal space-y-5">
        <FieldsForm value={fields} onChange={setFields} />{stale && <Button kind="bus" onClick={() => go(fields)}>{t("Update ranking")}</Button>}
        {out.flags.map((f) => <p key={f} className="font-semibold text-bus-deep">Check: {f}</p>)}
        {out.notSure && <p className="rounded-md bg-[#ffefc2] p-3 font-semibold text-bus-deep">{out.notSure}</p>}
        {out.options.length > 0 && <div><div className="mb-3 flex flex-wrap items-center gap-3"><h3 className="text-2xl">{t("Ranked substitutes")}</h3><Simulated /><span>{t("Confidence")}: <strong>{out.confidence}%</strong></span></div><OptionList state={s} options={out.options} selected={pick} onSelect={out.outcome === "ranked" ? setPick : undefined} name="preview" /><p className="mt-3 text-sm text-soft">Scores come from fixed rules, not a trained model. They only know what is recorded here. A person decides.</p></div>}
        {!out.fatal && <Button disabled={stale} onClick={send}>{t(out.outcome === "ranked" ? "Send for approval" : "Save and add details later")}</Button>}{stale && <p className="text-soft">Update the ranking before you send.</p>}
      </div>}
    </Panel>}
  </div>;
}
