"use client";
import { useCallback, useEffect, useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { State } from "@/lib/types";
import { useStore } from "./store-provider";
import { KNOWLEDGE } from "@/lib/knowledge";
import { label } from "@/lib/store";
export const inputCls = "w-full rounded-md border border-soft/50 bg-white px-3 py-2 text-text placeholder:text-soft";
export function Button({ kind = "main", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "main" | "plain" | "stop" | "bus" }) {
  const k = { main: "bg-ink text-white hover:bg-[#122056]", plain: "border border-ink/40 bg-white text-ink hover:bg-wash", stop: "border border-stop bg-white text-stop hover:bg-stop hover:text-white", bus: "bg-bus text-[#221a00] hover:bg-[#ffd557]" }[kind];
  return <button type="button" {...p} className={`min-h-10 rounded-md px-4 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${k} ${className}`} />;
}
export const linkBtn = "inline-flex min-h-10 items-center rounded-md bg-ink px-4 py-1.5 font-semibold text-white hover:bg-[#122056]";
export function Panel({ title, note, children, action }: { title?: string; note?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return <section className="rounded-lg border border-rule bg-white p-4 sm:p-6">{(title || action) && <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div>{title && <h2 className="text-2xl">{title}</h2>}{note && <p className="max-w-prose text-soft">{note}</p>}</div>{action}</div>}{children}</section>;
}
export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="mb-6"><h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>{children && <div className="mt-2 max-w-[70ch] text-lg text-soft">{children}</div>}</header>;
}
export function Field({ label: l, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId(); return <div><label htmlFor={id} className="mb-1 block font-semibold">{l}</label>{children(id)}{hint && <p className="mt-1 text-sm text-soft">{hint}</p>}</div>;
}
const TONE: Record<string, string> = {
  completed: "bg-[#dcefe5] text-go", confirmed: "bg-[#dcefe5] text-go", verified: "bg-[#dcefe5] text-go", live: "bg-[#dcefe5] text-go", paid: "bg-[#dcefe5] text-go", sent: "bg-[#dcefe5] text-go", approved: "bg-[#dfe7fb] text-ink", submitted: "bg-[#dfe7fb] text-ink",
  pending_approval: "bg-[#ffefc2] text-bus-deep", needs_info: "bg-[#ffefc2] text-bus-deep", pending: "bg-[#ffefc2] text-bus-deep", flagged: "bg-[#ffefc2] text-bus-deep", in_progress: "bg-[#ffefc2] text-bus-deep", draft: "bg-[#ffefc2] text-bus-deep", medium: "bg-[#ffefc2] text-bus-deep",
  rejected: "bg-[#fbe1e2] text-stop", no_match: "bg-[#fbe1e2] text-stop", expired: "bg-[#fbe1e2] text-stop", high: "bg-[#fbe1e2] text-stop",
};
export function Badge({ s, text }: { s: string; text?: string }) { const { t } = useStore(); return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${TONE[s] ?? "bg-[#e6e9f2] text-soft"}`}>{text ?? t(label(s))}</span>; }
export const Simulated = () => <span className="inline-block rounded border border-ink/40 bg-white px-2 py-0.5 text-sm font-semibold text-ink">Simulated AI (demo)</span>;
export function Empty({ children }: { children: ReactNode }) { return <div className="rounded-md border border-dashed border-soft/50 bg-wash p-5 text-soft">{children}</div>; }
export function Loading() { return <div role="status" className="space-y-3"><span className="text-soft">Loading your desk…</span><div className="h-24 rounded-lg bg-white" /><div className="h-40 rounded-lg bg-white" /></div>; }
export function Ready({ children }: { children: (s: State) => ReactNode }) { const { state } = useStore(); return state ? <>{children(state)}</> : <Loading />; }
export function KbChips({ ids }: { ids: string[] }) {
  const [open, setOpen] = useState(""); const k = KNOWLEDGE.find((x) => x.id === open);
  return <div className="text-sm"><span className="mr-1 text-soft">Records used:</span>{ids.map((id) => <button type="button" key={id} aria-expanded={open === id} onClick={() => setOpen(open === id ? "" : id)} className="mr-1.5 rounded text-ink underline underline-offset-2">{id}</button>)}{k && <p className="mt-1 rounded bg-wash p-2"><strong>{k.title}.</strong> {k.body}</p>}</div>;
}
export function useHashTab<T extends string>(tabs: readonly T[], first: T): [T, (t: T) => void] {
  const [tab, set] = useState<T>(first);
  useEffect(() => { const read = () => { const h = window.location.hash.slice(1) as T; if (tabs.includes(h)) set(h); }; read(); window.addEventListener("hashchange", read); return () => window.removeEventListener("hashchange", read); }, [tabs]);
  return [tab, useCallback((t: T) => { set(t); history.replaceState(null, "", `#${t}`); }, [])];
}
export function Tabs<T extends string>({ items, value, onChange, name }: { items: [T, string][]; value: T; onChange: (t: T) => void; name: string }) {
  return <div role="group" aria-label={name} className="no-print mb-5 flex flex-wrap gap-1 border-b-2 border-ink">{items.map(([k, l]) => <button type="button" key={k} aria-pressed={value === k} onClick={() => onChange(k)} className={`rounded-t-md px-3 py-2 font-semibold ${value === k ? "bg-ink text-white" : "text-ink hover:bg-white"}`}>{l}</button>)}</div>;
}
export function download(name: string, text: string, type: string) { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([type.includes("csv") ? "\ufeff" + text : text], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
export function Bars({ rows, unit = "" }: { rows: [string, number][]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <dl className="space-y-2">{rows.map(([l, n]) => <div key={l} title={`${l}: ${n}${unit}`} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3"><dt className="text-sm">{l}</dt><dd className="flex items-center gap-2"><span aria-hidden className="h-4 rounded-r bg-ink" style={{ width: `${(n / max) * 78}%`, minWidth: n ? 3 : 0 }} /><span className="text-sm font-semibold tabular-nums">{n}{unit}</span></dd></div>)}</dl>;
}
export interface ClaimItem { text: string; href?: string }
export function Claims({ built, simulated, planned }: { built: ClaimItem[]; simulated: ClaimItem[]; planned: ClaimItem[] }) {
  return <Panel title="Built, simulated and planned"><div className="grid gap-6 lg:grid-cols-3">{([["Built", built], ["Simulated", simulated], ["Planned", planned]] as const).map(([h, xs]) => <div key={h}><h3 className="mb-2 text-xl">{h}</h3><ul className="list-disc space-y-1.5 pl-5">{xs.map((x) => <li key={x.text}>{x.text}{x.href && <> <a className="whitespace-nowrap text-ink underline" href={x.href}>See it</a></>}</li>)}</ul></div>)}</div></Panel>;
}
