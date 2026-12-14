"use client";

import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { copyText } from "@/lib/clipboard";

export type PromptShown = { title: string; text: string; copied: boolean };

/** A prompt just copied (or not: then a button to try again), shown in full to read or copy by hand. */
export default function PromptResult({ result, onChange }: { result: PromptShown | null; onChange: (r: PromptShown | null) => void }) {
  return (
    <Sheet open={!!result} onClose={() => onChange(null)} title={result?.title ?? ""}>
      {result && (
        <div className="space-y-3">
          <Alert kind={result.copied ? "success" : "info"}>
            {result.copied ? "Đã copy! Dán vào ChatGPT, Gemini… để AI vẽ." : "Chưa copy được tự động, bấm nút Copy bên dưới."}
          </Alert>
          <textarea
            readOnly
            value={result.text}
            onFocus={(e) => e.currentTarget.select()}
            className="block h-[40dvh] w-full resize-none rounded-xl border border-line bg-surface p-3 text-xs leading-relaxed text-ink/85"
          />
          <Button className="w-full" onClick={async () => onChange({ ...result, copied: await copyText(result.text) })}>
            📋 Copy lại
          </Button>
        </div>
      )}
    </Sheet>
  );
}
