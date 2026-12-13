import { Fragment } from "react";

interface ThinkingRow {
  task_id: string;
  label: string;
  tier: "tier1" | "tier2" | "retention";
  base_reas_chars: number;
  recipe_reas_chars: number;
  base_comp_tok: number;
  recipe_comp_tok: number;
  base_trunc_pct: number;
  recipe_trunc_pct: number;
}

// Verified directly from competition/artifacts/ft-nemotron/eval_v3_3seed_{bolt_base,e066_bolt_r2_ep1}_think.summary.json
const THINKING_ROWS: ThinkingRow[] = [
  { task_id: "refcoco_m", label: "RefCOCO", tier: "tier1", base_reas_chars: 710, recipe_reas_chars: 849, base_comp_tok: 241.1, recipe_comp_tok: 289.7, base_trunc_pct: 0.0, recipe_trunc_pct: 0.0 },
  { task_id: "countbench", label: "Count", tier: "tier1", base_reas_chars: 676, recipe_reas_chars: 668, base_comp_tok: 204.7, recipe_comp_tok: 203.9, base_trunc_pct: 0.0, recipe_trunc_pct: 0.0 },
  { task_id: "coco_det", label: "COCO-Det", tier: "tier1", base_reas_chars: 316, recipe_reas_chars: 300, base_comp_tok: 112.4, recipe_comp_tok: 103.2, base_trunc_pct: 0.0, recipe_trunc_pct: 0.0 },
  { task_id: "ocrbench", label: "OCR", tier: "tier1", base_reas_chars: 270, recipe_reas_chars: 559, base_comp_tok: 83.6, recipe_comp_tok: 164.8, base_trunc_pct: 0.13, recipe_trunc_pct: 0.0 },
  { task_id: "cvbench", label: "CV-Bench", tier: "tier1", base_reas_chars: 1334, recipe_reas_chars: 1251, base_comp_tok: 346.6, recipe_comp_tok: 329.2, base_trunc_pct: 0.11, recipe_trunc_pct: 0.56 },
  { task_id: "behavior_ground", label: "BEH-Gnd", tier: "tier2", base_reas_chars: 1623, recipe_reas_chars: 1799, base_comp_tok: 538.7, recipe_comp_tok: 534.1, base_trunc_pct: 0.0, recipe_trunc_pct: 0.0 },
  { task_id: "behavior_vqa", label: "BEH-VQA", tier: "tier2", base_reas_chars: 2166, recipe_reas_chars: 1903, base_comp_tok: 563.9, recipe_comp_tok: 503.8, base_trunc_pct: 3.56, recipe_trunc_pct: 1.33 },
  { task_id: "rf_odv2_local", label: "RF-ODv2", tier: "tier2", base_reas_chars: 792, recipe_reas_chars: 952, base_comp_tok: 755.6, recipe_comp_tok: 808.9, base_trunc_pct: 0.0, recipe_trunc_pct: 0.79 },
  { task_id: "mmmu", label: "MMMU", tier: "retention", base_reas_chars: 2605, recipe_reas_chars: 2571, base_comp_tok: 810.5, recipe_comp_tok: 802.0, base_trunc_pct: 22.92, recipe_trunc_pct: 21.67 },
  { task_id: "realworldqa", label: "RWQA", tier: "retention", base_reas_chars: 1430, recipe_reas_chars: 1386, base_comp_tok: 356.1, recipe_comp_tok: 350.7, base_trunc_pct: 0.4, recipe_trunc_pct: 0.27 },
  { task_id: "mmlu_pro", label: "MMLU-Pro", tier: "retention", base_reas_chars: 2299, recipe_reas_chars: 2612, base_comp_tok: 689.1, recipe_comp_tok: 804.2, base_trunc_pct: 9.4, recipe_trunc_pct: 14.17 },
  { task_id: "ifeval", label: "IFEval", tier: "retention", base_reas_chars: 1097, recipe_reas_chars: 1281, base_comp_tok: 479.7, recipe_comp_tok: 550.3, base_trunc_pct: 0.17, recipe_trunc_pct: 0.17 },
];

const SUMMARY = {
  base_reas_chars: 1276,
  recipe_reas_chars: 1344,
  base_comp_tok: 401.8,
  recipe_comp_tok: 425.2,
  base_trunc_pct: 3.23,
  recipe_trunc_pct: 3.54,
};

const TIERS: Array<{ key: "tier1" | "tier2" | "retention"; badge: string }> = [
  { key: "tier1", badge: "Tier-1" },
  { key: "tier2", badge: "Tier-2" },
  { key: "retention", badge: "Retention" },
];

function fmtDeltaPct(base: number, recipe: number): string {
  if (!base) return "—";
  const pct = ((recipe - base) / base) * 100;
  return `(${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)`;
}

export function BoltThinkingTable() {
  return (
    <section id="table-2-reasoning" className="scroll-mt-6 rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border/80 pb-3">
        <div>
          <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            Table 2 · Nemotron-Bolt Reasoning Trace Sizes (Think=medium, 3 seeds, 8,241 items)
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
            Reasoning length, completion tokens, and truncation rate (Base → Recipe)
          </h2>
        </div>
        <div className="font-mono text-[11px] text-muted-foreground">
          thinking_max_tokens = 1,536 · E066-R2 Ep1
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-paper-warm text-[11px]">
              <th rowSpan={2} className="border-b-2 border-foreground px-2.5 py-2 align-bottom font-sans font-semibold">
                Benchmark
              </th>
              <th rowSpan={2} className="border-b-2 border-foreground px-2 py-2 align-bottom font-sans font-semibold">
                Tier
              </th>
              <th colSpan={4} className="border-l border-border/60 px-2.5 pt-2 pb-1 text-center font-sans font-semibold">
                Reasoning Trace (chars)
              </th>
              <th colSpan={4} className="border-l border-border/60 px-2.5 pt-2 pb-1 text-center font-sans font-semibold">
                Completion Length (tokens)
              </th>
              <th colSpan={3} className="border-l border-border/60 px-2.5 pt-2 pb-1 text-center font-sans font-semibold">
                Thinking Truncation
              </th>
            </tr>
            <tr className="border-b-2 border-foreground bg-paper-warm font-mono text-[10px] font-normal text-muted-foreground">
              <th className="border-l border-border/60 py-1 pr-0.5 pl-2.5 text-right font-normal">Base</th>
              <th className="px-0.5 py-1 text-center font-normal">→</th>
              <th className="px-0.5 py-1 text-right font-normal">Recipe</th>
              <th className="py-1 pr-2.5 pl-1 text-right font-normal">(Δ)</th>

              <th className="border-l border-border/60 py-1 pr-0.5 pl-2.5 text-right font-normal">Base</th>
              <th className="px-0.5 py-1 text-center font-normal">→</th>
              <th className="px-0.5 py-1 text-right font-normal">Recipe</th>
              <th className="py-1 pr-2.5 pl-1 text-right font-normal">(Δ)</th>

              <th className="border-l border-border/60 py-1 pr-0.5 pl-2.5 text-right font-normal">Base</th>
              <th className="px-0.5 py-1 text-center font-normal">→</th>
              <th className="py-1 pr-2.5 pl-0.5 text-right font-normal">Recipe</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[11px]">
            {TIERS.map((tg, tgIdx) => {
              const rows = THINKING_ROWS.filter((r) => r.tier === tg.key);
              return (
                <Fragment key={tg.key}>
                  {rows.map((r, rowIdx) => {
                    const truncBetter = r.recipe_trunc_pct < r.base_trunc_pct - 0.1;
                    const truncWorse = r.recipe_trunc_pct > r.base_trunc_pct + 0.5;
                    return (
                      <tr
                        key={r.task_id}
                        className={`border-b border-border/70 hover:bg-paper-warm/70 ${
                          tgIdx > 0 && rowIdx === 0 ? "border-t-2 border-t-foreground/75" : ""
                        }`}
                      >
                        <td className="px-2.5 py-1.5 font-sans font-medium text-foreground">{r.label}</td>
                        <td className="px-2 py-1.5 text-[10px] text-muted-foreground uppercase">{tg.badge}</td>

                        <td className="border-l border-border/60 py-1.5 pr-0.5 pl-2.5 text-right tabular-nums text-muted-foreground">
                          {r.base_reas_chars.toLocaleString()}
                        </td>
                        <td className="px-0.5 py-1.5 text-center text-muted-foreground/55 select-none">→</td>
                        <td className="px-0.5 py-1.5 text-right tabular-nums text-foreground">
                          {r.recipe_reas_chars.toLocaleString()}
                        </td>
                        <td className="py-1.5 pr-2.5 pl-1 text-right text-[10.5px] tabular-nums text-muted-foreground">
                          {fmtDeltaPct(r.base_reas_chars, r.recipe_reas_chars)}
                        </td>

                        <td className="border-l border-border/60 py-1.5 pr-0.5 pl-2.5 text-right tabular-nums text-muted-foreground">
                          {r.base_comp_tok.toFixed(1)}
                        </td>
                        <td className="px-0.5 py-1.5 text-center text-muted-foreground/55 select-none">→</td>
                        <td className="px-0.5 py-1.5 text-right tabular-nums text-foreground">
                          {r.recipe_comp_tok.toFixed(1)}
                        </td>
                        <td className="py-1.5 pr-2.5 pl-1 text-right text-[10.5px] tabular-nums text-muted-foreground">
                          {fmtDeltaPct(r.base_comp_tok, r.recipe_comp_tok)}
                        </td>

                        <td className="border-l border-border/60 py-1.5 pr-0.5 pl-2.5 text-right tabular-nums text-muted-foreground">
                          {r.base_trunc_pct.toFixed(2)}%
                        </td>
                        <td className="px-0.5 py-1.5 text-center text-muted-foreground/55 select-none">→</td>
                        <td
                          className={`py-1.5 pr-2.5 pl-0.5 text-right tabular-nums ${
                            truncBetter
                              ? "text-bolt"
                              : truncWorse
                                ? "text-destructive"
                                : "text-foreground"
                          }`}
                        >
                          {r.recipe_trunc_pct.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}

            {/* Final All-12 Summary Row */}
            <tr className="border-t-2 border-foreground bg-paper-warm font-semibold">
              <td className="px-2.5 py-2 font-sans text-xs text-foreground">All-12 Macro Mean / Total</td>
              <td className="px-2 py-2 text-[10px] text-foreground uppercase">All-12</td>

              <td className="border-l border-border/60 py-2 pr-0.5 pl-2.5 text-right font-medium tabular-nums text-foreground/80">
                {SUMMARY.base_reas_chars.toLocaleString()}
              </td>
              <td className="px-0.5 py-2 text-center font-normal text-muted-foreground/55 select-none">→</td>
              <td className="px-0.5 py-2 text-right font-bold tabular-nums text-foreground">
                {SUMMARY.recipe_reas_chars.toLocaleString()}
              </td>
              <td className="py-2 pr-2.5 pl-1 text-right text-[10.5px] font-semibold tabular-nums text-muted-foreground">
                {fmtDeltaPct(SUMMARY.base_reas_chars, SUMMARY.recipe_reas_chars)}
              </td>

              <td className="border-l border-border/60 py-2 pr-0.5 pl-2.5 text-right font-medium tabular-nums text-foreground/80">
                {SUMMARY.base_comp_tok.toFixed(1)}
              </td>
              <td className="px-0.5 py-2 text-center font-normal text-muted-foreground/55 select-none">→</td>
              <td className="px-0.5 py-2 text-right font-bold tabular-nums text-foreground">
                {SUMMARY.recipe_comp_tok.toFixed(1)}
              </td>
              <td className="py-2 pr-2.5 pl-1 text-right text-[10.5px] font-semibold tabular-nums text-muted-foreground">
                {fmtDeltaPct(SUMMARY.base_comp_tok, SUMMARY.recipe_comp_tok)}
              </td>

              <td className="border-l border-border/60 py-2 pr-0.5 pl-2.5 text-right font-medium tabular-nums text-foreground/80">
                {SUMMARY.base_trunc_pct.toFixed(2)}%
              </td>
              <td className="px-0.5 py-2 text-center font-normal text-muted-foreground/55 select-none">→</td>
              <td className="py-2 pr-2.5 pl-0.5 text-right font-bold tabular-nums text-foreground">
                {SUMMARY.recipe_trunc_pct.toFixed(2)}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
        Across 8,241 three-seed items, the 2,500-row self-thought anchor kept Bolt&apos;s thinking traces intact
        without collapsing or bloating them (<span className="font-mono">+5.3%</span> macro-mean reasoning chars,{" "}
        <span className="font-mono">+5.8%</span> completion tokens across 3.50M total tokens,{" "}
        <span className="font-mono">3.23% → 3.54%</span> truncation); <span className="font-mono">COCO-Det</span>{" "}
        (<span className="font-mono">-5.1%</span>) and <span className="font-mono">BEHAVIOR-VQA</span> (
        <span className="font-mono">-12.1%</span>) became slightly more concise while scoring higher, whereas{" "}
        <span className="font-mono">OCRBench</span> doubled trace length as thinking activation rose from{" "}
        <span className="font-mono">42%</span> to <span className="font-mono">96%</span> on seed 42.
      </p>
    </section>
  );
}
