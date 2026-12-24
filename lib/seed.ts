/** Fictional demo data. Dates are relative to the day the app is first opened. */
import type { CoverRequest, CredentialStatus, PermitType, RequestStatus, Role, State, Substitute, Zone } from "./types.ts";
import { frontOffice, isUsable, rollCall, sanitize } from "./agents.ts";
import { addDays, parse, schoolDay, today as realToday } from "./dates.ts";
import { label, log, nid, notify, onboardingSteps, scheduled, schoolOf, subName, titleOf } from "./store.ts";

export const EXAMPLE = "Ms. Rivera is out next Tuesday. We need cover for 7th grade science, someone Spanish-speaking if possible.";
export const EXAMPLE_NOTES = "Class is midway through ecosystems. Finish the food web on page 84, then start the energy pyramid worksheet.";

export function seed(today = realToday()): State {
  const at = (day: number, h = 9) => { const d = parse(schoolDay(today, day)); d.setHours(h, 15, 0, 0); const now = new Date(); return (d > now ? now : d).toISOString(); };
  const t0 = at(-20);
  const user = (id: string, name: string, role: Role, extra = {}) => ({ id, name, role, createdAt: t0, ...extra });
  type C = [CredentialStatus, number];
  const sub = (n: number, name: string, subjects: string[], g: [number, number], zone: Zone, skills: string[], permitType: PermitType, creds: [C, C, C], stats: [number, number], dayRate: number, fav: string[], off: number[] = []): Substitute => ({
    id: `SUB-${String(n).padStart(2, "0")}`, name, subjects, gradeMin: g[0], gradeMax: g[1], zone, skills, permitType,
    credentials: (["Teaching permit", "Background check", "Safeguarding training"] as const).map((kind, i) => ({ id: `CRD-${n}${"ABC"[i]}`, kind, status: creds[i][0], reference: `DEMO-${1000 + n * 10 + i}`, expires: addDays(today, creds[i][1]), updatedAt: t0 })),
    unavailable: off.map((d) => schoolDay(today, d)), completed: stats[0], offers: stats[1], dayRate, preferredSchoolIds: fav, createdAt: t0,
  });
  const v = (d: number): C => ["verified", d], ok: [C, C, C] = [v(400), v(320), v(210)];
  const s: State = {
    version: 1, seq: 100, lang: "en", currentUserId: "USR-01",
    users: [user("USR-01", "Dana Whitlock", "coordinator", { schoolId: "SCH-01" }), user("USR-02", "Marisol Quade", "substitute", { subId: "SUB-01" }), user("USR-03", "Theo Banerly", "admin"), user("USR-04", "Imani Frost", "coordinator", { schoolId: "SCH-03" }), user("USR-05", "Owen Tarrow", "substitute", { subId: "SUB-02" })],
    districts: [
      { id: "DST-01", name: "Maplebridge Unified (demo)", status: "live", steps: onboardingSteps(5, t0), createdAt: t0 },
      { id: "DST-02", name: "Fernhollow Schools (demo)", status: "in_progress", steps: onboardingSteps(3, t0), createdAt: t0 },
      { id: "DST-03", name: "Port Ellery District (demo)", status: "invited", steps: onboardingSteps(0, t0), createdAt: t0 }],
    schools: [
      { id: "SCH-01", name: "Larkspur Middle", districtId: "DST-01", zone: "Central", highNeed: false, startTime: "8:10", endTime: "15:00", preferredSubIds: ["SUB-01", "SUB-04"], routines: "Phones stay in lockers. Dismiss by table.", createdAt: t0 },
      { id: "SCH-02", name: "Quarry Hill High", districtId: "DST-01", zone: "North", highNeed: true, startTime: "7:45", endTime: "14:30", preferredSubIds: ["SUB-02"], routines: "Take attendance twice, at the bell and after ten minutes.", createdAt: t0 },
      { id: "SCH-03", name: "Willow Bend Elementary", districtId: "DST-01", zone: "South", highNeed: true, startTime: "8:30", endTime: "15:10", preferredSubIds: ["SUB-05"], routines: "Line up by class number. Snack is at 10:00.", createdAt: t0 },
      { id: "SCH-04", name: "Harbor Point K-8", districtId: "DST-01", zone: "East", highNeed: false, startTime: "8:20", endTime: "15:05", preferredSubIds: [], routines: "Use the blue hall pass for restroom breaks.", createdAt: t0 },
      { id: "SCH-05", name: "Fernhollow Academy", districtId: "DST-02", zone: "South", highNeed: false, startTime: "8:00", endTime: "14:50", preferredSubIds: ["SUB-08"], routines: "Homeroom starts with announcements.", createdAt: t0 }],
    subs: [
      sub(1, "Marisol Quade", ["Science", "Math"], [5, 9], "Central", ["Spanish-speaking", "Lab safety"], "long-term", ok, [46, 48], 182, ["SCH-01"]),
      sub(2, "Owen Tarrow", ["Math", "Computer Science"], [6, 12], "North", ["First aid"], "long-term", ok, [38, 42], 190, ["SCH-02"]),
      sub(3, "Priya Lindqvist", ["English", "History"], [6, 12], "Central", ["Bangla-speaking"], "day-to-day", ok, [29, 31], 165, ["SCH-01", "SCH-02"]),
      sub(4, "Caleb Osei-Hart", ["Science"], [6, 12], "North", ["Lab safety", "First aid"], "long-term", [v(400), v(21), v(210)], [51, 60], 188, []),
      sub(5, "Greta Moonfield", ["Elementary", "Special Education"], [0, 5], "South", ["Special education experience", "Sign language"], "long-term", ok, [63, 65], 178, ["SCH-03"]),
      sub(6, "Rafiq Delmar", ["Elementary", "English"], [0, 6], "South", ["Bangla-speaking", "First aid"], "day-to-day", ok, [22, 27], 160, ["SCH-03", "SCH-05"], [6]),
      sub(7, "Hollis Archer", ["PE", "Science"], [4, 10], "East", ["First aid"], "day-to-day", [v(300), ["pending", 300], v(100)], [0, 0], 155, ["SCH-04"]),
      sub(8, "Noor Castellane", ["Spanish", "English"], [6, 12], "South", ["Spanish-speaking"], "day-to-day", ok, [17, 20], 168, ["SCH-05"]),
      sub(9, "Bram Whitcombe", ["History", "Art"], [5, 12], "East", [], "day-to-day", [["expired", -12], v(180), v(90)], [33, 40], 162, []),
      sub(10, "Sunniva Pell", ["Art", "Elementary"], [0, 8], "Central", ["Sign language"], "day-to-day", [v(250), v(150), ["expired", -5]], [12, 14], 158, ["SCH-04"]),
      sub(11, "Tomas Everly", ["Math", "Science"], [7, 12], "East", ["Lab safety"], "day-to-day", ok, [25, 34], 170, ["SCH-02"], [4, 5]),
      sub(12, "Adaeze Rowntree", ["Special Education", "Elementary"], [0, 8], "North", ["Special education experience", "First aid"], "long-term", ok, [41, 43], 184, [])],
    requests: [], recommendations: [], approvals: [], notifications: [], pay: [], drafts: [], audit: [],
    preferences: { "USR-01": { enabled: true, items: [{ id: "PRF-01", kind: "skill", value: "Lab safety", active: true, source: "stated", createdAt: t0 }, { id: "PRF-02", kind: "substitute", value: "SUB-03", active: true, source: "learned", createdAt: t0 }] }, "USR-04": { enabled: true, items: [{ id: "PRF-03", kind: "zone", value: "South", active: true, source: "stated", createdAt: t0 }] } },
    rules: { weights: { subject: 30, grade: 15, distance: 12, reliability: 15, needs: 14, fit: 14 }, minScore: 50, dayPermitMaxDays: 20, expiryWarningDays: 30 },
  };
  for (const x of s.subs) if (!s.users.some((u) => u.subId === x.id)) s.users.push(user(`USR-${10 + Number(x.id.slice(4))}`, x.name, "substitute", { subId: x.id }));
  // Keep the science substitute free on the day the home page example asks for.
  const exampleDay = rollCall({ text: EXAMPLE, today }).fields.date;
  type Row = [number, string, string, string, string | undefined, number | undefined, number | undefined, number, string[], string, RequestStatus, number, string?];
  const rows: Row[] = [
    [-12, "USR-01", "SCH-01", "Mr. Aldous", "Math", 7, -9, 1, [], "Fractions review, workbook pages 40 to 42.", "completed", 7, "Finished page 41. Table 3 needs more time on unlike denominators."],
    [-11, "USR-04", "SCH-03", "Ms. Penrose", "Elementary", 2, -8, 2, [], "Read chapter three aloud, then the seed diary.", "completed", 16, "Chapter three done. The seed diaries are on the window shelf."],
    [-9, "USR-01", "SCH-02", "Ms. Voss", "Computer Science", 10, -6, 1, [], "Loops practice, tasks 4 to 7.", "completed", 7, "Most pairs reached task 6. Start with task 7."],
    [-7, "USR-01", "SCH-01", "Mr. Ferro", "English", 8, -4, 1, [], "Persuasive essay drafts.", "completed", 7, "Drafts are in the blue tray. Six students still need a conclusion."],
    [-5, "USR-04", "SCH-03", "Mr. Yarrow", "Special Education", 3, -2, 1, ["Special education experience"], "Follow the visual schedule on the wall.", "completed", 7, "The schedule went well. The sensory break at 11:00 helped."],
    [-3, "USR-01", "SCH-02", "Mr. Lund", "Math", 11, 1, 2, [], "Quadratics unit, lesson 5.", "confirmed", 0],
    [-2, "USR-04", "SCH-03", "Ms. Oakes", "Elementary", 1, 2, 1, [], "Phonics set 12 and number bonds.", "confirmed", 0],
    [-2, "USR-01", "SCH-01", "Ms. Tran-Bell", "Science", 6, 3, 1, ["Lab safety"], "Density stations. All materials are on the cart.", "confirmed", 0],
    [-1, "USR-01", "SCH-01", "Mr. Aldous", "Math", 8, 7, 1, [], "Start linear graphs, slides 1 to 9.", "approved", 0],
    [-1, "USR-04", "SCH-05", "Ms. Ibarra", "Spanish", 9, 5, 1, [], "", "approved", 0],
    [-1, "USR-01", "SCH-02", "Dr. Keller", "History", 10, 4, 1, [], "Compare the two letters in packet B.", "pending_approval", 0],
    [-1, "USR-04", "SCH-03", "Mr. Yarrow", "Special Education", 4, 6, 3, ["Sign language"], "", "pending_approval", 0],
    [0, "USR-01", "SCH-01", "Ms. Sorrel", "English", 7, 4, 1, [], "Poetry unit, lesson 2.", "pending_approval", 0],
    [0, "USR-04", "SCH-03", "Ms. Penrose", "Elementary", undefined, undefined, 1, [], "", "needs_info", 0],
    [0, "USR-01", "SCH-02", "Mr. Bright", "Music", 9, 6, 1, [], "Choir warm-ups and part two of the spring piece.", "no_match", 0],
    [-6, "USR-01", "SCH-04", "Mr. Dunmore", "Art", 5, -3, 1, [], "", "rejected", 0],
    [-4, "USR-04", "SCH-05", "Ms. Hale", "English", 9, -1, 1, [], "", "cancelled", 0],
  ];
  for (const [made, by, schoolId, teacher, subject, grade, day, days, needs, lessonNotes, want, hours, handover] of rows) {
    s.currentUserId = by;
    const date = day === undefined ? undefined : schoolDay(today, day === 3 && schoolDay(today, 3) === exampleDay ? 4 : day), created = at(made), id = nid(s, "REQ");
    const text = `${teacher} is out${date ? ` on ${date}` : ""}. We need ${subject} cover${grade === undefined ? "" : ` for grade ${grade}`}${days > 1 ? ` for ${days} days` : ""}${needs.length ? `, ideally ${needs.join(", ")}` : ""}.`;
    const r: CoverRequest = { id, text: sanitize(text).clean, schoolId, createdBy: by, fields: { subject, grade, date, days, period: "full", teacher, needs, reason: "Leave" }, missing: [], lessonNotes, status: want, declinedBy: [], createdAt: created, updatedAt: at(made, 11) };
    const out = frontOffice({ text, fields: r.fields, school: schoolOf(s, schoolId), subs: s.subs, requests: s.requests, rules: s.rules, preferences: s.preferences[by], today: date && date < today ? date : today, requestId: id });
    r.missing = out.missing; r.recommendationId = nid(s, "REC"); r.subId = want === "rejected" ? undefined : out.options.find((o) => isUsable(o, s.rules))?.subId;
    s.recommendations.push({ id: r.recommendationId, requestId: id, options: out.options, confidence: out.confidence, notSure: out.notSure, flags: out.flags, kbIds: out.kbIds, steps: out.steps, memoryApplied: out.memoryApplied, createdAt: created });
    if (handover) r.handover = handover;
    s.requests.unshift(r);
    log(s, "Request created", id, "Coordinator asked for cover", "none", want === "needs_info" || want === "no_match" ? want : "pending_approval", created);
    const decided = ["approved", "confirmed", "completed", "rejected"].includes(want), when = at(made, 11), su = s.users.find((u) => u.subId === r.subId && r.subId);
    if (decided) {
      s.currentUserId = "USR-03"; const no = want === "rejected", note = no ? "This class is joining a field trip, so cover is not needed." : "Agreed with the top suggestion";
      s.approvals.unshift({ id: nid(s, "APR"), requestId: id, decision: no ? "rejected" : "approved", subId: r.subId, override: false, note, by: "USR-03", at: when });
      log(s, no ? "Rejected" : "Approved", id, note, "pending_approval", no ? "rejected" : `approved, ${subName(s, r.subId)}`, when);
      notify(s, by, no ? `${id} was not approved` : `${subName(s, r.subId)} approved`, no ? note : titleOf(r), "/app#requests", when);
      if (su && !no) notify(s, su.id, "New job offer", `${titleOf(r)} at ${schoolOf(s, schoolId).name}.`, "/app#offers", when);
    }
    if (want === "pending_approval") notify(s, "USR-03", "Cover needs your approval", `${titleOf(r)}. Suggested: ${subName(s, r.subId)}.`, "/admin#approvals", created);
    if (want === "completed") {
      const x = s.subs.find((q) => q.id === r.subId)!, plan = scheduled(r), h = hours, hourly = Math.round((x.dayRate / 7) * 100) / 100, n = s.pay.length;
      const status = h > plan ? "flagged" : (["paid", "paid", "approved", "submitted"] as const)[Math.min(n, 3)];
      s.pay.unshift({ id: nid(s, "PAY"), requestId: id, subId: x.id, scheduledHours: plan, hours: h, hourly, amount: Math.round(h * hourly * 100) / 100, status, reason: h > plan ? `${h} hours claimed, ${plan} scheduled (KB-17)` : "Matches the schedule", createdAt: at(day!, 15), updatedAt: at(day!, 15) });
      log(s, "Job finished", id, "Hours and handover submitted", "confirmed", `completed, ${h} hours`, at(day!, 15));
    }
    if (want === "cancelled") log(s, "Request cancelled", id, "Cover no longer needed", "pending_approval", label("cancelled"), when);
  }
  s.notifications.forEach((n, i) => { n.read = i > 9; });
  const job = s.requests.find((r) => r.status === "confirmed")!, dt = at(-1);
  s.drafts = [
    { id: nid(s, "MSG"), requestId: job.id, to: subName(s, job.subId), purpose: "Confirm details", body: `Hello ${subName(s, job.subId)},\n\nThank you for covering ${titleOf(job)}. Please arrive 20 minutes before the bell.\n\nDana Whitlock`, status: "draft", createdBy: "USR-01", createdAt: dt, updatedAt: dt },
    { id: nid(s, "MSG"), requestId: s.requests[s.requests.length - 1].id, to: subName(s, s.requests[s.requests.length - 1].subId), purpose: "Thank and ask for handover", body: "Hello,\n\nThank you for covering Math, Grade 7. Your handover note was clear and helpful.\n\nDana Whitlock", status: "sent", createdBy: "USR-01", createdAt: dt, updatedAt: dt }];
  s.audit.sort((a, b) => b.at.localeCompare(a.at)); s.notifications.sort((a, b) => b.at.localeCompare(a.at)); s.currentUserId = "USR-01";
  return s;
}
