import { useState } from "react";
import ftMapflowMd from "../content/ft-mapflow.md?raw";
import { MarkdownBlock } from "./MarkdownBlock";
import type { MapflowBundle } from "../types/report";

interface MapflowSectionProps {
  data: MapflowBundle;
}

export function MapflowSection({ data }: MapflowSectionProps) {
  const [showAllTasks, setShowAllTasks] = useState(false);
  const { base_raw, ft_raw, ft_retry_sensitivity } = data.bolt_3seed;

  const retriedTasks = data.tasks.filter((t) => t.retried_s1);

  return (
    <section id="mapflow-transfer" className="scroll-mt-6 rounded-md border border-border bg-card p-5">
      <div className="border-b border-border/80 pb-3.5">
        <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
          Downstream Agentic Transfer · Mapflow Interactive (SAM 3 MCP + Aerial Imagery)
        </div>
        <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
          Multi-turn geospatial segmentation agent evaluation (17 classes, 5,716 polygons)
        </h2>
      </div>

      {/* Honest methodology-style framing block highlighting mixed transfer & instabilities */}
      <div className="mt-4 rounded border border-border/80 bg-paper-warm/55 p-4">
        <MarkdownBlock content={ftMapflowMd} className="!text-[0.88rem] [&>p:first-child]:!mt-0 [&>p:last-child]:!mb-0" />
      </div>

      {/* Headline 3-seed summary cards: retry-sensitivity primary, no-retry raw & explanation beneath */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded border border-border bg-paper-warm/70 p-3.5">
          <div className="font-mono text-[10.5px] text-muted-foreground uppercase">
            Instance Micro F1 (13 Things · w/ retries)
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono">
            <span className="text-sm text-muted-foreground">
              {(base_raw.micro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-muted-foreground">→</span>
            <span className="text-lg font-semibold text-bolt">
              {(ft_retry_sensitivity.micro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-xs font-semibold text-bolt">
              +{((ft_retry_sensitivity.micro_f1 - base_raw.micro_f1) * 100).toFixed(2)} pp
            </span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-muted-foreground">
            No-retry raw: {(ft_raw.micro_f1 * 100).toFixed(2)}% (
            {ft_raw.micro_f1 - base_raw.micro_f1 >= 0 ? "+" : ""}
            {((ft_raw.micro_f1 - base_raw.micro_f1) * 100).toFixed(2)} pp) · Fewer SAM 3 runs (
            {base_raw.mean_runs.toFixed(1)} → {ft_raw.mean_runs.toFixed(1)}/task)
          </div>
        </div>

        <div className="rounded border border-border bg-paper-warm/70 p-3.5">
          <div className="font-mono text-[10.5px] text-muted-foreground uppercase">
            Instance Macro F1 (13 Things · w/ retries)
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono">
            <span className="text-sm text-muted-foreground">
              {(base_raw.macro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-muted-foreground">→</span>
            <span className="text-lg font-semibold text-bolt">
              {(ft_retry_sensitivity.macro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-xs font-semibold text-bolt">
              +{((ft_retry_sensitivity.macro_f1 - base_raw.macro_f1) * 100).toFixed(2)} pp
            </span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-muted-foreground">
            No-retry raw: {(ft_raw.macro_f1 * 100).toFixed(2)}% (
            {((ft_raw.macro_f1 - base_raw.macro_f1) * 100).toFixed(2)} pp; s1 fs-trains quirk = 0.000)
          </div>
        </div>

        <div className="rounded border border-border bg-paper-warm/70 p-3.5">
          <div className="font-mono text-[10.5px] text-muted-foreground uppercase">
            Region Area IoU (4 Stuff · w/ retries)
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono">
            <span className="text-sm text-muted-foreground">
              {(base_raw.macro_area_iou * 100).toFixed(2)}%
            </span>
            <span className="text-muted-foreground">→</span>
            <span className="text-lg font-semibold text-bolt">
              {(ft_retry_sensitivity.macro_area_iou * 100).toFixed(2)}%
            </span>
            <span className="text-xs font-semibold text-bolt">
              +{((ft_retry_sensitivity.macro_area_iou - base_raw.macro_area_iou) * 100).toFixed(2)} pp
            </span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-muted-foreground">
            No-retry raw: {(ft_raw.macro_area_iou * 100).toFixed(2)}% (
            {((ft_raw.macro_area_iou - base_raw.macro_area_iou) * 100).toFixed(2)} pp; s1 fs-railways quirk
            = 0.000)
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-[11.5px] text-muted-foreground">
        <span className="font-semibold text-foreground">Transparency note:</span>{" "}
        {ft_retry_sensitivity.explanation}
      </p>

      {/* 3 Curated Small Overlayed Raster Crops */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg font-medium text-foreground">
            Cherry-picked small raster crops (Base vs E066-R2 overlays)
          </h3>
          <span className="font-mono text-[10.5px] text-muted-foreground">
            3 small cropped previews · private GeoTIFFs/GT withheld
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {data.crops.map((crop) => {
            const seedLabel = crop.seed.replace(/^s(\d+)$/i, "seed $1");
            const seedDeltaPp = (crop.ft_f1 - crop.base_f1) * 100;
            return (
              <article
                key={crop.task}
                className="flex flex-col overflow-hidden rounded border border-border bg-background"
              >
                <div className="flex items-start justify-between gap-2 border-b border-border/80 bg-paper-warm px-3 py-2">
                  <div>
                    <div className="text-xs font-semibold text-foreground">{crop.title}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      class: {crop.class_name} · {seedLabel}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                        seedDeltaPp >= 0
                          ? "bg-bolt/12 text-bolt"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {seedLabel}: {seedDeltaPp >= 0 ? "+" : ""}
                      {seedDeltaPp.toFixed(1)} pp
                    </span>
                    <span className="font-mono text-[9.5px] text-muted-foreground">
                      3-seed mean: {crop.mean_delta_f1_pp >= 0 ? "+" : ""}
                      {crop.mean_delta_f1_pp.toFixed(1)} pp
                    </span>
                  </div>
                </div>

              <div className="grid grid-cols-2 gap-1.5 bg-paper-warm/50 p-2">
                <div>
                  <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#c24d2c]">Base</span>
                    <span className="text-muted-foreground">
                      F1 {(crop.base_f1 * 100).toFixed(1)}%
                    </span>
                  </div>
                  <img
                    src={crop.base_image}
                    alt={`${crop.title} base overlay`}
                    loading="lazy"
                    className="aspect-square w-full rounded-xs border border-border object-cover"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                    <span className="font-semibold text-bolt">E066-R2</span>
                    <span className="font-semibold text-foreground">
                      F1 {(crop.ft_f1 * 100).toFixed(1)}%
                    </span>
                  </div>
                  <img
                    src={crop.ft_image}
                    alt={`${crop.title} E066-R2 overlay`}
                    loading="lazy"
                    className="aspect-square w-full rounded-xs border border-bolt/50 object-cover"
                  />
                </div>
              </div>

              <p className="px-3 py-2.5 text-[11.5px] leading-snug text-muted-foreground">
                {crop.caption}
              </p>
            </article>
            );
          })}
        </div>
      </div>

      {/* Expandable Full 17-Task Table (Retry-Sensitivity scores + No-Retry Footnote) */}
      <div className="mt-5 border-t border-border/80 pt-3.5">
        <button
          type="button"
          onClick={() => setShowAllTasks((v) => !v)}
          className="font-mono text-xs font-medium text-bolt underline underline-offset-4"
        >
          {showAllTasks ? "Hide" : "Show"} full 17-class Mapflow 3-seed score table (13 things + 4 stuff, w/ retries)
        </button>

        {showAllTasks && (
          <div className="mt-3">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Table 3 · Mapflow Interactive 17-Class 3-Seed Breakdown (Base vs E066-R2, w/ retries)
              </div>
              <div className="font-mono text-[10.5px] text-muted-foreground">
                13 countable Things (F1@0.5) · 4 uncountable Stuff regions (Area IoU)
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-foreground bg-paper-warm text-[11px]">
                    <th className="px-2.5 py-1.5">Class</th>
                    <th className="px-2.5 py-1.5">Type</th>
                    <th className="px-2.5 py-1.5 text-right">GT Polygons</th>
                    <th className="px-2.5 py-1.5 text-right">Base F1</th>
                    <th className="px-2.5 py-1.5 text-right">E066-R2 F1 (w/ retry)</th>
                    <th className="px-2.5 py-1.5 text-right">Δ F1</th>
                    <th colSpan={3} className="border-l border-border/60 px-2.5 py-1.5 text-center">
                      Area IoU (Base → FT)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono text-[11px]">
                  {data.tasks.map((row) => {
                    const df1 = (row.ft_f1 - row.base_f1) * 100;
                    const baseIouPct = row.base_area_iou * 100;
                    const ftIouPct = row.ft_area_iou * 100;
                    const baseIouBest = baseIouPct > ftIouPct + 0.005;
                    const ftIouBest = ftIouPct > baseIouPct + 0.005;
                    return (
                      <tr key={row.task} className="hover:bg-paper-warm/70">
                        <td className="px-2.5 py-1.5 font-sans font-medium text-foreground">
                          {row.label}
                          {row.retried_s1 && <span className="font-mono text-bolt">*</span>}
                        </td>
                        <td className="px-2.5 py-1.5 text-[10px] text-muted-foreground uppercase">
                          {row.type}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums text-muted-foreground">
                          {row.gt_count}
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums text-muted-foreground">
                          {(row.base_f1 * 100).toFixed(2)}%
                        </td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums font-normal text-foreground">
                          {(row.ft_f1 * 100).toFixed(2)}%
                        </td>
                        <td
                          className={`px-2.5 py-1.5 text-right tabular-nums font-semibold ${
                            df1 > 1 ? "text-bolt" : df1 < -1 ? "text-destructive" : "text-muted-foreground"
                          }`}
                        >
                          {df1 >= 0 ? "+" : ""}
                          {df1.toFixed(2)} pp
                        </td>
                        <td
                          className={`border-l border-border/60 py-1.5 pr-1 pl-2.5 text-right tabular-nums whitespace-nowrap ${
                            baseIouBest ? "font-semibold text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {baseIouPct.toFixed(2)}%
                        </td>
                        <td className="w-5 px-0.5 py-1.5 text-center text-muted-foreground/60 select-none">
                          →
                        </td>
                        <td
                          className={`py-1.5 pr-2.5 pl-1 text-right tabular-nums whitespace-nowrap ${
                            ftIouBest ? "font-semibold text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {ftIouPct.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}

                  {/* Total summary rows matching the 3 headline KPI boxes above verbatim */}
                  {(() => {
                    const thingsGt = data.tasks
                      .filter((t) => t.type === "thing")
                      .reduce((acc, t) => acc + t.gt_count, 0);
                    const allGt = data.tasks.reduce((acc, t) => acc + t.gt_count, 0);
                    const dMacro = (ft_retry_sensitivity.macro_f1 - base_raw.macro_f1) * 100;
                    const dMicro = (ft_retry_sensitivity.micro_f1 - base_raw.micro_f1) * 100;
                    return (
                      <>
                        <tr className="border-t-2 border-foreground bg-paper-warm/75 font-semibold">
                          <td className="px-2.5 py-2 font-sans text-[11.5px] text-foreground">
                            Total · Macro F1 (13 Things) / Area IoU (4 Stuff)
                          </td>
                          <td className="px-2.5 py-2 text-[10px] text-foreground uppercase">MACRO</td>
                          <td className="px-2.5 py-2 text-right font-normal tabular-nums text-muted-foreground">
                            {thingsGt.toLocaleString()}
                          </td>
                          <td className="px-2.5 py-2 text-right font-medium tabular-nums text-foreground/80">
                            {(base_raw.macro_f1 * 100).toFixed(2)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold tabular-nums text-foreground">
                            {(ft_retry_sensitivity.macro_f1 * 100).toFixed(2)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold tabular-nums text-bolt">
                            {dMacro >= 0 ? "+" : ""}
                            {dMacro.toFixed(2)} pp
                          </td>
                          <td className="border-l border-border/60 py-2 pr-1 pl-2.5 text-right font-medium tabular-nums text-muted-foreground whitespace-nowrap">
                            {(base_raw.macro_area_iou * 100).toFixed(2)}%
                          </td>
                          <td className="w-5 px-0.5 py-2 text-center font-normal text-muted-foreground/60 select-none">
                            →
                          </td>
                          <td className="py-2 pr-2.5 pl-1 text-right font-bold tabular-nums text-foreground whitespace-nowrap">
                            {(ft_retry_sensitivity.macro_area_iou * 100).toFixed(2)}%
                          </td>
                        </tr>
                        <tr className="border-t border-border bg-paper-warm font-semibold">
                          <td className="px-2.5 py-2 font-sans text-[11.5px] text-foreground">
                            Total · Instance Micro F1 (13 Things) / All-17 Area IoU
                          </td>
                          <td className="px-2.5 py-2 text-[10px] text-foreground uppercase">MICRO</td>
                          <td className="px-2.5 py-2 text-right font-normal tabular-nums text-muted-foreground">
                            {allGt.toLocaleString()}
                          </td>
                          <td className="px-2.5 py-2 text-right font-medium tabular-nums text-foreground/80">
                            {(base_raw.micro_f1 * 100).toFixed(2)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-bold tabular-nums text-foreground">
                            {(ft_retry_sensitivity.micro_f1 * 100).toFixed(2)}%
                          </td>
                          <td className="px-2.5 py-2 text-right font-semibold tabular-nums text-bolt">
                            {dMicro >= 0 ? "+" : ""}
                            {dMicro.toFixed(2)} pp
                          </td>
                          <td className="border-l border-border/60 py-2 pr-1 pl-2.5 text-right font-medium tabular-nums text-muted-foreground whitespace-nowrap">
                            {(base_raw.all17_area_iou * 100).toFixed(2)}%
                          </td>
                          <td className="w-5 px-0.5 py-2 text-center font-normal text-muted-foreground/60 select-none">
                            →
                          </td>
                          <td className="py-2 pr-2.5 pl-1 text-right font-bold tabular-nums text-foreground whitespace-nowrap">
                            {(ft_retry_sensitivity.all17_area_iou * 100).toFixed(2)}%
                          </td>
                        </tr>
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>

            {/* Footnote reporting exact no-retry raw scores for the 2 retried tasks & composites */}
            <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">
              <span className="font-mono font-semibold text-foreground">* No-retry raw scores:</span>{" "}
              {retriedTasks
                .map((r) =>
                  r.type === "stuff"
                    ? `${r.label} raw Area IoU ${(r.ft_area_iou_raw * 100).toFixed(1)}% (vs ${(r.ft_area_iou * 100).toFixed(1)}% w/ s1 retry)`
                    : `${r.label} raw F1 ${(r.ft_f1_raw * 100).toFixed(1)}% / Area IoU ${(r.ft_area_iou_raw * 100).toFixed(1)}% (vs ${(r.ft_f1 * 100).toFixed(1)}% / ${(r.ft_area_iou * 100).toFixed(1)}% w/ s1 retry)`,
                )
                .join("; ")}
              . Unretried raw 3-seed means: Micro F1{" "}
              <span className="font-mono">{(ft_raw.micro_f1 * 100).toFixed(2)}%</span>, Macro F1{" "}
              <span className="font-mono">{(ft_raw.macro_f1 * 100).toFixed(2)}%</span>, Stuff Area IoU{" "}
              <span className="font-mono">{(ft_raw.macro_area_iou * 100).toFixed(2)}%</span> (
              {ft_raw.finished} tasks finished vs {ft_retry_sensitivity.finished} with retries).
            </p>
          </div>
        )}
      </div>

      {/* Completed Companion Model Staging Passes (Seed 1) */}
      {data.additional_runs.length > 0 && (
        <div className="mt-4 rounded border border-border/80 bg-paper-warm/60 p-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-mono text-[10.5px] font-semibold tracking-wider text-foreground uppercase">
              Companion Model Staging Passes (Seed 1 · Latest Completed)
            </div>
            <div className="font-mono text-[10px] text-muted-foreground">
              Ministral-3-8B &amp; Qwen3.5-9B passes still running on local staging queue
            </div>
          </div>
          <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
            {data.additional_runs.map((run) => (
              <div key={run.id} className="rounded border border-border/70 bg-card px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="font-semibold text-foreground">{run.id}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      run.finished_count > 0
                        ? "bg-bolt/12 text-bolt"
                        : "bg-destructive/10 text-destructive"
                    }`}
                  >
                    {run.finished_count}/{run.n_tasks} finished
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10.5px] text-muted-foreground">
                  <span>Micro F1: {run.micro_f1 != null ? `${(run.micro_f1 * 100).toFixed(2)}%` : "—"}</span>
                  <span>Macro F1: {run.macro_f1 != null ? `${(run.macro_f1 * 100).toFixed(2)}%` : "—"}</span>
                  <span>
                    Area IoU: {run.macro_area_iou != null ? `${(run.macro_area_iou * 100).toFixed(2)}%` : "—"}
                  </span>
                  {run.total_minutes != null && <span>{run.total_minutes.toFixed(1)}m</span>}
                </div>
                {run.note && (
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{run.note}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
