import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { DemoUser } from "@/components/demo";
export const metadata: Metadata = { title: "Enter as school or substitute" };
export default function Page() { return <><PageHead title="Enter as school or substitute">One click, no password. This is a demo role switch, not a real sign-in.</PageHead><DemoUser /></>; }
