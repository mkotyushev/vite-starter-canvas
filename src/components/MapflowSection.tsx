import { useState } from "react";
import type { MapflowBundle } from "../types/report";

interface MapflowSectionProps {
  data: MapflowBundle;
}

export function MapflowSection({ data }: MapflowSectionProps) {
  const [showAllTasks, setShowAllTasks] = useState(false);
  const { base_raw, ft_raw, ft_retry_sensitivity } = data.bolt_3seed;

  return (
    <section className="rounded-md border border-border bg-card p-5">
      <div className="border-b border-border/80 pb-3.5">
        <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
          Downstream Agentic Transfer · Mapflow Interactive (SAM 3 MCP + Aerial Imagery)
        </div>
        <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
          Multi-turn geospatial segmentation agent evaluation (17 classes, 5,716 polygons)
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{data.benchmark_note}</p>
      </div>

      {/* Transparent 3-seed summary cards */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded border border-border bg-paper-warm/70 p-3.5">
          <div className="font-mono text-[10.5px] text-muted-foreground uppercase">
            Instance Micro F1 (13 Things)
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono">
            <span className="text-sm text-muted-foreground">
              {(base_raw.micro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-muted-foreground">→</span>
            <span className="text-lg font-semibold text-bolt">
              {(ft_raw.micro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-xs font-semibold text-bolt">
              +{((ft_raw.micro_f1 - base_raw.micro_f1) * 100).toFixed(2)} pp
            </span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-muted-foreground">
            Retry sensitivity: {(ft_retry_sensitivity.micro_f1 * 100).toFixed(2)}% · Fewer SAM3 runs (
            {base_raw.mean_runs.toFixed(1)} → {ft_raw.mean_runs.toFixed(1)}/task)
          </div>
        </div>

        <div className="rounded border border-border bg-paper-warm/70 p-3.5">
          <div className="font-mono text-[10.5px] text-muted-foreground uppercase">
            Instance Macro F1 (13 Things)
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono">
            <span className="text-sm text-muted-foreground">
              {(base_raw.macro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-muted-foreground">→</span>
            <span className="text-lg font-semibold text-foreground">
              {(ft_raw.macro_f1 * 100).toFixed(2)}%
            </span>
            <span className="text-xs text-muted-foreground">
              ({((ft_raw.macro_f1 - base_raw.macro_f1) * 100).toFixed(2)} pp raw)
            </span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-bolt">
            w/ s1 quirk retry: {(ft_retry_sensitivity.macro_f1 * 100).toFixed(2)}% (+
            {((ft_retry_sensitivity.macro_f1 - base_raw.macro_f1) * 100).toFixed(2)} pp)
          </div>
        </div>

        <div className="rounded border border-border bg-paper-warm/70 p-3.5">
          <div className="font-mono text-[10.5px] text-muted-foreground uppercase">
            Region Area IoU (4 Stuff)
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-mono">
            <span className="text-sm text-muted-foreground">
              {(base_raw.macro_area_iou * 100).toFixed(2)}%
            </span>
            <span className="text-muted-foreground">→</span>
            <span className="text-lg font-semibold text-foreground">
              {(ft_raw.macro_area_iou * 100).toFixed(2)}%
            </span>
            <span className="text-xs text-muted-foreground">
              ({((ft_raw.macro_area_iou - base_raw.macro_area_iou) * 100).toFixed(2)} pp raw)
            </span>
          </div>
          <div className="mt-1 font-mono text-[10.5px] text-bolt">
            w/ s1 quirk retry: {(ft_retry_sensitivity.macro_area_iou * 100).toFixed(2)}% (+
            {((ft_retry_sensitivity.macro_area_iou - base_raw.macro_area_iou) * 100).toFixed(2)} pp)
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
            Illustrative small raster crops (Base vs E066-R2 overlays)
          </h3>
          <span className="font-mono text-[10.5px] text-muted-foreground">
            3 small cropped previews · private GeoTIFFs/GT withheld
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {data.crops.map((crop) => (
            <article
              key={crop.task}
              className="flex flex-col overflow-hidden rounded border border-border bg-background"
            >
              <div className="flex items-center justify-between border-b border-border/80 bg-paper-warm px-3 py-2">
                <div>
                  <div className="text-xs font-semibold text-foreground">{crop.title}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">
                    class: {crop.class_name} · {crop.seed}
                  </div>
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                    crop.mean_delta_f1_pp >= 0
                      ? "bg-bolt/12 text-bolt"
                      : "bg-secondary text-foreground"
                  }`}
                >
                  3s Δ {crop.mean_delta_f1_pp >= 0 ? "+" : ""}
                  {crop.mean_delta_f1_pp.toFixed(1)} pp
                </span>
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
          ))}
        </div>
      </div>

      {/* Expandable Full 17-Task Table */}
      <div className="mt-5 border-t border-border/80 pt-3.5">
        <button
          type="button"
          onClick={() => setShowAllTasks((v) => !v)}
          className="font-mono text-xs font-medium text-bolt underline underline-offset-4"
        >
          {showAllTasks
            ? "Hide 17-class Mapflow breakdown"
            : "Show full 17-class Mapflow 3-seed score table (13 things + 4 stuff)"}
        </button>

        {showAllTasks && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-foreground bg-paper-warm text-[11px]">
                  <th className="px-2.5 py-1.5">Class</th>
                  <th className="px-2.5 py-1.5">Type</th>
                  <th className="px-2.5 py-1.5 text-right">GT Polygons</th>
                  <th className="px-2.5 py-1.5 text-right">Base F1</th>
                  <th className="px-2.5 py-1.5 text-right">E066-R2 F1</th>
                  <th className="px-2.5 py-1.5 text-right">Δ F1</th>
                  <th className="px-2.5 py-1.5 text-right">Area IoU (Base → FT)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono text-[11px]">
                {data.tasks.map((row) => {
                  const df1 = (row.ft_f1 - row.base_f1) * 100;
                  return (
                    <tr key={row.task} className="hover:bg-paper-warm/70">
                      <td className="px-2.5 py-1.5 font-sans font-medium text-foreground">
                        {row.label}
                        {row.note && (
                          <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                            ({row.note})
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-[10px] text-muted-foreground uppercase">
                        {row.type}
                      </td>
                      <td className="px-2.5 py-1.5 text-right text-muted-foreground">
                        {row.gt_count}
                      </td>
                      <td className="px-2.5 py-1.5 text-right text-muted-foreground">
                        {(row.base_f1 * 100).toFixed(1)}%
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-semibold text-foreground">
                        {(row.ft_f1 * 100).toFixed(1)}%
                      </td>
                      <td
                        className={`px-2.5 py-1.5 text-right font-semibold ${
                          df1 > 1 ? "text-bolt" : df1 < -1 ? "text-destructive" : "text-muted-foreground"
                        }`}
                      >
                        {df1 >= 0 ? "+" : ""}
                        {df1.toFixed(1)} pp
                      </td>
                      <td className="px-2.5 py-1.5 text-right text-muted-foreground">
                        {(row.base_area_iou * 100).toFixed(1)}% →{" "}
                        <span className="font-semibold text-foreground">
                          {(row.ft_area_iou * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data.followup_status && (
        <div className="mt-3 rounded border border-border/80 bg-paper-warm/60 px-3 py-2 font-mono text-[11px] text-muted-foreground">
          {data.followup_status}
        </div>
      )}
    </section>
  );
}
