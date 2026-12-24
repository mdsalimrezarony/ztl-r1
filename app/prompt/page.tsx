import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Original prompt" };
export const dynamic = "force-static";
export default async function Page() {
  const text = await readFile(path.join(process.cwd(), "docs", "MASTER_PROMPT.md"), "utf8");
  return <><PageHead title="Original prompt">The full message this product was built from, shown from the saved file.</PageHead><pre className="whitespace-pre-wrap break-words rounded-lg border border-rule bg-white p-5 font-sans leading-relaxed">{text}</pre></>;
}
