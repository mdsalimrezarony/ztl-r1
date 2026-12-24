"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { State } from "@/lib/types";
import { load, STORAGE_KEY, validState, type Result } from "@/lib/store";
import { seed } from "@/lib/seed";
import { tr } from "@/lib/i18n";
interface Ctx { state: State | null; run: (fn: (s: State) => Result) => Result; reset: () => void; t: (s: string) => string }
const C = createContext<Ctx | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null), ref = useRef<State | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; message: string; n: number } | null>(null);
  const say = useCallback((ok: boolean, message: string) => { if (message) setToast({ ok, message, n: Date.now() }); }, []);
  const put = useCallback((s: State) => {
    ref.current = s; setState(s);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { say(false, "This browser would not save the change. It will be lost when you close the tab."); }
  }, [say]);
  useEffect(() => {
    let raw: string | null = null; try { raw = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked: run in memory */ }
    const r = load(raw, seed); put(r.state);
    if (r.recovered) say(false, "Saved data was damaged, so the demo data was restored.");
    const sync = (e: StorageEvent) => { if (e.key !== STORAGE_KEY || !e.newValue) return; try { const x = JSON.parse(e.newValue); if (validState(x)) { ref.current = x; setState(x); } } catch { /* ignore a bad write from another tab */ } };
    window.addEventListener("storage", sync); return () => window.removeEventListener("storage", sync);
  }, [put, say]);
  useEffect(() => { if (state) document.documentElement.lang = state.lang; }, [state]);
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 6000); return () => clearTimeout(id); }, [toast]);
  const run = useCallback((fn: (s: State) => Result): Result => {
    if (!ref.current) return { state: seed(), ok: false, message: "Still loading." };
    const r = fn(ref.current); if (r.ok) put(r.state); say(r.ok, r.message); return r;
  }, [put, say]);
  const reset = useCallback(() => { put(seed()); say(true, "Demo data reset."); }, [put, say]);
  const value = useMemo(() => ({ state, run, reset, t: tr(state?.lang ?? "en") }), [state, run, reset]);
  return (
    <C.Provider value={value}>{children}
      <div aria-live="polite" className="no-print fixed inset-x-4 bottom-4 z-50 flex justify-center">
        {toast && <div key={toast.n} className={`reveal flex max-w-xl items-start gap-3 rounded-lg px-4 py-3 text-white shadow-lg ${toast.ok ? "bg-go" : "bg-stop"}`}><p><strong>{toast.ok ? "Done. " : "Not done. "}</strong>{toast.message}</p><button aria-label="Dismiss message" className="px-1 font-bold" onClick={() => setToast(null)}>×</button></div>}
      </div>
    </C.Provider>
  );
}
export function useStore() { const c = useContext(C); if (!c) throw new Error("StoreProvider missing"); return c; }
