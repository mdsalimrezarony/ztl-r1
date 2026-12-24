# CHALLENGE (pasted from the competition page)
Title: AI Substitute Teacher Workforce & Scheduling Platform
Description and instructions: A workforce management platform connecting substitute teachers with schools while automating credential verification , scheduling district on boarding , payroll tracking , classroom preferences , lesson continuity , compliance monitoring , and ai assisted classroom preparation 

# MISSION
Act as product researcher, architect, designer, engineer, tester and deployer. From this single message, research the challenge, design the product, build it, test it and deploy it to a public URL. This is a timed competition. I can only approve; I cannot answer questions or send more instructions. Never ask me anything. If something is unclear, choose the most sensible option, record it in the decision log on /docs and continue. If the challenge text requires something specific, it wins over my defaults below.

# STEP 1: RESEARCH (maximum 5 minutes, about 6 web searches)
Find out, for this challenge:
1. Who suffers most, and the 5 most damaging real problems in this sector. Rank them by frequency x severity.
2. What 3-4 existing products do well and what they leave unsolved.
3. The market gap: one sentence saying what nobody serves well and why this product can.
4. Rules, risks or sensitive data in this sector.
Keep every source URL. Never invent a statistic, quote, competitor or customer. If you find no evidence, write "assumption". If web search fails, continue from general knowledge and label it as such. Then stop researching and decide.

# STEP 2: PRODUCT DECISIONS (you decide)
* Product name, one-line promise, target users, and one signature feature that directly closes the market gap.
* One core workflow: user states a need in plain language -> AI reads it -> AI ranks options with reasons -> human approves, edits or rejects -> status changes, both roles are notified, and the action is logged.
* Exactly 6 CORE features chosen from the ranked problems. Each must solve a named problem. Show the problem -> feature -> page mapping on /docs.
* Language: English with a Bangla toggle for the navigation and main workflow, unless the challenge names other languages.

# STEP 3: FEATURES
Tier 1, the 6 CORE features. They must work end to end.
Tier 2, these 8 modules adapted to the sector. They share the same data store and components:
1. Smart search and filters over all main records
2. Notification centre for both roles
3. Analytics dashboard calculated from the real app data
4. Calendar or timeline view
5. Message drafting assistant whose drafts need approval before "sending"
6. Risk and anomaly alerts with the reason shown
7. What-if simulator: change an input and see the recommendation change
8. CSV/JSON export and a printable report
Tier 3, only if all checks pass and time remains: 2 more features from the research.
A feature counts only if a user can click it and see a correct result. A smaller working feature beats a larger broken one. No dead buttons, no "coming soon".

# AI DESIGN
AI is the core workflow, not a side chatbot. No paid API keys: implement the AI as a deterministic rules and scoring engine, and label it "Simulated AI (demo)" wherever it appears.
* Orchestrator: receives the request, calls the agents below in order, and shows each step live in the UI.
* Intake Agent: turns plain text into structured fields and marks missing ones.
* Knowledge Agent: retrieves matching records from the knowledge base and cites their IDs.
* Decision Agent: scores and ranks options and explains the top factors for each.
* Guardian Agent: checks rules, missing data, conflicts and sensitive content, and can block or flag a suggestion.
Each agent has a typed input, a typed output and one job. Give each a name that suits the sector.
* Knowledge base: at least 15 local sector records, separate from user data. Every recommendation cites the record IDs it used.
* Memory: per-user preferences and past choices. Memory changes ranking, never hides results. Show "Applied because you prefer...". The user can view, edit, turn off or delete it.
* Responsible AI: show confidence, reasons and limits; say "Not sure" when data is missing; nothing important happens without human approval; a human can always override.
* Data sovereignty: the user can export and permanently delete their data. State where data is stored: in this browser only.

# DATA
Define TypeScript types for users, main sector records, requests, recommendations, approvals, notifications, preferences, knowledge records and audit events, with IDs, timestamps and valid status transitions. Seed at least 25 realistic, clearly fictional records covering every status, so every screen is filled on first load. Never use real people's data. Add a "Reset demo data" button.
Handle these cases: empty input, very long input, invalid values, no match found, conflicting requests, duplicate submission, already approved items, and corrupted browser storage.

# TECH
Next.js App Router, TypeScript, Tailwind CSS, in the current folder. Keep the existing git repo and remote. Use one shared browser store saved to localStorage. Read localStorage only after mount, so there are no hydration errors. Reuse shared components; add few dependencies.
Design: clean, distinctive, consistent, mobile friendly, readable contrast, keyboard usable, visible labels, and proper empty, loading, success and error states.

# PUBLIC PAGES (no login anywhere, all in one shared navigation)
* / : problem, promise, signature feature, links to every page, and a "Try it in 60 seconds" guide that starts the core workflow with a pre-filled example.
* /app : the core workflow and the main features.
* /demo-user and /demo-admin : enter each role in one click.
* /admin : approval queue, records, users, agent rules, analytics.
* /data : data model, storage, retention, export, delete.
* /security : access roles, input validation, threats and mitigations, responsible AI.
* /architecture : diagrams of the system, agents, data flow and approval flow.
* /audit : live log of real actions in this app: who, what, when, why, before and after. Filter and export.
* /presentation : 8-10 slides with next/previous and arrow keys.
* /pitchdeck : problem, evidence, gap, solution, users, business model, competition, roadmap. Real sources only.
* /docs : user guide, admin guide, feature list, research with source links, decision log, test results, limitations.
* /prompt : this entire message word for word, rendered from the saved file.
On /security, /data and /docs, divide claims into Built, Simulated and Planned. Each "Built" claim links to the page that proves it. Browser-only role switching is a demo, not real authentication; say so.

# PERMISSIONS I GIVE YOU
I authorize git add, git commit and `git push origin main` to this repo's existing remote. I authorize creating and linking the Vercel project ztl-r1 (same name as this folder) after the app is scaffolded, because a .vercel folder blocks create-next-app, and production deploys of ztl-r1 with `vercel --prod --yes --scope rony-170d`, as many times as this task needs. .gitignore must cover node_modules, .env* and .vercel. Never commit or print a token or secret.

# TIME PLAN (check the system clock at the start and at every phase)
0. Save this message word for word to docs/MASTER_PROMPT.md. Create the app non-interactively with create-next-app in this folder.
1. By minute 6: research and product decisions finished.
2. By minute 13: all routes and navigation live. Build, commit, push, deploy.
3. By minute 27: Tier 1 works with seed data, agents, approval and audit. Build, commit, push, deploy.
4. By minute 36: Tier 2, admin, data and security. Build, commit, push, deploy.
5. By minute 42: docs, architecture, presentation, pitchdeck, prompt, visual polish. Build, commit, push, deploy.
6. By minute 48: checks finished. Stop adding features at minute 42, whatever remains.
If late, cut Tier 3, then Tier 2 from the bottom of the list. Never cut a required page, the core workflow, approval or audit. Remove any unfinished feature from the UI. If a fix fails 3 times, simplify that part and move on.

# CHECKS
1. `npm run build` passes before every deploy.
2. Test the store and agent logic with a short script: normal request, empty input, no match, reject, approve, duplicate approve, export, delete.
3. Read the production "Aliased" URL from the deploy output. Never guess it.
4. Without login, request every public route on that URL with curl.exe. Each must return 200 and contain its own heading.
5. Confirm every navigation link points to an existing route and that approval creates an audit entry and a notification.
6. Confirm GitHub has the latest commit and no secret.
Fix failures, redeploy and recheck. Report honestly any check you could not run.

# FINAL REPORT
Give: live URL, GitHub URL, minutes used, route status table, features working by tier, what is Built, Simulated and Planned, and anything that failed. Do not claim success while a check fails.
