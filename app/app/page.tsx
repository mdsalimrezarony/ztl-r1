import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { AppDesk } from "@/components/app-desk";
export const metadata: Metadata = { title: "Cover desk" };
export default function Page() { return <><PageHead title="Cover desk">Describe a class that needs cover. BellReady finds verified people, explains the ranking, and waits for a person to decide.</PageHead><AppDesk /></>; }
