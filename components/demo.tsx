"use client";
import { useRouter } from "next/navigation";
import { me, switchUser } from "@/lib/store";
import { useStore } from "./store-provider";
import { Button, Panel, Ready } from "./ui";
function Enter({ id, to, name, about }: { id: string; to: string; name: string; about: string }) { const { run } = useStore(), go = useRouter(); return <Panel title={name} note={about}><Button onClick={() => { if (run((s) => switchUser(s, id)).ok) go.push(to); }}>Enter as {name}</Button></Panel>; }
const Now = () => <Ready>{(s) => <p className="mt-5 text-soft">You are currently {me(s).name}, {me(s).role}.</p>}</Ready>;
export const DemoUser = () => <><div className="grid gap-5 md:grid-cols-2"><Enter id="USR-01" to="/app#new" name="Dana Whitlock" about="School coordinator at Larkspur Middle. Requests cover, reviews suggestions, sets classroom preferences." /><Enter id="USR-02" to="/app#offers" name="Marisol Quade" about="Substitute teacher. Answers offers, opens passes, sends hours and handovers." /></div><Now /></>;
export const DemoAdmin = () => <><div className="grid gap-5 md:grid-cols-2"><Enter id="USR-03" to="/admin#approvals" name="Theo Banerly" about="District admin. Approves cover, verifies credentials, onboards districts, checks pay and sets agent rules." /></div><Now /></>;
