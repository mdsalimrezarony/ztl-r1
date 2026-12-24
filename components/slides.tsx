"use client";
import { useEffect, useState } from "react";
import { GAP, PROMISE } from "@/lib/research";
import { Button } from "./ui";
const S: { h: string; p: string[]; link?: [string, string] }[] = [
  { h: "The bell rings. The class is ready.", p: [PROMISE, "BellReady is a working demo for schools, districts and substitute teachers."] },
  { h: "Too many classes go uncovered", p: ["Before the pandemic, substitutes covered about 80% of US teacher absences on average (Education Week, 2021).", "In a study of Chicago schools, the lowest group filled about half of its requests. The highest filled over 95% (BLS summary, 2023)."], link: ["Read the sources", "/docs#research"] },
  { h: "Filling the seat is only half the job", p: ["Substitutes name missing lesson plans among their most frequent challenges (Education Week, 2024).", GAP] },
  { h: "One sentence starts it", p: ["“We need cover for 7th grade science next Tuesday, someone Spanish-speaking if possible.”", "Four agents read it, find the rules, rank people and check for problems. It is simulated AI: fixed rules, no model."], link: ["Try this example", "/app#try"] },
  { h: "People decide, with reasons in front of them", p: ["Each match shows its score, factors, cited records and confidence.", "The district approves, picks someone else or rejects. Blocked people can't be approved until their record is fixed."], link: ["Open the approval queue", "/admin#approvals"] },
  { h: "The Ready-to-Teach Pass", p: ["Checked credentials, school routines and a timed plan that continues the teacher's lesson.", "After class, a handover note goes back to the school, and the hours go to payroll."], link: ["See a pass in Requests", "/app#requests"] },
  { h: "The rest of the job is here too", p: ["District onboarding, credential checks, classroom preferences, payroll tracking and compliance alerts.", "Calendar, search, message drafts, what-if, analytics and exports share the same records."], link: ["Open alerts", "/app#alerts"] },
  { h: "Private by design, honest about limits", p: ["Data stays in this browser. You can export it or delete it for good.", "Role switching is a demo, not a sign-in. Credentials, payments and messages are simulated."], link: ["Read about security", "/security"] },
  { h: "What comes next", p: ["Real accounts and a district database. Links to state registers and payroll. A pilot with one small district to measure fill rate and readiness.", "Ask us for the one thing we can't build alone: a district willing to test it."], link: ["See the pitch deck", "/pitchdeck"] },
];
export function Slides() {
  const [i, setI] = useState(0); const go = (n: number) => setI((x) => Math.min(S.length - 1, Math.max(0, x + n)));
  useEffect(() => { const k = (e: KeyboardEvent) => { if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return; if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const s = S[i];
  return <div><section aria-live="polite" aria-label={`Slide ${i + 1} of ${S.length}`} className={`flex min-h-[26rem] flex-col justify-center rounded-xl p-7 sm:p-12 ${i === 0 || i === 5 ? "pass" : "border border-rule bg-white"}`}><div key={i} className="reveal"><h2 className="max-w-[22ch] text-4xl font-bold sm:text-5xl">{s.h}</h2>{s.p.map((p) => <p key={p} className="mt-5 max-w-[62ch] text-xl">{p}</p>)}{s.link && <a href={s.link[1]} className="mt-6 inline-block text-lg font-semibold text-ink underline underline-offset-4">{s.link[0]}</a>}</div></section>
    <div className="mt-4 flex items-center justify-between gap-3"><Button kind="plain" disabled={i === 0} onClick={() => go(-1)}>Previous</Button><span className="tabular-nums">Slide {i + 1} of {S.length}</span><Button disabled={i === S.length - 1} onClick={() => go(1)}>Next</Button></div></div>;
}
