"use client";
import { useEffect, useState } from "react";
import { me } from "@/lib/store";
import { useStore } from "./store-provider";
import { Panel, Ready, Tabs, useHashTab } from "./ui";
import { Workflow } from "./workflow";
import { AlertsView, CalendarView, Classroom, MemoryView, Messages, Outlook, Reports, Requests, SearchView, WhatIf } from "./panels";
const TABS = ["new", "try", "requests", "offers", "calendar", "search", "messages", "alerts", "outlook", "whatif", "memory", "classroom", "reports"] as const;
type Tab = (typeof TABS)[number];
export function AppDesk() {
  const { state, t } = useStore(); const [tab, setTab] = useHashTab<Tab>(TABS, "new"); const [first, setFirst] = useState(false);
  const role = state ? me(state).role : undefined;
  useEffect(() => { if (role && !first) { setFirst(true); if (role === "substitute" && !window.location.hash) setTab("offers"); } }, [role, first, setTab]);
  const sub = role === "substitute";
  const items: [Tab, string][] = [["new", "Request cover"], sub ? ["offers", "My offers"] : ["requests", "Requests"], ["calendar", "Calendar"], ["search", "Search"], ["messages", "Messages"], ["alerts", "Alerts"], ["outlook", "Outlook"], ["whatif", "What-if"], ["memory", "Memory"], ["classroom", "Classroom preferences"], ["reports", "Reports"]];
  const shown = tab === "try" ? "new" : tab === "offers" || tab === "requests" ? (sub ? "offers" : "requests") : tab;
  return <><Tabs name="Cover desk sections" value={shown} onChange={setTab} items={(sub ? items.filter(([k]) => ["offers", "calendar", "search", "classroom"].includes(k)).concat(tab === "new" || tab === "try" ? [["new", "Request cover"]] : []) : items).map(([k, l]) => [k, t(l)])} />
    <Ready>{(s) => shown === "new" ? <Workflow key={tab} prefill={tab === "try"} /> : shown === "requests" || shown === "offers" ? <Panel title={t(sub ? "My offers" : "Requests")}><Requests s={s} /></Panel> : shown === "calendar" ? <CalendarView s={s} /> : shown === "search" ? <SearchView s={s} /> : shown === "messages" ? <Messages s={s} /> : shown === "alerts" ? <AlertsView s={s} /> : shown === "outlook" ? <Outlook s={s} /> : shown === "whatif" ? <WhatIf s={s} /> : shown === "memory" ? <MemoryView key={s.currentUserId} s={s} /> : shown === "classroom" ? <Classroom key={s.currentUserId} s={s} /> : <Reports s={s} />}</Ready></>;
}
