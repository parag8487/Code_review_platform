'use client';

import * as React from 'react';
import { Check, Copy, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SHOWCASE_ANALYSES, SHOWCASE_VERSIONS } from '@/lib/showcase-data';

type Props = {
  /** True when this is the guest copy of Parag's showcase review. */
  isShowcase: boolean;
  /** Replaces the editor contents with the given code. */
  onUseCode: (code: string) => void;
  /** Opens the panel automatically the first time this key is seen in this browser session. */
  autoOpenKey?: string;
};

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#7278F2]/20 text-[11px] font-semibold text-[#a7abff]">
        {n}
      </span>
      <span className="text-sm leading-relaxed text-gray-300">{children}</span>
    </li>
  );
}

function CodeOption({
  title,
  badge,
  tone,
  summary,
  expected,
  code,
  onUse,
}: {
  title: string;
  badge: string;
  tone: 'good' | 'bad';
  summary: string;
  expected: string;
  code: string;
  onUse: () => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the "Put in editor" button still works */
    }
  };
  return (
    <div className="rounded-xl border border-[#1F1A28] bg-[#0D0716] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-white">{title}</h4>
          <span
            className={
              tone === 'good'
                ? 'rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300'
                : 'rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] text-rose-300'
            }
          >
            {badge}
          </span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={copy} className="h-8 gap-1.5 border-[#1F1A28] bg-transparent text-gray-200 hover:bg-[#1a1a2e]">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button size="sm" onClick={onUse} className="h-8 bg-[#7278F2] text-white hover:bg-[#7278F2]/90">
            Put in editor
          </Button>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-gray-400">{summary}</p>
      <pre className="mt-3 max-h-56 overflow-auto rounded-lg border border-[#1F1A28] bg-[#060010] p-3 font-mono text-[12px] leading-5 text-gray-200">
        {code}
      </pre>
      <p className={`mt-3 text-xs leading-relaxed ${tone === 'good' ? 'text-emerald-300/90' : 'text-rose-300/90'}`}>
        <span className="font-semibold">What happens: </span>
        {expected}
      </p>
    </div>
  );
}

/** The "?" button in the editor header: explains the Analyze → Save workflow and offers code to try. */
export function EditorHelp({ isShowcase, onUseCode, autoOpenKey }: Props) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (!autoOpenKey) return;
    try {
      const key = `editor-help-seen:${autoOpenKey}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        setOpen(true);
      }
    } catch {
      /* storage unavailable: leave the panel closed */
    }
  }, [autoOpenKey]);
  const use = (code: string) => {
    onUseCode(code);
    setOpen(false);
  };
  const v1 = SHOWCASE_ANALYSES.bruteForce;
  const v2 = SHOWCASE_ANALYSES.sortTwoPointers;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label="How this editor works"
          className="h-8 w-8 rounded-full border border-[#7278F2]/50 bg-[#7278F2]/10 p-0 text-[#c4c7ff] hover:bg-[#7278F2]/20"
        >
          <HelpCircle className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl border-[#1F1A28] bg-[#0a0614] p-0 text-gray-200">
        <ScrollArea className="max-h-[85vh]">
          <div className="space-y-6 p-6">
            <DialogHeader>
              <DialogTitle className="text-white">How the AI code review works</DialogTitle>
              <DialogDescription className="text-gray-400">
                Every save must be an improvement. The AI reviewer measures your code and the platform only accepts a
                new version if it is better than the one already saved: first on time complexity, then space
                complexity, then lines of code.
              </DialogDescription>
            </DialogHeader>

            {isShowcase && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-white">What you are looking at</h3>
                <p className="text-sm leading-relaxed text-gray-300">
                  Parag Mohare solved <span className="font-medium text-white">Two Sum</span> (find the two numbers that
                  add up to a target) step by step. Each version was analysed by the AI and saved:
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#1F1A28] bg-[#0D0716] p-3">
                    <p className="text-xs text-gray-400">Version 1 · in Change History</p>
                    <p className="mt-1 text-sm font-medium text-white">Brute force, nested loops</p>
                    <p className="mt-1 font-mono text-xs text-gray-300">time {v1.timeComplexity} · space {v1.spaceComplexity}</p>
                  </div>
                  <div className="rounded-lg border border-[#7278F2]/40 bg-[#7278F2]/10 p-3">
                    <p className="text-xs text-gray-400">Version 2 · in the editor now</p>
                    <p className="mt-1 text-sm font-medium text-white">Sort + two pointers</p>
                    <p className="mt-1 font-mono text-xs text-gray-300">time {v2.timeComplexity} · space {v2.spaceComplexity}</p>
                  </div>
                </div>
                <p className="text-xs text-gray-400">
                  The AI notes for both versions are in the review&apos;s comments; earlier code is under Change History.
                </p>
              </section>
            )}

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-white">Try it yourself</h3>
              <ol className="space-y-2.5">
                <Step n={1}>
                  Pick a version below and click <span className="font-medium text-white">Put in editor</span> (or copy
                  it and paste over everything in the editor).
                </Step>
                <Step n={2}>
                  Click <span className="font-medium text-white">Analyze</span> first. The AI reports time and space
                  complexity and compares them with the last saved version. Save stays disabled until you analyse.
                </Step>
                <Step n={3}>
                  If the code is better, <span className="font-medium text-white">Save</span> turns green. Click it: the
                  previous code moves into Change History and the new metrics become the bar to beat.
                </Step>
                <Step n={4}>
                  Changing the code after analysing disables Save again, so every saved version is one the AI has checked.
                </Step>
              </ol>
            </section>

            {isShowcase ? (
              <section className="space-y-3">
                <CodeOption
                  title="Version 3: hash map"
                  badge="best · O(n) time"
                  tone="good"
                  summary="One pass with a dictionary of numbers already seen: each lookup is O(1), so the whole run is linear."
                  expected={`Analyze shows O(n) time against the saved ${v2.timeComplexity}, so Save is enabled. After saving, Change History holds versions 1 and 2, and this becomes the current code.`}
                  code={SHOWCASE_VERSIONS.hashMap.code}
                  onUse={() => use(SHOWCASE_VERSIONS.hashMap.code)}
                />
                <CodeOption
                  title="Version 1 again: brute force"
                  badge={`worse · ${v1.timeComplexity} time`}
                  tone="bad"
                  summary="The original nested-loop solution. Useful to see the guardrail in action."
                  expected={`Analyze shows ${v1.timeComplexity} time, worse than the saved code, so the platform rejects it and Save stays disabled. Nothing is overwritten.`}
                  code={SHOWCASE_VERSIONS.bruteForce.code}
                  onUse={() => use(SHOWCASE_VERSIONS.bruteForce.code)}
                />
              </section>
            ) : (
              <p className="text-xs leading-relaxed text-gray-400">
                Tip: guests also get a sample review by Parag Mohare with ready-made code to try. Open it from the review
                dashboard.
              </p>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
