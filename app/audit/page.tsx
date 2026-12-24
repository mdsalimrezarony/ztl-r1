import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { AuditLog } from "@/components/audit-log";
export const metadata: Metadata = { title: "Activity log" };
export default function Page() { return <><PageHead title="Activity log">Every change made in this app: who, what, when, why, and the value before and after.</PageHead><AuditLog /></>; }
