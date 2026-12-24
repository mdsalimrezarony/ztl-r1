export interface Source { id: string; name: string; url: string; note: string }
export const SOURCES: Source[] = [
  { id: "S1", name: "Education Week, October 2021", url: "https://edweek.org/leadership/the-already-dire-substitute-shortage-could-get-worse-before-it-gets-better/2021/10", note: "Before the pandemic, substitutes covered about 80% of teacher absences on average in the US." },
  { id: "S2", name: "Education Week, November 2020", url: "https://www.edweek.org/leadership/schools-grapple-with-substitute-teacher-shortages-medical-leave-requests-survey-finds/2020/11", note: "About a third of school and district leaders said they could cover half or fewer of absent teachers' classes." },
  { id: "S3", name: "US Bureau of Labor Statistics, 2023", url: "https://www.bls.gov/opub/mlr/2023/beyond-bls/substitute-teachers-needed-closing-the-gap-on-supply-versus-demand.htm", note: "Summary of Chicago research: about 50% of requests filled in the lowest group of schools, and over 95% in the highest." },
  { id: "S4", name: "Brookings", url: "https://www.brookings.edu/articles/america-faces-a-substitute-teacher-shortage-and-disadvantaged-schools-are-hit-hardest/", note: "Disadvantaged schools had lower coverage. Coverage was near 90% when an absence was posted more than 24 hours ahead." },
  { id: "S5", name: "Red Rover substitute survey, 2023 (vendor)", url: "https://www.redroverk12.com/blog/7-key-takeaways-from-the-2023-substitute-teacher-survey", note: "Almost half of respondents said reliable lesson plans are “very important” when they choose a job." },
  { id: "S6", name: "Education Week, February 2024", url: "https://edweek.org/teaching-learning/10-major-challenges-for-substitute-teachers/2024/02", note: "Substitutes named missing lesson plans among their most frequent challenges." },
  { id: "S7", name: "US Department of Education, student privacy", url: "https://studentprivacy.ed.gov/faq/what-must-educational-agencies-or-institutions-do-ensure-only-school-officials-legitimate", note: "Schools must use reasonable methods so staff see only the student records they have a legitimate educational interest in." },
  { id: "S8", name: "Minnesota licensing board", url: "https://mn.gov/pelsb/aspiring-educators/sub", note: "Substitute licence rules, including a limit on consecutive days for short-call licences." },
  { id: "S9", name: "Connecticut State Department of Education", url: "https://portal.ct.gov/sdecertification/knowledge-base/articles/school-districts/what-are-the-requirements-for-hiring-substitute-teachers", note: "Assignments over 60 days in a school year count as long-term and need extra authorisation." },
  { id: "S10", name: "TCP Software guide (vendor)", url: "https://tcpsoftware.com/articles/best-substitute-teacher-software/", note: "Says standalone substitute tools leave time records in a separate system, and that onboarding takes time." },
  { id: "S11", name: "Red Rover features (vendor)", url: "https://www.redroverk12.com/features", note: "Absence and leave tracking, approvals, substitute assignment, time tracking and reports." },
  { id: "S12", name: "Swing Education, how it works (vendor)", url: "https://swingeducation.com/for-subs/how-swing-works-for-substitute-teachers", note: "A marketplace that screens and onboards substitutes, matches them with schools and pays them." },
  { id: "S13", name: "Frontline Absence & Time listing", url: "https://www.sourceforge.net/software/compare/Frontline-Absence-Time-vs-Tyler-Absence-Substitute", note: "Listing describes substitute scheduling, notifications and US Affordable Care Act compliance." },
];
export const PROBLEMS = [
  { rank: 1, problem: "Classes go uncovered", who: "Students and school offices, most of all in high-need schools", f: 5, sev: 5, src: ["S1", "S2", "S3", "S4"], feature: "Plain-language cover requests with ranked matches", page: "/app#try", where: "Cover desk" },
  { rank: 2, problem: "Substitutes arrive without a usable lesson plan", who: "Substitutes, students and returning teachers", f: 5, sev: 4, src: ["S5", "S6"], feature: "Ready-to-Teach Pass and handover", page: "/app#requests", where: "Requests, any approved class" },
  { rank: 3, problem: "Permits, checks and day limits are easy to miss", who: "District HR and students", f: 3, sev: 5, src: ["S8", "S9"], feature: "Credential verification and compliance blocks", page: "/admin#credentials", where: "Admin, Credentials" },
  { rank: 4, problem: "Hours and assignments sit in separate systems", who: "Substitutes and payroll staff", f: 4, sev: 3, src: ["S10"], feature: "Payroll tracking tied to the assignment", page: "/admin#payroll", where: "Admin, Payroll" },
  { rank: 5, problem: "Setup is slow, and fit between school and substitute is not recorded", who: "Small districts and schools", f: 2, sev: 4, src: ["S10"], feature: "District onboarding, and classroom preferences", page: "/admin#onboarding", where: "Admin, Onboarding" },
];
export const COMPETITORS = [
  { name: "Frontline Absence & Time", does: "Substitute scheduling, notifications and compliance tracking", open: "Its listing does not describe explained rankings or a lesson handover", src: "S13" },
  { name: "Red Rover", does: "Absence, approvals, substitute assignment and time in one place", open: "We found no lesson-continuity feature in the summaries we reviewed", src: "S11" },
  { name: "Swing Education", does: "Brings its own screened substitutes, and pays them", open: "It is a marketplace. We found no classroom preparation tied to each match in those summaries", src: "S12" },
];
export const GAP = "Existing tools focus on filling the seat; in the public summaries we reviewed, none joins a verified match, a reason the approver can check, and a class-ready plan in one approval, and BellReady can because all three use the same record.";
export const PROMISE = "Every absence covered by a verified substitute who walks in ready to teach.";
