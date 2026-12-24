import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { DemoAdmin } from "@/components/demo";
export const metadata: Metadata = { title: "Enter as district admin" };
export default function Page() { return <><PageHead title="Enter as district admin">One click, no password. This is a demo role switch, not a real sign-in.</PageHead><DemoAdmin /></>; }
