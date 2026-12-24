import type { KnowledgeRecord } from "./types.ts";
const k = (id: string, category: KnowledgeRecord["category"], title: string, body: string, tags: string[]): KnowledgeRecord => ({ id, category, title, body, tags, updatedAt: "2026-08-15" });
/** Fictional demo policies. They are modelled on common rules, and are not legal advice. */
export const KNOWLEDGE: KnowledgeRecord[] = [
  k("KB-01", "credential", "Permit must cover the whole assignment", "A teaching permit must be verified and must not expire before the last day of the assignment.", ["always"]),
  k("KB-02", "credential", "Background check comes first", "Nobody works in a classroom until their background check is verified and in date.", ["always"]),
  k("KB-03", "compliance", "Day-to-day permit limit", "A day-to-day permit covers a limited run of days in one classroom. Longer cover needs a long-term permit.", ["long"]),
  k("KB-04", "compliance", "No double booking", "A substitute can hold one assignment per day across all schools.", ["always"]),
  k("KB-05", "credential", "Safeguarding training", "Out-of-date safeguarding training raises a flag. The approver decides whether it can wait.", ["always"]),
  k("KB-06", "matching", "Subject match matters most", "Continuity is best when the substitute knows the subject. Related subjects count for half.", ["always"]),
  k("KB-07", "matching", "Give notice early", "Requests posted more than a day ahead are easier to fill. Same-day requests are marked urgent.", ["urgent"]),
  k("KB-08", "matching", "High-need schools first", "Open requests at high-need schools are listed first in the approval queue.", ["highneed"]),
  k("KB-09", "matching", "Special education cover", "Look for special education experience, and share support strategies without student diagnoses.", ["Special Education", "Special education experience"]),
  k("KB-10", "lesson", "Math continuity", "Open with five review problems, model one worked example, then pairs practice. Collect an exit ticket.", ["Math", "Computer Science"]),
  k("KB-11", "lesson", "Science without a lab", "Do not run chemicals, heat or dissection with a substitute unless lab safety is listed. Use data analysis instead.", ["Science", "Lab safety"]),
  k("KB-12", "lesson", "Reading and writing continuity", "Ten minutes of silent reading, a shared passage, then a short written response to one question.", ["English", "History", "Spanish"]),
  k("KB-13", "lesson", "Elementary routines", "Young classes depend on routine. Keep arrival, snack, recess and dismissal in the usual order.", ["Elementary"]),
  k("KB-14", "lesson", "Arts and PE backup", "Use low-equipment stations and a reflection task. Check medical alerts with the office first.", ["Art", "Music", "PE"]),
  k("KB-15", "privacy", "Need-to-know student information", "Share only what the substitute needs to teach safely. Leave out names tied to diagnoses, plans or discipline.", ["always"]),
  k("KB-16", "privacy", "Keep absence reasons private", "Substitutes see that cover is needed. They never see the medical or personal reason.", ["sensitive"]),
  k("KB-17", "pay", "Pay follows the schedule", "Hours at or under schedule go to approval. Hours above schedule are flagged for review.", ["pay"]),
  k("KB-18", "lesson", "Handover closes the loop", "The substitute leaves a short note on what was covered, so the teacher can carry on.", ["always"]),
];
