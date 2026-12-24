import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Slides } from "@/components/slides";
export const metadata: Metadata = { title: "Presentation" };
export default function Page() { return <><PageHead title="Presentation">Use the buttons or the left and right arrow keys.</PageHead><Slides /></>; }
