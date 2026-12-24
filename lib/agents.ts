/** BellReady agents. Deterministic rules and scoring: Simulated AI (demo). No model or network call. */
import type { AgentStep, CoverRequest, Factor, FieldName, KnowledgeRecord, Option, Preferences, RequestFields, Rules, School, Substitute, WeightKey } from "./types.ts";
import { KNOWLEDGE } from "./knowledge.ts";
import { addDays, daysBetween, fmt, isValidDate, isWeekend, parse, schoolDay, span } from "./dates.ts";

export const SUBJECTS = ["Math", "Science", "English", "History", "Spanish", "Art", "Music", "PE", "Computer Science", "Special Education", "Elementary"];
export const SKILLS = ["Spanish-speaking", "Bangla-speaking", "Sign language", "First aid", "Lab safety", "Special education experience"];
export const MAX_TEXT = 1200;
export const gradeLabel = (g?: number) => (g === undefined ? "Not given" : g === 0 ? "Kindergarten" : `Grade ${g}`);
const RELATED: Record<string, string[]> = {
  Math: ["Science", "Computer Science"], Science: ["Math"], "Computer Science": ["Math"], English: ["History", "Elementary"], History: ["English"],
  Elementary: ["English", "Special Education"], "Special Education": ["Elementary"], Art: [], Music: [], PE: [], Spanish: ["English"],
};

/* ---------- 1. Roll Call: intake ---------- */
export interface IntakeInput { text: string; today: string }
export interface IntakeOutput { fields: RequestFields; missing: FieldName[]; notes: string[] }
const SUBJECT_WORDS: [string, RegExp][] = [
  ["Special Education", /\b(special ed(ucation)?|resource room)\b|বিশেষ শিক্ষা/i], ["Computer Science", /\b(computer science|coding|programming)\b|কম্পিউটার/i],
  ["Math", /\b(maths?|mathematics|algebra|geometry|calculus)\b|গণিত/i], ["Science", /\b(science|biology|chemistry|physics)\b|বিজ্ঞান/i],
  ["English", /\b(english|ela|language arts|reading|literature)\b|ইংরেজি/i], ["History", /\b(history|social studies|civics)\b|ইতিহাস/i],
  ["Spanish", /\bspanish\b|স্প্যানিশ/i], ["Art", /\b(art|arts)\b|চারুকলা/i], ["Music", /\b(music|band|choir)\b|সংগীত/i],
  ["PE", /\b(pe|p\.e\.|gym|physical education)\b|শারীরিক শিক্ষা/i], ["Elementary", /\b(elementary|homeroom|kindergarten)\b|প্রাথমিক/i],
];
const NEED_WORDS: [string, RegExp][] = [
  ["Spanish-speaking", /spanish[- ]speak\w*|speaks? spanish|bilingual spanish/i], ["Bangla-speaking", /(bangla|bengali)[- ]speak\w*|speaks? (bangla|bengali)|বাংলাভাষী/i],
  ["Sign language", /sign language|\basl\b/i], ["First aid", /first[- ]aid|প্রাথমিক চিকিৎসা/i], ["Lab safety", /lab safety|\blab\b|ল্যাব/i],
  ["Special education experience", /special (ed|education|needs) experience|experience with special (ed|education|needs)/i],
];
const NUM: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const BN_WEEKDAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const BN_GRADES = ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম", "ষষ্ঠ", "সপ্তম", "অষ্টম", "নবম", "দশম"];

export function rollCall({ text, today }: IntakeInput): IntakeOutput {
  const notes: string[] = [];
  let t = text.normalize("NFC").replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c)));
  const needs = NEED_WORDS.filter(([, r]) => r.test(t)).map(([n]) => n);
  for (const [, r] of NEED_WORDS) if (!/lab/.test(r.source)) t = t.replace(new RegExp(r.source, "gi"), " ");
  const subject = SUBJECT_WORDS.find(([, r]) => r.test(t.replace(/প্রাথমিক চিকিৎসা/g, "")))?.[0];

  let grade: number | undefined;
  const g = t.match(/\bgrade\s*(\d{1,2})\b/i) ?? t.match(/\b(\d{1,2})(?:st|nd|rd|th)[- ]?grade/i) ?? t.match(/(\d{1,2})\S{0,3}\s*শ্রেণি/);
  if (g) { const n = Number(g[1]); if (n <= 12) grade = n; else notes.push(`Grade ${n} is outside K to 12, so it was ignored.`); }
  else if (/kindergarten/i.test(t)) grade = 0;
  else { const i = BN_GRADES.findIndex((w) => t.includes(w.normalize("NFC") + " শ্রেণি")); if (i >= 0) grade = i + 1; }

  let date: string | undefined;
  const isoHit = t.match(/\b\d{4}-\d{2}-\d{2}\b/);
  const inDays = t.match(/\bin (\d+|one|two|three|four|five) days?\b/i);
  const month = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})\b/i);
  const wd = t.toLowerCase().match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);
  const bnWd = BN_WEEKDAYS.findIndex((w) => t.includes(w.normalize("NFC")));
  const roll = (d: string) => { const r = schoolDay(d, 0); if (r !== d) notes.push(`${fmt(d)} is a weekend, so the next school day was used.`); return r; };
  if (isoHit) { if (isValidDate(isoHit[0])) date = isoHit[0]; else notes.push(`"${isoHit[0]}" is not a real date.`); }
  else if (month) {
    const m = MONTHS.indexOf(month[1].toLowerCase()), y = parse(today).getFullYear(), d = Number(month[2]);
    const make = (yr: number) => `${yr}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    date = make(y) < today ? make(y + 1) : make(y);
    if (!isValidDate(date)) { notes.push(`"${month[0]}" is not a real date.`); date = undefined; }
  } else if (/\btomorrow\b|আগামীকাল/i.test(t)) date = roll(addDays(today, 1));
  else if (inDays) date = roll(addDays(today, Number(inDays[1]) || NUM[inDays[1].toLowerCase()]));
  else if (wd || bnWd >= 0) { const n = wd ? WEEKDAYS.indexOf(wd[1]) : bnWd; date = addDays(today, ((n - parse(today).getDay() + 7) % 7) || 7); }
  else if (/\b(today|this morning|this afternoon)\b|আজ/i.test(t)) date = roll(today);

  let days = 1;
  const dur = t.replace(/\bin (\d+|\w+) days?\b/i, "").match(/\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)[- ](?:school )?(day|week)s?\b/i) ?? t.match(/(\d{1,3})\s*(দিন|সপ্তাহ)/);
  if (dur) days = (Number(dur[1]) || NUM[dur[1].toLowerCase()] || 1) * (/week|সপ্তাহ/i.test(dur[2]) ? 5 : 1);
  else if (/\b(all|whole|full) week\b/i.test(t)) days = 5;
  if (days > 90) { notes.push("Cover longer than 90 school days was reduced to 90."); days = 90; }
  const period = /\b(morning only|half[- ]day morning|mornings?)\b|সকাল/i.test(t) ? "morning" : /\bafternoons?\b|বিকাল/i.test(t) ? "afternoon" : "full";
  const teacher = t.match(/\b(?:Mr|Ms|Mrs|Mx|Dr)\.? [A-Z][a-z]+/)?.[0];
  const reason = /\b(training|workshop|conference)\b|প্রশিক্ষণ/i.test(t) ? "Training" : /field trip/i.test(t) ? "Field trip" : "Leave";
  const fields: RequestFields = { subject, grade, date, days, period, teacher, needs, reason };
  return { fields, missing: missingOf(fields), notes };
}
export const missingOf = (f: RequestFields): FieldName[] => (["subject", "grade", "date"] as const).filter((k) => f[k] === undefined || f[k] === "");

/* ---------- 2. Librarian: knowledge ---------- */
export interface KnowledgeInput { fields: RequestFields; highNeed: boolean; urgent: boolean; sensitive: boolean }
export interface KnowledgeOutput { records: KnowledgeRecord[] }
export function librarian({ fields, highNeed, urgent, sensitive }: KnowledgeInput): KnowledgeOutput {
  const tags = new Set<string>(["always", ...(fields.subject ? [fields.subject] : []), ...fields.needs]);
  if (fields.days > 5) tags.add("long");
  if (highNeed) tags.add("highneed");
  if (urgent) tags.add("urgent");
  if (sensitive) tags.add("sensitive");
  return { records: KNOWLEDGE.filter((r) => r.tags.some((t) => tags.has(t))) };
}

/* ---------- 3. Matchmaker: decision ---------- */
export interface DecisionInput { fields: RequestFields; school: School; subs: Substitute[]; rules: Rules; preferences?: Preferences; kbIds: string[] }
export interface DecisionOutput { options: Option[]; memoryApplied: string[] }
export function matchmaker({ fields, school, subs, rules, preferences, kbIds }: DecisionInput): DecisionOutput {
  const total = Object.values(rules.weights).reduce((a, b) => a + b, 0) || 1;
  const memoryApplied = new Set<string>();
  const cite = (id: string) => (kbIds.includes(id) ? [id] : []);
  const options = subs.map((s): Option => {
    const f: Factor[] = [];
    const add = (key: WeightKey, label: string, share: number, why: string) => {
      const max = (rules.weights[key] / total) * 100;
      f.push({ key, label, points: Math.round(max * share * 10) / 10, max: Math.round(max * 10) / 10, why });
    };
    const subj = fields.subject!, exact = s.subjects.includes(subj), related = (RELATED[subj] ?? []).find((r) => s.subjects.includes(r));
    add("subject", "Subject", exact ? 1 : related ? 0.5 : 0, exact ? `Teaches ${subj}` : related ? `Teaches ${related}, a related subject` : `Does not list ${subj}`);
    const gap = fields.grade! < s.gradeMin ? s.gradeMin - fields.grade! : fields.grade! > s.gradeMax ? fields.grade! - s.gradeMax : 0;
    const range = `${s.gradeMin === 0 ? "K" : s.gradeMin} to ${s.gradeMax}`;
    add("grade", "Grade", gap === 0 ? 1 : gap <= 2 ? 0.5 : 0, gap === 0 ? `Works with grades ${range}` : `Usual range is ${range}`);
    const near = s.zone === school.zone ? 1 : s.zone === "Central" || school.zone === "Central" ? 0.6 : 0.2;
    add("distance", "Distance", near, near === 1 ? `Lives in the ${school.zone} zone` : `Travels from ${s.zone} to ${school.zone}`);
    const rel = s.offers ? s.completed / s.offers : 0.5;
    add("reliability", "Reliability", rel, s.offers ? `Completed ${s.completed} of ${s.offers} accepted jobs` : "New here, so a neutral score is used");
    const met = fields.needs.filter((n) => s.skills.includes(n));
    add("needs", "Class needs", fields.needs.length ? met.length / fields.needs.length : 1, fields.needs.length ? (met.length ? `Has ${met.join(", ")}` : `Lacks ${fields.needs.join(", ")}`) : "No extra needs requested");
    const a = school.preferredSubIds.includes(s.id), b = s.preferredSchoolIds.includes(school.id);
    add("fit", "Classroom preferences", (a ? 0.5 : 0) + (b ? 0.5 : 0), a && b ? "School and substitute prefer each other" : a ? "On the school's preferred list" : b ? "Substitute prefers this school" : "No stated preference");
    if (preferences?.enabled) {
      const hits = preferences.items.filter((p) => p.active && (p.kind === "substitute" ? p.value === s.id : p.kind === "zone" ? p.value === s.zone : s.skills.includes(p.value)));
      if (hits.length) {
        const names = hits.map((p) => (p.kind === "substitute" ? s.name : p.kind === "zone" ? `the ${p.value} zone` : p.value));
        const why = `Applied because you prefer ${names.join(" and ")}`;
        f.push({ key: "memory", label: "Your memory", points: Math.min(8, hits.length * 4), max: 8, why });
        memoryApplied.add(why);
      }
    }
    const score = Math.min(100, Math.round(f.reduce((n, x) => n + x.points, 0)));
    const lesson = kbIds.filter((id) => ["KB-09", "KB-10", "KB-11", "KB-12", "KB-13", "KB-14"].includes(id));
    return { subId: s.id, score, factors: f, blocks: [], flags: [], kbIds: [...cite("KB-06"), ...lesson.slice(0, 1)] };
  });
  options.sort((x, y) => y.score - x.score || x.subId.localeCompare(y.subId));
  return { options, memoryApplied: [...memoryApplied] };
}

/* ---------- 4. Hall Monitor: guardian ---------- */
const SENSITIVE: [string, RegExp][] = [
  ["ID number", /\b\d{3}-\d{2}-\d{4}\b/g], ["email address", /[\w.+-]+@[\w-]+\.[\w.]+/g], ["phone number", /(?:\+?\d[\d ()-]{8,}\d)(?!-)/g],
  ["health detail", /\b(?:(?:is |has |having |out )?(?:for |with )?(?:a |an |her |his |their )?(?:surgery|cancer|chemo(?:therapy)?|flu|covid(?:-19)?|migraines?|depression|anxiety|pregnan\w*|miscarriage|diagnos\w*|hospital\w*|sick))\b/gi],
  ["student detail", /\b(?:student|pupil) (?:named |called )?[A-Z][a-z]+(?: [A-Z][a-z]+)?(?: has [^.,;]+)?/g],
];
export function sanitize(text: string): { clean: string; removed: string[] } {
  let clean = text; const removed: string[] = [];
  for (const [name, r] of SENSITIVE) clean = clean.replace(r, (m) => {
    if (name === "phone number" && /^\d{4}-\d{2}-\d{2}$/.test(m.trim())) return m;
    if (!removed.includes(name)) removed.push(name);
    return ` [${name} removed]`;
  });
  return { clean: clean.replace(/ {2,}/g, " ").trim(), removed };
}
export interface GuardianInput {
  text: string; fields: RequestFields; options: Option[]; subs: Substitute[]; school: School; requests: CoverRequest[]; rules: Rules; today: string; requestId?: string; declinedBy: string[];
}
export interface GuardianOutput { options: Option[]; flags: string[]; fatal?: string }
const ACTIVE = ["approved", "confirmed"];
export function hallMonitor(i: GuardianInput): GuardianOutput {
  const flags: string[] = []; const { fields: f } = i;
  const { removed } = sanitize(i.text);
  if (removed.length) flags.push(`Removed before saving: ${removed.join(", ")} (KB-15, KB-16).`);
  if (f.date && f.date < i.today) return { options: [], flags, fatal: "That date is in the past. Choose today or a later school day." };
  if (f.date && isWeekend(f.date)) return { options: [], flags, fatal: "That date is a weekend. Choose a school day." };
  if (!f.date) return { options: [], flags };
  const dates = span(f.date, f.days), last = dates[dates.length - 1];
  if (f.date === i.today) flags.push("Urgent: cover is needed today (KB-07).");
  const options = i.options.map((o) => {
    const s = i.subs.find((x) => x.id === o.subId)!; const blocks: string[] = [], fl: string[] = [], kb = new Set(o.kbIds);
    for (const c of s.credentials) {
      const id = c.kind === "Teaching permit" ? "KB-01" : c.kind === "Background check" ? "KB-02" : "KB-05";
      const bad = c.status !== "verified" ? `${c.kind} is ${c.status}` : c.expires < last ? `${c.kind} expires ${fmt(c.expires)}, before the assignment ends` : "";
      if (bad) { (id === "KB-05" ? fl : blocks).push(`${bad} (${id})`); }
      kb.add(id);
    }
    if (s.permitType === "day-to-day" && f.days > i.rules.dayPermitMaxDays) { blocks.push(`A day-to-day permit covers ${i.rules.dayPermitMaxDays} days, and this needs ${f.days} (KB-03)`); kb.add("KB-03"); }
    const off = dates.find((d) => s.unavailable.includes(d));
    if (off) blocks.push(`Unavailable on ${fmt(off)}`);
    for (const r of i.requests) {
      if (r.id === i.requestId || r.subId !== s.id || !r.fields.date) continue;
      const clash = span(r.fields.date, r.fields.days).some((d) => dates.includes(d));
      if (clash && ACTIVE.includes(r.status)) { blocks.push(`Already booked on ${r.id} (KB-04)`); kb.add("KB-04"); }
      else if (clash && r.status === "pending_approval") { fl.push(`Also proposed on ${r.id} for the same day (KB-04)`); kb.add("KB-04"); }
    }
    if (i.declinedBy.includes(s.id)) blocks.push("Already declined this job");
    return { ...o, blocks, flags: fl, kbIds: [...kb].sort() };
  });
  options.sort((a, b) => Number(a.blocks.length > 0) - Number(b.blocks.length > 0) || b.score - a.score);
  return { options, flags };
}

/** Usable = no rule block, above the minimum score, and at least a related subject. Others stay visible. */
export const isUsable = (o: Option, rules: Rules) => !o.blocks.length && o.score >= rules.minScore && o.factors.some((f) => f.key === "subject" && (f.points > 0 || f.max === 0));

/* ---------- Front Office: orchestrator ---------- */
export interface OrchestratorInput {
  text: string; fields?: RequestFields; school: School; subs: Substitute[]; requests: CoverRequest[]; rules: Rules; preferences?: Preferences; today: string; requestId?: string; declinedBy?: string[];
}
export interface OrchestratorOutput {
  fields: RequestFields; missing: FieldName[]; options: Option[]; confidence: number; notSure?: string; flags: string[]; fatal?: string; kbIds: string[]; steps: AgentStep[]; memoryApplied: string[]; outcome: "ranked" | "needs_info" | "no_match";
}
export function frontOffice(i: OrchestratorInput): OrchestratorOutput {
  const read = rollCall({ text: i.text, today: i.today });
  const fields = i.fields ?? read.fields, missing = missingOf(fields), notes = i.fields ? [] : read.notes;
  const urgent = !!fields.date && daysBetween(i.today, fields.date) <= 1;
  const sensitive = sanitize(i.text).removed.length > 0;
  const { records } = librarian({ fields, highNeed: i.school.highNeed, urgent, sensitive });
  const kbIds = records.map((r) => r.id);
  const ready = missing.length === 0;
  const decision = ready ? matchmaker({ fields, school: i.school, subs: i.subs, rules: i.rules, preferences: i.preferences, kbIds }) : { options: [], memoryApplied: [] };
  const guard = hallMonitor({ text: i.text, fields, options: decision.options, subs: i.subs, school: i.school, requests: i.requests, rules: i.rules, today: i.today, requestId: i.requestId, declinedBy: i.declinedBy ?? [] });
  const usable = guard.options.filter((o) => isUsable(o, i.rules));
  const blocked = guard.options.filter((o) => o.blocks.length).length;
  const lead = usable.length > 1 ? usable[0].score - usable[1].score : 10;
  const confidence = !usable.length ? 0 : Math.max(5, Math.min(97, Math.round(usable[0].score * 0.85 + Math.min(lead, 10) - usable[0].flags.length * 6 - notes.length * 4)));
  const outcome = !ready || guard.fatal ? "needs_info" : usable.length ? "ranked" : "no_match";
  const notSure = guard.fatal ?? (!ready ? `Not sure yet. Add the ${missing.join(", ")} so substitutes can be checked.`
    : !usable.length ? "Not sure. Nobody passes every check for this request. Try another date, fewer days or a related subject." : confidence < 60 ? "Not sure. The best option is weak, so review the reasons closely." : undefined);
  const steps: AgentStep[] = [
    { agent: "Roll Call", job: "Reads the request", summary: ready ? `Found ${fields.subject}, ${gradeLabel(fields.grade)}, ${fmt(fields.date!)}, ${fields.days} day${fields.days > 1 ? "s" : ""}` : `Missing: ${missing.join(", ")}`, details: notes },
    { agent: "Librarian", job: "Finds the rules that apply", summary: `Matched ${records.length} of ${KNOWLEDGE.length} records`, details: records.map((r) => `${r.id} ${r.title}`) },
    { agent: "Matchmaker", job: "Scores and ranks substitutes", summary: ready ? `Scored ${decision.options.length} substitutes on 6 factors` : "Waiting for the missing details", details: decision.memoryApplied },
    { agent: "Hall Monitor", job: "Checks rules, conflicts and privacy", summary: guard.fatal ?? (ready ? `${blocked} blocked, ${usable.length} ready for review` : "No ranking to check yet"), details: guard.flags },
  ];
  return { fields, missing, options: guard.options, confidence, notSure, flags: [...notes, ...guard.flags], fatal: guard.fatal, kbIds, steps, memoryApplied: decision.memoryApplied, outcome };
}

/* ---------- Day plan: AI-assisted classroom preparation ---------- */
export interface DayPlan { blocks: { time: string; title: string; detail: string }[]; bring: string[]; kbIds: string[]; basis: string }
const LESSON: Record<string, [string, string, string]> = {
  Math: ["Five review problems on the board", "Model one worked example, then pairs practice", "Exit ticket: one problem, one sentence on the method"],
  Science: ["Question of the day: predict and explain", "Read a data table, then graph it in groups", "Exit ticket: one claim with evidence"],
  English: ["Ten minutes of silent reading", "Shared passage and discussion", "Written response to one question"],
  History: ["Source of the day: who made it, and why?", "Compare two short sources in pairs", "Exit ticket: which source is more reliable?"],
  Spanish: ["Vocabulary warm-up in pairs", "Short dialogue practice, then perform", "Exit ticket: five new words in sentences"],
  Art: ["Two-minute sketch warm-up", "Stations with paper and pencil", "Gallery walk and one kind comment"], Music: ["Rhythm echo warm-up", "Listening map of one piece", "Reflection: what changed in the music?"],
  PE: ["Stretch and light jog", "Four low-equipment stations", "Cool down and reflection"], "Computer Science": ["Trace a short program on paper", "Pair programming on the current task", "Exit ticket: one bug and its fix"],
  "Special Education": ["Visual schedule and check-in", "Small-group practice with short breaks", "Calm close and individual check-out"], Elementary: ["Morning meeting and calendar", "Reading block, then number games", "Story and a drawing of the day"],
};
export function buildDayPlan(r: CoverRequest, school: School): DayPlan {
  const [a, b, c] = LESSON[r.fields.subject ?? "Elementary"] ?? LESSON.Elementary;
  const [h, m] = school.startTime.split(":").map(Number), base = (r.fields.period === "afternoon" ? 12 * 60 : h * 60 + m);
  const at = (n: number) => { const x = base + n; return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`; };
  const notes = r.lessonNotes.trim();
  const kb = librarian({ fields: r.fields, highNeed: false, urgent: false, sensitive: false }).records.filter((x) => x.category === "lesson").map((x) => x.id);
  return {
    blocks: [
      { time: at(-20), title: "Arrive at the front office", detail: `Collect keys and the seating chart. ${school.routines}` },
      { time: at(0), title: "Attendance and warm-up", detail: a },
      { time: at(15), title: notes ? "Continue the teacher's lesson" : "Backup lesson", detail: notes || b },
      { time: at(35), title: "Practice", detail: notes ? b : "Repeat in smaller groups and circulate" },
      { time: at(50), title: "Close the lesson", detail: c },
      { time: at(60), title: "Repeat for later classes, then write the handover", detail: "Note what was covered and what to pick up next (KB-18)." },
    ],
    bring: ["Photo ID", ...(r.fields.needs.includes("Lab safety") ? ["Closed shoes for the lab"] : []), ...(r.fields.subject === "PE" ? ["Sports shoes"] : []), "Printed copy of this pass"],
    kbIds: kb, basis: notes ? "Built from the teacher's lesson notes." : "Not sure where the class left off, because no lesson notes were given. This is a backup lesson.",
  };
}
