import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { DataDesk } from "@/components/data-desk";
export const metadata: Metadata = { title: "Your data" };
export default function Page() { return <><PageHead title="Your data">Everything is stored in this browser only. You can take it with you, or delete it for good.</PageHead><DataDesk /></>; }
