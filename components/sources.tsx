import { SOURCES } from "@/lib/research";
export function Cite({ ids }: { ids: string[] }) { return <span className="text-sm">{ids.map((id) => { const s = SOURCES.find((x) => x.id === id)!; return <a key={id} href={s.url} rel="noopener noreferrer" target="_blank" title={s.name} className="ml-1 text-ink underline">{id}</a>; })}</span>; }
export function SourceList() { return <ul className="space-y-2">{SOURCES.map((s) => <li key={s.id}><strong>{s.id}</strong> <a className="text-ink underline" href={s.url} rel="noopener noreferrer" target="_blank">{s.name}</a>. {s.note}</li>)}</ul>; }
