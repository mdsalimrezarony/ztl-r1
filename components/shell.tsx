"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NAV } from "@/lib/nav";
import { markRead, me, setLang, switchUser } from "@/lib/store";
import { fmtTime } from "@/lib/dates";
import { useStore } from "./store-provider";
import { Button } from "./ui";
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), { state, run, t } = useStore(), [menu, setMenu] = useState(false), [bell, setBell] = useState(false);
  const mine = state?.notifications.filter((n) => n.userId === state.currentUserId) ?? [], unread = mine.filter((n) => !n.read).length;
  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[250px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <aside className="no-print bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between p-4"><Link href="/" className="font-slab text-2xl font-bold">BellReady</Link>
          <button type="button" className="rounded border border-white/60 px-3 py-1.5 font-semibold lg:hidden" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{t(menu ? "Close" : "Menu")}</button></div>
        <nav id="nav" aria-label="Main" className={`${menu ? "" : "hidden"} px-3 pb-5 lg:block`}>
          {NAV.map((g) => <div key={g.group} className="mb-4"><p className="px-2 pb-1 text-sm text-[#c3cff1]">{t(g.group)}</p><ul>{g.items.map(([href, l]) => <li key={href}><Link href={href} onClick={() => setMenu(false)} aria-current={path === href ? "page" : undefined} className={`block rounded px-2 py-1.5 ${path === href ? "bg-bus font-semibold text-[#221a00]" : "hover:bg-white/15"}`}>{t(l)}</Link></li>)}</ul></div>)}
        </nav>
      </aside>
      <div className="min-w-0">
        <div className="no-print relative flex min-h-16 flex-wrap items-center justify-end gap-3 border-b border-rule bg-white px-4 py-2 sm:px-8">
          <label className="mr-auto flex min-w-0 items-center gap-2 text-sm"><span className="whitespace-nowrap text-soft">{t("Viewing as")}</span>
            <select disabled={!state} className="min-w-0 max-w-56 rounded-md border border-soft/50 bg-white px-2 py-2 font-semibold" value={state?.currentUserId ?? ""} onChange={(e) => run((s) => switchUser(s, e.target.value))}>
              {!state && <option value="">Loading</option>}
              {(["coordinator", "admin", "substitute"] as const).map((r) => <optgroup key={r} label={{ coordinator: "School coordinators", admin: "District admin", substitute: "Substitutes" }[r]}>{state?.users.filter((u) => u.role === r).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</optgroup>)}
            </select></label>
          <Button kind="plain" disabled={!state} onClick={() => run((s) => setLang(s, s.lang === "en" ? "bn" : "en"))} lang={state?.lang === "bn" ? "en" : "bn"}>{state?.lang === "bn" ? "English" : "বাংলা"}</Button>
          <Button kind="plain" disabled={!state} aria-expanded={bell} aria-controls="bell" onClick={() => setBell(!bell)}>{t("Notifications")}{unread > 0 && <span className="ml-2 rounded-full bg-stop px-2 text-sm text-white">{unread}</span>}</Button>
          {bell && state && <div id="bell" onKeyDown={(e) => e.key === "Escape" && setBell(false)} className="absolute right-4 top-full z-40 mt-1 max-h-[70vh] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-rule bg-white p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-xl">{t("Notifications")}</h2>{unread > 0 && <button type="button" className="text-ink underline" onClick={() => run((s) => markRead(s))}>{t("Mark all as read")}</button>}</div>
            {!mine.length && <p className="text-soft">Nothing for {me(state).name} yet. Approvals and answers show up here.</p>}
            <ul className="divide-y divide-rule">{mine.slice(0, 30).map((n) => <li key={n.id} className="py-2"><a href={n.href} onClick={() => { if (!n.read) run((s) => ({ ...markRead(s, n.id), message: "" })); setBell(false); }} className="block rounded hover:bg-wash"><span className={n.read ? "" : "font-bold"}>{n.title}{!n.read && <span className="ml-2 text-sm text-stop">New</span>}</span><span className="block whitespace-pre-line text-sm text-soft">{n.body}</span><span className="text-sm text-soft">{fmtTime(n.at)}</span></a></li>)}</ul>
          </div>}
        </div>
        <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</main>
        <footer className="no-print mx-auto max-w-6xl px-4 pb-10 text-sm text-soft sm:px-8">Demo with fictional people and schools. Data stays in this browser. Switching roles is a demo, not a real sign-in.</footer>
      </div>
    </div>
  );
}
