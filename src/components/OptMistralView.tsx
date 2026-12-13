import { MarkdownBlock } from "./MarkdownBlock";
import type { OptMistralBundle } from "../types/report";

interface OptMistralViewProps {
  markdown: string;
  data: OptMistralBundle;
}

export function OptMistralView({ markdown, data }: OptMistralViewProps) {
  const maxStageSpeedup = Math.max(...data.stages.map((s) => s.speedup), 1);

  return (
    <div className="space-y-8">
      {/* Editorial KPI Header Strip */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-border bg-card p-4">
          <div className="font-mono text-[10.5px] tracking-wider text-muted-foreground uppercase">
            Headline · SFT Step Time (12 pts)
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-bolt">
              {data.headline.gain.toFixed(4)}x
            </span>
            <span className="font-mono text-xs text-bolt">+29.14%</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
            {data.headline.baseline_tps.toLocaleString()} → {data.headline.head_tps.toLocaleString()} tok/s/GPU
          </div>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="font-mono text-[10.5px] tracking-wider text-muted-foreground uppercase">
            Peak Allocated VRAM (1x B200)
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-bolt">
              -{data.headline.vram_saved_gib.toFixed(1)} GiB
            </span>
            <span className="font-mono text-xs text-bolt">-51.5%</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
            {data.headline.peak_alloc_base_gib.toFixed(2)} → {data.headline.peak_alloc_head_gib.toFixed(2)} GiB
          </div>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="font-mono text-[10.5px] tracking-wider text-muted-foreground uppercase">
            8x B200 Weight Load
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-foreground">3.26x</span>
            <span className="font-mono text-xs text-muted-foreground">30.1x warm-up</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
            7.69s → 2.36s BF16 · 2.42s native FP8
          </div>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="font-mono text-[10.5px] tracking-wider text-muted-foreground uppercase">
            CPU16 Prep &amp; Tokenization
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-foreground">7.37x / 7.50x</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
            Bit-identical digests · {data.diff_stats.halo_files} halo/ files
          </div>
        </div>
      </section>

      {/* Stage-by-Stage Breakdown Visual */}
      <section className="rounded-md border border-border bg-card p-5">
        <div className="border-b border-border/80 pb-3">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            <span>Figure 1 · Pipeline Stage Speedups (</span>
            <a
              href={`https://github.com/whitecircle/halo/tree/${data.base_commit}`}
              target="_blank"
              rel="noopener noreferrer"
              className="normal-case text-muted-foreground underline decoration-border underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
            >
              base {data.base_commit.slice(0, 8)}
            </a>
            <span>→</span>
            <a
              href={`https://github.com/mkotyushev/halo/tree/${data.head_commit}`}
              target="_blank"
              rel="noopener noreferrer"
              className="normal-case text-muted-foreground underline decoration-border underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
            >
              head {data.head_commit.slice(0, 8)}
            </a>
            <span>)</span>
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
            End-to-end acceleration across every Halo training stage
          </h2>
        </div>

        <div className="mt-4 space-y-3.5">
          {data.stages.map((stage) => {
            const pct = Math.max(10, (stage.speedup / maxStageSpeedup) * 100);
            return (
              <div key={stage.id} className="grid items-center gap-3 sm:grid-cols-12">
                <div className="text-left sm:col-span-4">
                  <div className="text-sm font-semibold text-foreground">{stage.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground">
                    <span className="rounded border border-border bg-paper-warm px-1.5 py-0.25 text-[9.5px] uppercase">
                      {stage.category}
                    </span>
                    <span>
                      {stage.hardware} · {stage.workload}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-5">
                  <div className="relative h-6 w-full overflow-hidden rounded-sm bg-paper-warm">
                    <div
                      className="flex h-full items-center rounded-sm bg-bolt px-2.5 font-mono text-[11px] font-semibold text-primary-foreground transition-all"
                      style={{ width: `${pct}%` }}
                    >
                      {stage.speedup.toFixed(2)}x
                    </div>
                  </div>
                </div>

                <div className="text-left sm:col-span-3">
                  <div className="font-mono text-xs font-medium text-foreground">
                    {stage.baseline_str} → {stage.head_str}
                  </div>
                  <div className="text-[11px] text-muted-foreground">{stage.secondary_note}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full 12-Point SFT Sweep Table */}
      <section className="rounded-md border border-border bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border/80 pb-3">
          <div>
            <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              Table 1 · 12-Point SFT Sweep (ministral-3-8b-sft-full-1gpu, 1x B200, 3 repeats)
            </div>
            <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
              Throughput and peak memory across 1k to 32k contexts
            </h2>
          </div>
          <div className="font-mono text-[11px] text-bolt">
            12/12 points outside noise · 7/7 checks pass
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-foreground bg-paper-warm font-sans text-[11px] text-foreground">
                <th className="px-3 py-2">Point (Seq × Batch)</th>
                <th className="px-3 py-2 text-right">Base (tok/s/GPU)</th>
                <th className="px-3 py-2 text-right">Head (tok/s/GPU)</th>
                <th colSpan={2} className="px-3 py-2 text-right">Speedup</th>
                <th className="px-3 py-2 text-right">Peak Alloc (GiB)</th>
                <th className="px-3 py-2 text-right">VRAM Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {data.sft_points.map((pt) => {
                const vramDelta = pt.head_alloc_gib - pt.base_alloc_gib;
                return (
                  <tr key={pt.label} className="hover:bg-paper-warm/70">
                    <td className="px-3 py-1.5 font-sans font-medium text-foreground">{pt.label}</td>
                    <td className="px-3 py-1.5 text-right text-muted-foreground">
                      {pt.baseline_tps.toFixed(1)}
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold text-foreground">
                      {pt.head_tps.toFixed(1)}
                    </td>
                    <td className="py-1.5 pr-1 pl-3 text-right font-semibold tabular-nums text-bolt whitespace-nowrap">
                      {pt.speedup.toFixed(4)}x
                    </td>
                    <td className="py-1.5 pr-3 pl-0.5 text-right font-semibold tabular-nums text-bolt whitespace-nowrap">
                      ({pt.speedup >= 1 ? "+" : ""}
                      {((pt.speedup - 1) * 100).toFixed(2)}%)
                    </td>
                    <td className="px-3 py-1.5 text-right text-muted-foreground">
                      {pt.base_alloc_gib.toFixed(1)} → {pt.head_alloc_gib.toFixed(1)}
                    </td>
                    <td
                      className={`px-3 py-1.5 text-right ${
                        vramDelta < -1 ? "font-semibold text-bolt" : "text-muted-foreground"
                      }`}
                    >
                      {vramDelta < -0.05 ? `${vramDelta.toFixed(1)} GiB` : "0.0 GiB"}
                    </td>
                  </tr>
                );
              })}
              <tr className="border-t-2 border-foreground bg-paper-warm font-semibold">
                <td className="px-3 py-2 font-sans">Geomean (12 pts) / Max VRAM</td>
                <td className="px-3 py-2 text-right">{data.headline.baseline_tps.toFixed(1)}</td>
                <td className="px-3 py-2 text-right">{data.headline.head_tps.toFixed(1)}</td>
                <td className="py-2 pr-1 pl-3 text-right tabular-nums text-bolt whitespace-nowrap">
                  {data.headline.gain.toFixed(4)}x
                </td>
                <td className="py-2 pr-3 pl-0.5 text-right tabular-nums text-bolt whitespace-nowrap">
                  (+{((data.headline.gain - 1) * 100).toFixed(2)}%)
                </td>
                <td className="px-3 py-2 text-right">
                  max {data.headline.peak_alloc_base_gib.toFixed(1)} → {data.headline.peak_alloc_head_gib.toFixed(1)}
                </td>
                <td className="px-3 py-2 text-right text-bolt">
                  -{data.headline.vram_saved_gib.toFixed(1)} GiB
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Cross-family verification cards */}
        <div className="mt-4 grid gap-3 border-t border-border/80 pt-4 sm:grid-cols-2">
          {data.cross_family.map((cf) => (
            <div key={cf.row} className="rounded border border-border/80 bg-paper-warm/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-foreground">{cf.row}</span>
                <span className="font-mono text-xs font-semibold text-bolt">{cf.gain.toFixed(4)}x</span>
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                {cf.hardware} · {cf.scope}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{cf.details}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Editable Markdown Narrative */}
      <section className="rounded-md border border-border bg-card p-6 sm:p-8">
        <MarkdownBlock content={markdown} />
      </section>
    </div>
  );
}
