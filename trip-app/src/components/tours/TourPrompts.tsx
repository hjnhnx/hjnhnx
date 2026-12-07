"use client";

import { useState } from "react";
import Sheet from "@/components/Sheet";
import { Alert, Button } from "@/components/ui";
import { copyText } from "@/lib/clipboard";
import { invitationPrompt, posterPrompt, splitNames, type PromptBike, type PromptTour } from "@/lib/tour-prompts";
import { focusOnDesktop } from "@/lib/focus";

/**
 * Admin: copy a ready-to-paste prompt for an image AI. Poster = info + description +
 * formation; invitation = info + description for one named person.
 */
export default function TourPrompts({ tour, bikes }: { tour: PromptTour; bikes: PromptBike[] }) {
  const [asking, setAsking] = useState(false); // invitation: ask for the name
  const [kind, setKind] = useState<"person" | "group">("person");
  const [invitee, setInvitee] = useState(""); // a person's name, or the group's name
  const [memberNames, setMemberNames] = useState(""); // group only, optional: "An, Bình, Chi"
  const [result, setResult] = useState<{ title: string; text: string; copied: boolean } | null>(null);

  const give = async (title: string, text: string) => {
    const copied = await copyText(text);
    setAsking(false);
    setResult({ title, text, copied });
  };

  const name = invitee.trim().replace(/\s+/g, " ");
  const members = splitNames(memberNames).slice(0, 20);

  return (
    <>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button variant="secondary" className="!px-2 text-sm" onClick={() => give("Prompt tạo poster", posterPrompt(tour, bikes))}>
          🎨 Lấy prompt tạo poster
        </Button>
        <Button variant="secondary" className="!px-2 text-sm" onClick={() => setAsking(true)}>
          💌 Lấy prompt tạo thư mời
        </Button>
      </div>

      <Sheet open={asking} onClose={() => setAsking(false)} title="Thư mời gửi ai?">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name) return;
            if (kind === "person") give(`Prompt thư mời ${name}`, invitationPrompt(tour, { kind: "person", name }));
            else give(`Prompt thư mời nhóm ${name}`, invitationPrompt(tour, { kind: "group", name, members }));
          }}
        >
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-raised p-1 ring-1 ring-line" role="radiogroup" aria-label="Mời ai">
            {(
              [
                ["person", "🙋 Mời cá nhân"],
                ["group", "👥 Mời nhóm"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-lg py-2 text-sm font-semibold ${kind === k ? "bg-ember text-white" : "text-dim"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <label htmlFor="invitee" className="block text-sm font-medium text-ink/85">
            {kind === "person" ? "Tên người được mời (hiện trên đầu nhân vật)" : "Tên nhóm được mời"}
          </label>
          <input
            id="invitee"
            value={invitee}
            onChange={(e) => setInvitee(e.target.value)}
            maxLength={40}
            ref={focusOnDesktop}
            placeholder={kind === "person" ? "VD: Hùng Bùi" : "VD: Hội phượt Hà Đông"}
            className="block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
          />

          {kind === "group" && (
            <div className="space-y-1">
              <label htmlFor="invitee-members" className="block text-sm font-medium text-ink/85">
                Tên từng người <span className="font-normal text-dim">(không bắt buộc)</span>
              </label>
              <textarea
                id="invitee-members"
                value={memberNames}
                onChange={(e) => setMemberNames(e.target.value)}
                rows={2}
                maxLength={400}
                placeholder="VD: An, Bình, Chi"
                className="block w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 outline-none focus:border-ember focus:ring-2 focus:ring-ember/25"
              />
              <p className="text-xs text-dim">
                {members.length > 0
                  ? `${members.length} người, mỗi người có tên trên đầu.`
                  : "Cách nhau bằng dấu phẩy. Bỏ trống thì vẽ cả nhóm với tên nhóm phía trên."}
              </p>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={!name}>
            Lấy prompt
          </Button>
        </form>
      </Sheet>

      <Sheet open={!!result} onClose={() => setResult(null)} title={result?.title ?? ""}>
        {result && (
          <div className="space-y-3">
            <Alert kind={result.copied ? "success" : "info"}>
              {result.copied
                ? "Đã copy! Dán vào ChatGPT, Gemini… để AI vẽ."
                : "Chưa copy được tự động, bấm nút Copy bên dưới."}
            </Alert>
            <textarea
              readOnly
              value={result.text}
              onFocus={(e) => e.currentTarget.select()}
              className="block h-[40dvh] w-full resize-none rounded-xl border border-line bg-surface p-3 text-xs leading-relaxed text-ink/85"
            />
            <Button
              className="w-full"
              onClick={async () => setResult({ ...result, copied: await copyText(result.text) })}
            >
              📋 Copy lại
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
