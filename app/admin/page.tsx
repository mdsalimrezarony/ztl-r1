import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { AdminDesk } from "@/components/admin-desk";
export const metadata: Metadata = { title: "District admin" };
export default function Page() { return <><PageHead title="District admin">Approve cover, verify credentials, bring districts on board and check pay.</PageHead><AdminDesk /></>; }
