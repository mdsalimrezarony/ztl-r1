export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const isWeekend = (s: string) => [0, 6].includes(parse(s).getDay());
export const today = () => iso(new Date());
/** Moves n school days (Mon-Fri) from s; n=0 rolls forward to a weekday. */
export function schoolDay(s: string, n: number): string {
  let d = s;
  while (isWeekend(d)) d = addDays(d, n < 0 ? -1 : 1);
  for (let i = 0; i < Math.abs(n); i++) do d = addDays(d, n < 0 ? -1 : 1); while (isWeekend(d));
  return d;
}
export function span(start: string, days: number): string[] {
  const out: string[] = []; let d = schoolDay(start, 0);
  for (let i = 0; i < days; i++) { out.push(d); d = schoolDay(d, 1); }
  return out;
}
export const isValidDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
export const fmt = (s: string, lang = "en") => parse(s).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { weekday: "short", month: "short", day: "numeric" });
export const fmtTime = (s: string) => new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
