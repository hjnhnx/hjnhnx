"use client";

import { useState } from "react";
import PromptResult, { type PromptShown } from "@/components/tours/PromptResult";
import { Button } from "@/components/ui";
import { copyText } from "@/lib/clipboard";

/** The cost summary as a prompt for an image AI (a chibi infographic), copied on a tap. */
export default function CostsPrompt({ text }: { text: string }) {
  const [result, setResult] = useState<PromptShown | null>(null);
  return (
    <>
      <Button
        variant="secondary"
        className="w-full text-sm"
        onClick={async () => setResult({ title: "Prompt tổng kết chi phí", text, copied: await copyText(text) })}
      >
        🎨 Lấy prompt vẽ tổng kết (chibi)
      </Button>
      <PromptResult result={result} onChange={setResult} />
    </>
  );
}
