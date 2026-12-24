/** Pure store. Every action takes the state, checks role and transition, and returns a new state. */
import type { AuditEvent, CoverRequest, CredentialStatus, Draft, Lang, PrefItem, PrefKind, Recommendation, RequestFields, RequestStatus, Rules, State, User } from "./types.ts";
import { TRANSITIONS } from "./types.ts";
import { frontOffice, gradeLabel, isUsable, MAX_TEXT, sanitize, SUBJECTS } from "./agents.ts";
import { fmt, isValidDate, schoolDay, span, today as realToday } from "./dates.ts";

export interface Result { state: State; ok: boolean; message: string; id?: string }
export const STORAGE_KEY = "bellready:v1";
const fail = (state: State, message: string): Result => ({ state, ok: false, message });
const clone = (s: State): State => structuredClone(s);
export const nid = (s: State, p: string) => `${p}-${++s.seq}`;
export const me = (s: State): User => s.users.find((u) => u.id === s.currentUserId) ?? s.users[0];
export const subName = (s: State, id?: string) => s.subs.find((x) => x.id === id)?.name ?? "Nobody yet";
export const schoolOf = (s: State, id: string) => s.schools.find((x) => x.id === id) ?? s.schools[0];
export const recOf = (s: State, r: CoverRequest) => s.recommendations.find((x) => x.id === r.recommendationId);
export const titleOf = (r: CoverRequest) => `${r.fields.subject ?? "Class"}, ${gradeLabel(r.fields.grade)}`;
export const isLive = (r: CoverRequest) => ["needs_info", "no_match", "pending_approval", "approved", "confirmed"].includes(r.status);

export function log(s: State, action: string, entityId: string, why: string, before: string, after: string, at = new Date().toISOString()) {
  const u = me(s);
  const e: AuditEvent = { id: nid(s, "AUD"), at, actor: u.name, role: u.role, action, entityId, why, before, after };
  s.audit.unshift(e);
}
export function notify(s: State, userId: string, title: string, body: string, href: string, at = new Date().toISOString()) {
  s.notifications.unshift({ id: nid(s, "NTF"), userId, title, body, href, read: false, at });
}
const admins = (s: State) => s.users.filter((u) => u.role === "admin").map((u) => u.id);
const userOfSub = (s: State, subId?: string) => s.users.find((u) => u.subId === subId && subId)?.id;
function move(r: CoverRequest, to: RequestStatus): boolean {
  if (!TRANSITIONS[r.status].includes(to)) return false;
  r.status = to; r.updatedAt = new Date().toISOString(); return true;
}

function rank(s: State, r: CoverRequest, text: string, today: string) {
  const out = frontOffice({ text, fields: r.fields, school: schoolOf(s, r.schoolId), subs: s.subs, requests: s.requests, rules: s.rules, preferences: s.preferences[r.createdBy], today, requestId: r.id, declinedBy: r.declinedBy });
  const rec: Recommendation = { id: nid(s, "REC"), requestId: r.id, options: out.options, confidence: out.confidence, notSure: out.notSure, flags: out.flags, kbIds: out.kbIds, steps: out.steps, memoryApplied: out.memoryApplied, createdAt: new Date().toISOString() };
  s.recommendations = s.recommendations.filter((x) => x.requestId !== r.id).concat(rec);
  r.recommendationId = rec.id; r.missing = out.missing;
  r.subId = out.outcome === "ranked" ? out.options.find((o) => isUsable(o, s.rules))?.subId : undefined;
  return out;
}
const statusFor = { ranked: "pending_approval", needs_info: "needs_info", no_match: "no_match" } as const;

export function checkFields(f: RequestFields, today: string): string | undefined {
  if (f.subject !== undefined && !SUBJECTS.includes(f.subject)) return "Choose a subject from the list.";
  if (f.grade !== undefined && (!Number.isInteger(f.grade) || f.grade < 0 || f.grade > 12)) return "Grade must be between K and 12.";
  if (f.date !== undefined && !isValidDate(f.date)) return "Enter a real date.";
  if (f.date && f.date < today) return "That date is in the past. Choose today or a later school day.";
  if (f.date && schoolDay(f.date, 0) !== f.date) return "That date is a weekend. Choose a school day.";
  if (!Number.isInteger(f.days) || f.days < 1 || f.days > 90) return "Days must be a whole number from 1 to 90.";
}

export interface SubmitInput { text: string; schoolId: string; lessonNotes?: string; fields: RequestFields }
export function submitRequest(state: State, input: SubmitInput, today = realToday()): Result {
  const u = me(state);
  if (u.role === "substitute") return fail(state, "Substitutes can't request cover. Switch to the school coordinator.");
  const text = input.text.trim();
  if (!text) return fail(state, "Describe the class that needs cover first.");
  if (text.length > MAX_TEXT) return fail(state, `Keep the request under ${MAX_TEXT} characters. This one has ${text.length}.`);
  if ((input.lessonNotes ?? "").length > MAX_TEXT) return fail(state, `Keep the lesson notes under ${MAX_TEXT} characters.`);
  const bad = checkFields(input.fields, today);
  if (bad) return fail(state, bad);
  const f = input.fields;
  const dup = state.requests.find((r) => isLive(r) && r.schoolId === input.schoolId && r.fields.subject === f.subject && r.fields.grade === f.grade && r.fields.date === f.date && r.fields.period === f.period && (r.fields.teacher ?? "") === (f.teacher ?? "") && (f.date !== undefined || r.text === sanitize(text).clean));
  if (dup) return fail(state, `This looks like a duplicate of ${dup.id}, so it was not sent. Open that request instead.`);
  const s = clone(state), now = new Date().toISOString();
  const r: CoverRequest = { id: nid(s, "REQ"), text: sanitize(text).clean, schoolId: input.schoolId, createdBy: u.id, fields: f, missing: [], lessonNotes: sanitize(input.lessonNotes ?? "").clean, status: "needs_info", declinedBy: [], createdAt: now, updatedAt: now };
  s.requests.unshift(r);
  const out = rank(s, r, text, today);
  r.status = statusFor[out.outcome];
  log(s, "Request created", r.id, "Coordinator asked for cover", "none", r.status);
  if (r.status === "pending_approval") for (const a of admins(s)) notify(s, a, "Cover needs your approval", `${titleOf(r)} on ${fmt(f.date!)}. Suggested: ${subName(s, r.subId)}.`, "/admin#approvals");
  return { state: s, ok: true, id: r.id, message: r.status === "pending_approval" ? `${r.id} sent to the district for approval.` : r.status === "no_match" ? `${r.id} saved, but nobody passes every check yet.` : `${r.id} saved. It needs more details.` };
}

export function editRequest(state: State, id: string, fields: RequestFields, lessonNotes: string, today = realToday()): Result {
  const cur = state.requests.find((r) => r.id === id); if (!cur) return fail(state, "That request no longer exists.");
  if (me(state).role === "substitute") return fail(state, "Substitutes can't edit requests.");
  if (!["needs_info", "no_match", "pending_approval"].includes(cur.status)) return fail(state, `${id} is already ${label(cur.status)}, so it can't be edited.`);
  const bad = checkFields(fields, today); if (bad) return fail(state, bad);
  if (lessonNotes.length > MAX_TEXT) return fail(state, `Keep the lesson notes under ${MAX_TEXT} characters.`);
  const s = clone(state), r = s.requests.find((x) => x.id === id)!, before = `${titleOf(r)}, ${r.fields.date ?? "no date"}, ${r.fields.days} day(s), ${r.status}`;
  r.fields = fields; r.lessonNotes = sanitize(lessonNotes).clean;
  const out = rank(s, r, r.text, today); move(r, statusFor[out.outcome]);
  log(s, "Request edited and re-ranked", id, "Details changed", before, `${titleOf(r)}, ${fields.date ?? "no date"}, ${fields.days} day(s), ${r.status}`);
  if (r.status === "pending_approval" && cur.status !== "pending_approval") for (const a of admins(s)) notify(s, a, "Cover needs your approval", `${titleOf(r)}. Suggested: ${subName(s, r.subId)}.`, "/admin#approvals");
  return { state: s, ok: true, id, message: `${id} re-ranked. Status: ${label(r.status)}.` };
}

export function chooseOption(state: State, id: string, subId: string): Result {
  const cur = state.requests.find((r) => r.id === id);
  if (!cur || cur.status !== "pending_approval") return fail(state, "Only requests waiting for approval can change substitute.");
  if (me(state).role === "substitute") return fail(state, "Substitutes can't change the proposal.");
  const o = recOf(state, cur)?.options.find((x) => x.subId === subId);
  if (!o || o.blocks.length) return fail(state, `${subName(state, subId)} is blocked: ${o?.blocks[0] ?? "not ranked"}.`);
  const s = clone(state), r = s.requests.find((x) => x.id === id)!;
  log(s, "Proposed substitute changed", id, "Human choice over the ranking", subName(s, r.subId), subName(s, subId)); r.subId = subId; r.updatedAt = new Date().toISOString();
  return { state: s, ok: true, message: `${subName(s, subId)} is now proposed for ${id}.` };
}

export function decide(state: State, id: string, decision: "approved" | "rejected", opts: { note?: string; subId?: string } = {}, today = realToday()): Result {
  if (me(state).role !== "admin") return fail(state, "Only the district admin can approve or reject.");
  const cur = state.requests.find((r) => r.id === id); if (!cur) return fail(state, "That request no longer exists.");
  if (cur.status !== "pending_approval") return fail(state, `${id} is already ${label(cur.status)}. Nothing was changed.`);
  const note = (opts.note ?? "").trim().slice(0, 500);
  if (decision === "rejected" && !note) return fail(state, "Give a short reason for rejecting, so the school knows what to change.");
  const s = clone(state), r = s.requests.find((x) => x.id === id)!, subId = opts.subId ?? r.subId, old = recOf(s, r);
  const topId = old?.options.find((o) => isUsable(o, s.rules))?.subId, override = decision === "approved" && subId !== topId;
  if (decision === "approved") {
    // Re-check at approval time: credentials or bookings may have changed since ranking.
    const out = frontOffice({ text: r.text, fields: r.fields, school: schoolOf(s, r.schoolId), subs: s.subs, requests: s.requests, rules: s.rules, today, requestId: id, declinedBy: r.declinedBy });
    if (out.fatal) return fail(state, out.fatal);
    const o = out.options.find((x) => x.subId === subId);
    if (!o || o.blocks.length) return fail(state, `Can't approve ${subName(state, subId)}: ${o?.blocks[0] ?? "not ranked"}. Choose someone else.`);
    if (override && !note) return fail(state, "You picked someone other than the top suggestion. Add a short reason.");
    r.subId = subId;
  }
  move(r, decision);
  s.approvals.unshift({ id: nid(s, "APR"), requestId: id, decision, subId: decision === "approved" ? subId : undefined, override, note, by: me(s).id, at: new Date().toISOString() });
  log(s, decision === "approved" ? (override ? "Approved with override" : "Approved") : "Rejected", id, note || "Agreed with the top suggestion", "pending_approval", decision === "approved" ? `approved, ${subName(s, subId)}` : "rejected");
  if (decision === "approved") {
    notify(s, r.createdBy, `${subName(s, subId)} approved`, `${titleOf(r)} on ${fmt(r.fields.date!)}. Waiting for them to accept.`, "/app#requests");
    s.subs.find((x) => x.id === subId)!.offers++;
    const su = userOfSub(s, subId); if (su) notify(s, su, "New job offer", `${titleOf(r)} at ${schoolOf(s, r.schoolId).name}, ${fmt(r.fields.date!)}.`, "/app#offers");
    const p = (s.preferences[r.createdBy] ??= { enabled: true, items: [] });
    if (p.enabled && !p.items.some((x) => x.kind === "substitute" && x.value === subId)) p.items.push({ id: nid(s, "PRF"), kind: "substitute", value: subId!, active: true, source: "learned", createdAt: new Date().toISOString() });
  } else notify(s, r.createdBy, `${id} was not approved`, note, "/app#requests");
  return { state: s, ok: true, message: decision === "approved" ? `Approved. ${subName(s, subId)} and the school have been notified.` : `${id} rejected and the school has been notified.` };
}

export function respondOffer(state: State, id: string, accept: boolean, today = realToday()): Result {
  const u = me(state), cur = state.requests.find((r) => r.id === id);
  if (!cur || cur.status !== "approved") return fail(state, "This offer is no longer open.");
  if (u.role !== "substitute" || u.subId !== cur.subId) return fail(state, "Only the offered substitute can answer.");
  const s = clone(state), r = s.requests.find((x) => x.id === id)!, name = u.name;
  if (accept) { move(r, "confirmed"); log(s, "Offer accepted", id, "Substitute accepted", "approved", "confirmed"); }
  else {
    r.declinedBy.push(u.subId!); const out = rank(s, r, r.text, today); move(r, out.outcome === "ranked" ? "pending_approval" : "no_match");
    log(s, "Offer declined", id, "Substitute declined, request re-ranked", `approved, ${name}`, `${r.status}, ${subName(s, r.subId)}`);
  }
  for (const to of [r.createdBy, ...admins(s)]) notify(s, to, accept ? `${name} accepted ${id}` : `${name} declined ${id}`, accept ? "The class is covered." : r.status === "pending_approval" ? `Next suggestion: ${subName(s, r.subId)}.` : "Nobody else passes every check.", to === r.createdBy ? "/app#requests" : "/admin#approvals");
  return { state: s, ok: true, message: accept ? "Accepted. Your Ready-to-Teach Pass is open below." : "Declined. The district has the next suggestion." };
}

export function cancelRequest(state: State, id: string): Result {
  const cur = state.requests.find((r) => r.id === id); if (!cur) return fail(state, "That request no longer exists.");
  if (me(state).role === "substitute") return fail(state, "Substitutes can't cancel requests.");
  if (!TRANSITIONS[cur.status].includes("cancelled")) return fail(state, `${id} is already ${label(cur.status)}.`);
  const s = clone(state), r = s.requests.find((x) => x.id === id)!, before = r.status; move(r, "cancelled");
  log(s, "Request cancelled", id, "Cover no longer needed", before, "cancelled");
  const su = userOfSub(s, r.subId); if (su && ["approved", "confirmed"].includes(before)) notify(s, su, `${id} was cancelled`, "You are free that day.", "/app#offers");
  return { state: s, ok: true, message: `${id} cancelled.` };
}

export const scheduled = (r: CoverRequest) => (r.fields.period === "full" ? 7 : 3.5) * r.fields.days;
export function finishJob(state: State, id: string, hours: number, handover: string): Result {
  const u = me(state), cur = state.requests.find((r) => r.id === id);
  if (!cur || cur.status !== "confirmed") return fail(state, "Only a confirmed job can be finished.");
  if (u.role !== "substitute" || u.subId !== cur.subId) return fail(state, "Only the assigned substitute can finish this job.");
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24 * cur.fields.days) return fail(state, "Enter the hours you worked, above 0.");
  if (!handover.trim()) return fail(state, "Write a short handover so the teacher can carry on.");
  if (handover.length > MAX_TEXT) return fail(state, `Keep the handover under ${MAX_TEXT} characters.`);
  const s = clone(state), r = s.requests.find((x) => x.id === id)!, sub = s.subs.find((x) => x.id === r.subId)!, now = new Date().toISOString();
  move(r, "completed"); r.handover = sanitize(handover).clean; sub.completed++;
  const hourly = Math.round((sub.dayRate / 7) * 100) / 100, plan = scheduled(r), over = hours > plan;
  s.pay.unshift({ id: nid(s, "PAY"), requestId: id, subId: sub.id, scheduledHours: plan, hours, hourly, amount: Math.round(hours * hourly * 100) / 100, status: over ? "flagged" : "submitted", reason: over ? `${hours} hours claimed, ${plan} scheduled (KB-17)` : "Matches the schedule", createdAt: now, updatedAt: now });
  log(s, "Job finished", id, "Hours and handover submitted", "confirmed", `completed, ${hours} hours`);
  notify(s, r.createdBy, `Handover ready for ${id}`, r.handover.slice(0, 120), "/app#requests");
  for (const a of admins(s)) notify(s, a, over ? "Pay claim flagged" : "Pay claim to approve", `${sub.name}: ${hours} hours on ${id}.`, "/admin#payroll");
  return { state: s, ok: true, message: over ? "Sent. The hours are above schedule, so the district will review them." : "Sent. Your hours are with the district." };
}

export function decidePay(state: State, id: string, to: "approved" | "paid", note = "", correct = false): Result {
  if (me(state).role !== "admin") return fail(state, "Only the district admin can approve pay.");
  const cur = state.pay.find((p) => p.id === id); if (!cur) return fail(state, "That pay record no longer exists.");
  if (to === "approved" && !["submitted", "flagged"].includes(cur.status)) return fail(state, `${id} is already ${cur.status}.`);
  if (to === "paid" && cur.status !== "approved") return fail(state, cur.status === "paid" ? `${id} is already paid.` : "Approve this record before marking it paid.");
  if (to === "approved" && cur.status === "flagged" && !correct && !note.trim()) return fail(state, "This claim is above schedule. Add a reason, or correct it to the schedule.");
  const s = clone(state), p = s.pay.find((x) => x.id === id)!, before = `${p.status}, ${p.hours} hours`;
  if (correct) { p.hours = p.scheduledHours; p.amount = Math.round(p.hours * p.hourly * 100) / 100; p.reason = "Corrected to the schedule"; } else if (note.trim()) p.reason = note.trim().slice(0, 300);
  p.status = to; p.updatedAt = new Date().toISOString();
  log(s, to === "paid" ? "Marked paid (simulated)" : correct ? "Pay corrected and approved" : "Pay approved", id, p.reason, before, `${to}, ${p.hours} hours`);
  const su = userOfSub(s, p.subId); if (su) notify(s, su, to === "paid" ? "Payment recorded" : "Hours approved", `$${p.amount.toFixed(2)} for ${p.requestId}. ${p.reason}.`, "/app#offers");
  return { state: s, ok: true, message: to === "paid" ? "Marked paid. No real money moved." : `Approved $${p.amount.toFixed(2)}.` };
}

export function setCredential(state: State, subId: string, credId: string, status: CredentialStatus, expires: string, note: string): Result {
  if (me(state).role !== "admin") return fail(state, "Only the district admin can verify credentials.");
  if (!isValidDate(expires)) return fail(state, "Enter a real expiry date.");
  if (status === "verified" && expires < realToday()) return fail(state, "That expiry date has passed, so it can't be verified.");
  if (!note.trim()) return fail(state, "Say how you checked this credential.");
  const s = clone(state), sub = s.subs.find((x) => x.id === subId), c = sub?.credentials.find((x) => x.id === credId); if (!sub || !c) return fail(state, "That credential no longer exists.");
  const before = `${c.status}, expires ${c.expires}`; c.status = status; c.expires = expires; c.updatedAt = new Date().toISOString();
  log(s, `${c.kind} updated`, subId, note.trim().slice(0, 300), before, `${status}, expires ${expires}`);
  const su = userOfSub(s, subId); if (su) notify(s, su, `${c.kind}: ${status}`, note.trim().slice(0, 120), "/app#offers");
  return { state: s, ok: true, message: `${sub.name}'s ${c.kind.toLowerCase()} is now ${status}.` };
}

const STEPS: [string, string][] = [["Confirm district contact", "Someone must own approvals"], ["Set day limits and minimum score", "Rules drive every ranking"], ["Import schools", "Requests need a school"], ["Import substitutes and credentials", "Nobody is ranked without records"], ["Run a test request", "Proves the flow before go-live"]];
export const onboardingSteps = (done: number, at: string) => STEPS.map(([l, why], i) => ({ id: `S${i + 1}`, label: l, why, done: i < done, ...(i < done ? { doneAt: at } : {}) }));
export function addDistrict(state: State, name: string): Result {
  if (me(state).role !== "admin") return fail(state, "Only the district admin can add districts.");
  const n = name.trim(); if (n.length < 3 || n.length > 60) return fail(state, "District name must be 3 to 60 characters.");
  if (state.districts.some((d) => d.name.toLowerCase() === n.toLowerCase())) return fail(state, `${n} is already on the list.`);
  const s = clone(state), id = nid(s, "DST"); s.districts.push({ id, name: n, status: "invited", steps: onboardingSteps(0, ""), createdAt: new Date().toISOString() });
  log(s, "District added", id, "Onboarding started", "none", "invited"); return { state: s, ok: true, id, message: `${n} added. Work through the five steps to go live.` };
}
export function toggleStep(state: State, districtId: string, stepId: string): Result {
  if (me(state).role !== "admin") return fail(state, "Only the district admin can update onboarding.");
  const s = clone(state), d = s.districts.find((x) => x.id === districtId), i = d?.steps.findIndex((x) => x.id === stepId) ?? -1; if (!d || i < 0) return fail(state, "That step no longer exists.");
  if (!d.steps[i].done && d.steps.slice(0, i).some((x) => !x.done)) return fail(state, "Finish the earlier steps first.");
  if (d.steps[i].done && d.steps.slice(i + 1).some((x) => x.done)) return fail(state, "Reopen the later steps first.");
  const before = d.status, st = d.steps[i]; st.done = !st.done; st.doneAt = st.done ? new Date().toISOString() : undefined;
  const n = d.steps.filter((x) => x.done).length; d.status = n === d.steps.length ? "live" : n ? "in_progress" : "invited";
  log(s, st.done ? "Onboarding step done" : "Onboarding step reopened", d.id, st.label, before, d.status);
  return { state: s, ok: true, message: d.status === "live" ? `${d.name} is live.` : `${n} of ${d.steps.length} steps done.` };
}

export function togglePreferredSub(state: State, schoolId: string, subId: string): Result {
  if (me(state).role === "substitute") return fail(state, "Only schools can change this list.");
  const s = clone(state), sc = s.schools.find((x) => x.id === schoolId); if (!sc) return fail(state, "That school no longer exists.");
  const has = sc.preferredSubIds.includes(subId); sc.preferredSubIds = has ? sc.preferredSubIds.filter((x) => x !== subId) : [...sc.preferredSubIds, subId];
  log(s, "School preference changed", schoolId, "Classroom preferences", has ? `${subName(s, subId)} preferred` : "not listed", has ? "not listed" : `${subName(s, subId)} preferred`);
  return { state: s, ok: true, message: has ? `${subName(s, subId)} removed from the preferred list.` : `${subName(s, subId)} added to the preferred list.` };
}
export function setRoutines(state: State, schoolId: string, routines: string): Result {
  if (me(state).role === "substitute") return fail(state, "Only schools can change routines.");
  if (!routines.trim() || routines.length > 400) return fail(state, "Routines must be 1 to 400 characters.");
  const s = clone(state), sc = s.schools.find((x) => x.id === schoolId)!; log(s, "Classroom routines changed", schoolId, "Classroom preferences", sc.routines, routines.trim()); sc.routines = sanitize(routines).clean;
  return { state: s, ok: true, message: "Routines saved. New passes will use them." };
}
export function togglePreferredSchool(state: State, schoolId: string): Result {
  const u = me(state); if (u.role !== "substitute") return fail(state, "Only substitutes can change this list.");
  const s = clone(state), sub = s.subs.find((x) => x.id === u.subId)!, has = sub.preferredSchoolIds.includes(schoolId);
  sub.preferredSchoolIds = has ? sub.preferredSchoolIds.filter((x) => x !== schoolId) : [...sub.preferredSchoolIds, schoolId];
  log(s, "Substitute preference changed", sub.id, "Classroom preferences", has ? "preferred" : "not listed", has ? "not listed" : `prefers ${schoolOf(s, schoolId).name}`);
  return { state: s, ok: true, message: "Preference saved." };
}
export function toggleUnavailable(state: State, date: string): Result {
  const u = me(state); if (u.role !== "substitute") return fail(state, "Only substitutes can change their availability.");
  if (!isValidDate(date) || date < realToday()) return fail(state, "Choose today or a later date.");
  const s = clone(state), sub = s.subs.find((x) => x.id === u.subId)!, has = sub.unavailable.includes(date);
  sub.unavailable = has ? sub.unavailable.filter((d) => d !== date) : [...sub.unavailable, date].sort();
  log(s, "Availability changed", sub.id, date, has ? "unavailable" : "available", has ? "available" : "unavailable");
  return { state: s, ok: true, message: `${fmt(date)} marked ${has ? "available" : "unavailable"}.` };
}

/* Memory */
const prefs = (s: State) => (s.preferences[s.currentUserId] ??= { enabled: true, items: [] });
export function setMemory(state: State, enabled: boolean): Result { const s = clone(state); prefs(s).enabled = enabled; log(s, "Memory switched", s.currentUserId, "User choice", enabled ? "off" : "on", enabled ? "on" : "off"); return { state: s, ok: true, message: enabled ? "Memory is on." : "Memory is off. Rankings ignore it." }; }
export function savePref(state: State, item: { id?: string; kind: PrefKind; value: string; active?: boolean }): Result {
  const s = clone(state), p = prefs(s); if (!item.value) return fail(state, "Choose a value first.");
  if (p.items.some((x) => x.id !== item.id && x.kind === item.kind && x.value === item.value)) return fail(state, "That preference is already saved.");
  const old = p.items.find((x) => x.id === item.id);
  if (old) { log(s, "Memory edited", old.id, "User choice", `${old.kind}: ${old.value}, ${old.active ? "on" : "off"}`, `${item.kind}: ${item.value}, ${item.active ?? old.active ? "on" : "off"}`); old.kind = item.kind; old.value = item.value; old.active = item.active ?? old.active; }
  else { const n: PrefItem = { id: nid(s, "PRF"), kind: item.kind, value: item.value, active: true, source: "stated", createdAt: new Date().toISOString() }; p.items.push(n); log(s, "Memory added", n.id, "User choice", "none", `${n.kind}: ${n.value}`); }
  return { state: s, ok: true, message: "Memory saved." };
}
export function deletePref(state: State, id?: string): Result { const s = clone(state), p = prefs(s), n = p.items.length; p.items = id ? p.items.filter((x) => x.id !== id) : []; log(s, "Memory deleted", id ?? s.currentUserId, "User choice", `${n} items`, `${p.items.length} items`); return { state: s, ok: true, message: id ? "Preference deleted." : "All memory deleted." }; }

/* Drafts */
export const PURPOSES = ["Offer the job", "Confirm details", "Thank and ask for handover", "Tell the school there is a delay"];
export function createDraft(state: State, requestId: string, purpose: string): Result {
  if (me(state).role === "substitute") return fail(state, "Messages are written by schools and the district.");
  const r = state.requests.find((x) => x.id === requestId); if (!r || !PURPOSES.includes(purpose)) return fail(state, "Choose a request and a purpose.");
  if (purpose !== PURPOSES[3] && !r.subId) return fail(state, `Not sure who to write to: ${requestId} has no substitute yet.`);
  const s = clone(state), sc = schoolOf(s, r.schoolId), n = subName(s, r.subId), d = r.fields.date ? fmt(r.fields.date) : "a date to be confirmed", what = `${titleOf(r)} at ${sc.name} on ${d}`;
  const body = purpose === PURPOSES[0] ? `Hello ${n},\n\nWould you like to cover ${what}? It runs for ${r.fields.days} school day(s) and starts at ${sc.startTime}. ${r.lessonNotes ? "The teacher left lesson notes." : "A backup lesson is ready."}\n\nPlease accept or decline in BellReady.\n\n${me(s).name}`
    : purpose === PURPOSES[1] ? `Hello ${n},\n\nHere are the details for ${what}. Please arrive 20 minutes before ${sc.startTime}. ${sc.routines}\n\n${me(s).name}`
    : purpose === PURPOSES[2] ? `Hello ${n},\n\nThank you for covering ${what}. Please add a short handover: what you covered, and what comes next.\n\n${me(s).name}`
    : `Hello ${sc.name},\n\nWe are still looking for cover for ${what}. ${recOf(s, r)?.notSure ?? "A suggestion is waiting for approval."} We will update you as soon as this changes.\n\n${me(s).name}`;
  const at = new Date().toISOString(), draft: Draft = { id: nid(s, "MSG"), requestId, to: purpose === PURPOSES[3] ? sc.name : n, purpose, body, status: "draft", createdBy: s.currentUserId, createdAt: at, updatedAt: at };
  s.drafts.unshift(draft); log(s, "Message drafted", draft.id, purpose, "none", "draft"); return { state: s, ok: true, id: draft.id, message: "Draft ready. Read it before you approve it." };
}
export function updateDraft(state: State, id: string, to: Draft["status"], body?: string): Result {
  if (me(state).role === "substitute") return fail(state, "Messages are written by schools and the district.");
  const s = clone(state), d = s.drafts.find((x) => x.id === id); if (!d) return fail(state, "That draft no longer exists.");
  const ok = { draft: ["draft", "approved", "discarded"], approved: ["draft", "sent", "discarded"], sent: [], discarded: [] }[d.status] as string[];
  if (!ok.includes(to)) return fail(state, to === "sent" ? "Approve the draft before sending it." : `This message is already ${d.status}.`);
  if (body !== undefined) { if (!body.trim() || body.length > 2000) return fail(state, "The message must be 1 to 2,000 characters."); d.body = body; }
  const before = d.status; d.status = to; d.updatedAt = new Date().toISOString(); log(s, to === "sent" ? "Message sent (simulated)" : `Message ${to}`, id, d.purpose, before, to);
  if (to === "sent") { const r = s.requests.find((x) => x.id === d.requestId), t = d.purpose === PURPOSES[3] ? r?.createdBy : userOfSub(s, r?.subId); if (t) notify(s, t, `Message: ${d.purpose}`, d.body.slice(0, 140), "/app"); }
  return { state: s, ok: true, message: to === "sent" ? "Sent inside this demo. No email or text left the browser." : to === "draft" ? "Draft saved." : `Message ${to}.` };
}

/* Admin and session */
export function setRules(state: State, rules: Rules): Result {
  if (me(state).role !== "admin") return fail(state, "Only the district admin can change agent rules.");
  const w = Object.values(rules.weights);
  if (w.some((x) => !Number.isFinite(x) || x < 0 || x > 100) || w.every((x) => x === 0)) return fail(state, "Weights must be 0 to 100, with at least one above 0.");
  if (!(rules.minScore >= 0 && rules.minScore <= 100) || !(rules.dayPermitMaxDays >= 1 && rules.dayPermitMaxDays <= 90) || !(rules.expiryWarningDays >= 1 && rules.expiryWarningDays <= 365)) return fail(state, "One of the limits is out of range.");
  const s = clone(state), str = (r: Rules) => `${Object.entries(r.weights).map(([k, v]) => `${k} ${v}`).join(", ")}; min ${r.minScore}; permit ${r.dayPermitMaxDays} days`; log(s, "Agent rules changed", "RULES", "Admin update", str(s.rules), str(rules)); s.rules = rules;
  return { state: s, ok: true, message: "Rules saved. New and edited requests will use them." };
}
export function switchUser(state: State, id: string): Result {
  const u = state.users.find((x) => x.id === id); if (!u) return fail(state, "Unknown user."); if (u.id === state.currentUserId) return { state, ok: true, message: `You are already ${u.name}.` };
  const s = clone(state), from = me(s).name; s.currentUserId = id; log(s, "Role switched (demo)", id, "Demo role switch, not a sign-in", from, u.name); return { state: s, ok: true, message: `You are now ${u.name}, ${u.role}.` };
}
export function markRead(state: State, id?: string): Result { const s = clone(state); s.notifications.forEach((n) => { if (n.userId === s.currentUserId && (!id || n.id === id)) n.read = true; }); return { state: s, ok: true, message: id ? "Marked as read." : "All marked as read." }; }
export function setLang(state: State, lang: Lang): Result { const s = clone(state); s.lang = lang; return { state: s, ok: true, message: "" }; }
/** Permanently removes activity and personal data. Fictional schools and substitutes stay so the app still works. */
export function deleteAll(state: State): Result {
  const s = clone(state); s.requests = []; s.recommendations = []; s.approvals = []; s.notifications = []; s.preferences = {}; s.pay = []; s.drafts = []; s.audit = [];
  return { state: s, ok: true, message: "Deleted. Requests, memory, pay, messages, notifications and the log are gone from this browser." };
}

/* Alerts */
export interface Alert { id: string; level: "high" | "medium"; title: string; why: string; href: string }
export function alerts(s: State, today = realToday()): Alert[] {
  const a: Alert[] = [];
  for (const r of s.requests) if (["needs_info", "no_match", "pending_approval", "approved"].includes(r.status) && r.fields.date) {
    if (r.fields.date < today) a.push({ id: `late-${r.id}`, level: "high", title: `${r.id} passed without confirmed cover`, why: `The class was on ${fmt(r.fields.date)} and the status is still ${label(r.status)}.`, href: "/app#requests" });
    else if (r.fields.date <= schoolDay(today, 1)) a.push({ id: `soon-${r.id}`, level: "high", title: `${r.id} starts soon without confirmed cover`, why: `${titleOf(r)} is on ${fmt(r.fields.date)} and the status is ${label(r.status)}.`, href: "/app#requests" });
    else if (r.status === "no_match") a.push({ id: `none-${r.id}`, level: "medium", title: `${r.id} has no eligible substitute`, why: "Nobody passes every rule and the minimum score.", href: "/app#requests" });
  }
  for (const x of s.subs) for (const c of x.credentials) {
    const left = Math.round((new Date(c.expires + "T12:00").getTime() - new Date(today + "T12:00").getTime()) / 864e5);
    if (c.status !== "verified") a.push({ id: c.id, level: c.kind === "Background check" ? "high" : "medium", title: `${x.name}: ${c.kind.toLowerCase()} is ${c.status}`, why: c.kind === "Safeguarding training" ? "Raises a flag on every match (KB-05)." : "Blocked from all assignments until verified.", href: "/admin#credentials" });
    else if (left <= s.rules.expiryWarningDays) a.push({ id: c.id, level: left < 0 ? "high" : "medium", title: `${x.name}: ${c.kind.toLowerCase()} ${left < 0 ? "has expired" : `expires in ${left} days`}`, why: `The warning window is ${s.rules.expiryWarningDays} days.`, href: "/admin#credentials" });
  }
  for (const p of s.pay) if (p.status === "flagged") a.push({ id: p.id, level: "medium", title: `${p.id}: hours above schedule`, why: p.reason, href: "/admin#payroll" });
  const seen = new Map<string, string>();
  for (const r of s.requests) if (r.status === "pending_approval" && r.subId && r.fields.date) for (const d of span(r.fields.date, r.fields.days)) { const k = r.subId + d, o = seen.get(k); if (o && o !== r.id && !a.some((x) => x.id === `clash-${o}-${r.id}`)) a.push({ id: `clash-${o}-${r.id}`, level: "medium", title: `${o} and ${r.id} propose the same person`, why: `${subName(s, r.subId)} can only take one job on ${fmt(d)}. Approving one blocks the other (KB-04).`, href: "/admin#approvals" }); else if (!o) seen.set(k, r.id); }
  return a.sort((x, y) => Number(y.level === "high") - Number(x.level === "high"));
}

/* Export and load */
export const label = (s: string) => ({ needs_info: "needs details", no_match: "no match", pending_approval: "waiting for approval", in_progress: "in progress" } as Record<string, string>)[s] ?? s;
export function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]), esc = (v: unknown) => { let t = v === undefined || v === null ? "" : String(v); if (/^[=+\-@\t\r]/.test(t) && typeof v !== "number") t = "'" + t; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\r\n");
}
export const requestRows = (s: State) => s.requests.map((r) => ({ id: r.id, status: r.status, school: schoolOf(s, r.schoolId).name, subject: r.fields.subject, grade: r.fields.grade, date: r.fields.date, days: r.fields.days, substitute: r.subId ? subName(s, r.subId) : "", created: r.createdAt }));
export function validState(x: unknown): x is State {
  if (!x || typeof x !== "object") return false; const s = x as Record<string, unknown>;
  const arrays = ["users", "districts", "schools", "subs", "requests", "recommendations", "approvals", "notifications", "pay", "drafts", "audit"];
  if (s.version !== 1 || typeof s.seq !== "number" || !arrays.every((k) => Array.isArray(s[k]))) return false;
  const t = x as State;
  return !!t.preferences && !!t.rules?.weights && t.users.some((u) => u?.id === t.currentUserId) && t.schools.length > 0 && t.requests.every((r) => r?.id && r.fields && r.status in TRANSITIONS && Array.isArray(r.declinedBy)) && t.subs.every((u) => Array.isArray(u?.credentials));
}
export function load(raw: string | null, seed: () => State): { state: State; recovered: boolean } {
  if (raw === null) return { state: seed(), recovered: false };
  try { const x = JSON.parse(raw); if (validState(x)) return { state: x, recovered: false }; } catch { /* fall through to a clean copy */ }
  return { state: seed(), recovered: true };
}
/** What the current user may take with them: admins get the whole workspace, others get records about them. */
export function exportFor(s: State): Record<string, unknown> {
  const u = me(s), head = { app: "BellReady demo", exportedAt: new Date().toISOString(), user: u };
  if (u.role === "admin") return { ...head, state: s };
  const requests = s.requests.filter((r) => (u.role === "substitute" ? r.subId === u.subId && ["approved", "confirmed", "completed"].includes(r.status) : r.createdBy === u.id)), ids = new Set(requests.map((r) => r.id));
  return { ...head, profile: s.subs.find((x) => x.id === u.subId), requests, recommendations: u.role === "coordinator" ? s.recommendations.filter((r) => ids.has(r.requestId)) : [], notifications: s.notifications.filter((n) => n.userId === u.id), memory: s.preferences[u.id] ?? null, pay: s.pay.filter((p) => p.subId === u.subId && u.subId), drafts: s.drafts.filter((d) => d.createdBy === u.id), audit: s.audit.filter((a) => a.actor === u.name) };
}

/* Tier 3: supply outlook and fair coverage */
export interface OutlookDay { date: string; free: string[]; open: number; thin: boolean }
/** Who could take a one-day job in this subject on each of the next ten school days. */
export function outlook(s: State, subject: string, today = realToday()): OutlookDay[] {
  return span(today, 10).map((date) => {
    const busy = new Set(s.requests.filter((r) => ["approved", "confirmed"].includes(r.status) && r.fields.date && span(r.fields.date, r.fields.days).includes(date)).map((r) => r.subId));
    const free = s.subs.filter((x) => x.subjects.includes(subject) && !busy.has(x.id) && !x.unavailable.includes(date) && x.credentials.every((c) => c.kind === "Safeguarding training" || (c.status === "verified" && c.expires >= date))).map((x) => x.name);
    const open = s.requests.filter((r) => ["pending_approval", "no_match"].includes(r.status) && r.fields.subject === subject && r.fields.date && span(r.fields.date, r.fields.days).includes(date)).length;
    return { date, free, open, thin: free.length <= open };
  });
}
export interface Equity { high: { covered: number; total: number; rate: number }; other: { covered: number; total: number; rate: number }; gap: number }
export function equity(s: State): Equity {
  const group = (need: boolean) => { const l = s.requests.filter((r) => schoolOf(s, r.schoolId).highNeed === need && !["cancelled", "rejected"].includes(r.status)), covered = l.filter((r) => ["confirmed", "completed"].includes(r.status)).length; return { covered, total: l.length, rate: l.length ? Math.round((covered / l.length) * 100) : 0 }; };
  const high = group(true), other = group(false); return { high, other, gap: high.total && other.total ? other.rate - high.rate : 0 };
}
