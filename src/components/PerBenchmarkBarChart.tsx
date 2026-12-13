import { useMemo, useState } from "react";
import type { ModelOverviewEntry, OverviewBundle } from "../types/report";

interface PerBenchmarkBarChartProps {
  overview: OverviewBundle;
  onSelectTask?: (taskId: string) => void;
}

interface PlotSlot {
  id: string;
  taskId?: string;
  label: string;
  fullLabel: string;
  tierGroup: "tier1" | "tier2" | "retention" | "summary";
  isAverage?: boolean;
  isGrandSummary?: boolean;
  isSecondaryDiagnostic?: boolean;
  getValues: (m: ModelOverviewEntry) => { base: number | null; best: number | null };
}

interface HoverTip {
  model: ModelOverviewEntry;
  slotLabel: string;
  base: number;
  best: number | null;
  x: number;
  y: number;
}

const SHORT_LABELS: Record<string, string> = {
  refcoco_m: "RefCOCO",
  countbench: "Count",
  coco_det: "COCO-Det",
  ocrbench: "OCR",
  cvbench: "CV-Bench",
  behavior_ground: "BEH-Gnd",
  behavior_vqa: "BEH-VQA",
  rf_odv2_local: "RF-ODv2",
  mmmu: "MMMU",
  realworldqa: "RWQA",
  mmlu_pro: "MMLU-Pro",
  ifeval: "IFEval",
};

export function PerBenchmarkBarChart({ overview, onSelectTask }: PerBenchmarkBarChartProps) {
  const [hover, setHover] = useState<HoverTip | null>(null);

  const models = useMemo(
    () => overview.models.filter((m) => m.key !== "bolt_nothink"),
    [overview.models],
  );

  const slots = useMemo<PlotSlot[]>(() => {
    const bolt = models.find((m) => m.key === "bolt_think") ?? models[0];
    const tasks = bolt?.tasks ?? [];
    const byTier = (tier: "tier1" | "tier2" | "retention") =>
      tasks.filter((t) => t.tier === tier);

    const makeTaskSlot = (
      t: { task_id: string; label: string; metric: string },
      tierGroup: "tier1" | "tier2" | "retention",
    ): PlotSlot => ({
      id: t.task_id,
      taskId: t.task_id,
      label: SHORT_LABELS[t.task_id] ?? t.label,
      fullLabel: `${t.label} (${t.metric})`,
      tierGroup,
      getValues: (m) => {
        const found = m.tasks.find((x) => x.task_id === t.task_id);
        return { base: found?.base ?? null, best: found?.best ?? null };
      },
    });

    return [
      ...byTier("tier1").map((t) => makeTaskSlot(t, "tier1")),
      {
        id: "avg_tier1",
        label: "Tier-1 Avg",
        fullLabel: "Tier-1 Perception Average (5 tasks)",
        tierGroup: "tier1",
        isAverage: true,
        getValues: (m) => ({
          base: m.base.tier1_perception,
          best: m.best.tier1_perception,
        }),
      },
      ...byTier("tier2").map((t) => makeTaskSlot(t, "tier2")),
      {
        id: "rf_odv2_local_sahi",
        taskId: "rf_odv2_local_sahi",
        label: "RF-SAHI**",
        fullLabel: "RF-ODv2 SAHI** (mAP@50, dynamic 3×3@560 tiling · excluded from averages)",
        tierGroup: "tier2",
        isSecondaryDiagnostic: true,
        getValues: (m) => ({
          base: m.sahi?.rf_odv2_base ?? null,
          best: m.sahi?.rf_odv2_best ?? null,
        }),
      },
      {
        id: "avg_tier2",
        label: "Tier-2 Avg",
        fullLabel: "Tier-2 Fresh Spatial Average (3 core tasks; SAHI** excluded)",
        tierGroup: "tier2",
        isAverage: true,
        getValues: (m) => ({
          base: m.base.tier2_fresh_spatial,
          best: m.best.tier2_fresh_spatial,
        }),
      },
      ...byTier("retention").map((t) => makeTaskSlot(t, "retention")),
      {
        id: "avg_retention",
        label: "Ret. Avg",
        fullLabel: "General Retention Average (4 tasks)",
        tierGroup: "retention",
        isAverage: true,
        getValues: (m) => ({
          base: m.base.general_retention,
          best: m.best.general_retention,
        }),
      },
      {
        id: "avg_all12",
        label: "All-12 Avg",
        fullLabel: "All-12 Macro Average (SAHI** excluded)",
        tierGroup: "summary",
        isAverage: true,
        isGrandSummary: true,
        getValues: (m) => ({
          base: m.base.all12_avg,
          best: m.best.all12_avg,
        }),
      },
    ];
  }, [models]);

  const width = 1120;
  const height = 345;
  const pad = { top: 44, right: 16, bottom: 64, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const yMax = 100;
  const yTicks = [0, 20, 40, 60, 80, 100];
  const yScale = (v: number) => pad.top + plotH - (Math.max(0, Math.min(yMax, v)) / yMax) * plotH;

  // Extra spacing after each tier-average separator (indices: 5=T1 Avg, 10=T2 Avg, 15=Ret Avg)
  const baseGap = 7;
  const tierBreakExtra = 14;
  const breakAfterIdx = new Set([5, 10, 15]);
  const totalGaps = baseGap * (slots.length - 1) + breakAfterIdx.size * tierBreakExtra;
  const groupW = (plotW - totalGaps) / slots.length;

  const slotLefts = useMemo(() => {
    const out: number[] = [];
    let cursor = pad.left;
    for (let i = 0; i < slots.length; i++) {
      out.push(cursor);
      cursor += groupW + baseGap + (breakAfterIdx.has(i) ? tierBreakExtra : 0);
    }
    return out;
  }, [slots.length, groupW]);

  const nBars = models.length;
  const barGap = 2.0;
  const barW = Math.max(5.5, (groupW - 5 - barGap * (nBars - 1)) / Math.max(1, nBars));
  const clusterW = nBars * barW + (nBars - 1) * barGap;

  const tierSpans = [
    { label: "Tier-1 Perception", start: 0, end: 5 },
    { label: "Tier-2 Fresh Spatial (+ SAHI**)", start: 6, end: 10 },
    { label: "General Retention", start: 11, end: 15 },
    { label: "Macro", start: 16, end: 16 },
  ];

  return (
    <div id="per-benchmark-plot" className="scroll-mt-6">
      <div className="flex flex-col gap-2 border-b border-border/80 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            Figure 1B · Per-Benchmark Eval v3 Breakdown (All 12 Tasks + Tier Averages)
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
            Base vs. recipe scores across every benchmark in Table 1 order
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3.5 font-mono text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3.5 rounded-[1px] bg-foreground/75" />
            Base
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#15803D]">
            <span
              className="inline-block h-2.5 w-3.5 rounded-[1px] border border-dashed border-[#16A34A]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, rgba(22,163,74,0.34) 0px, rgba(22,163,74,0.34) 2px, rgba(34,197,94,0.12) 2px, rgba(34,197,94,0.12) 5px)",
              }}
            />
            +Recipe gain
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
            <span
              className="inline-block h-2.5 w-3.5 rounded-[1px] border border-dashed border-[#DC2626]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(-45deg, rgba(220,38,38,0.36) 0px, rgba(220,38,38,0.36) 2px, rgba(239,68,68,0.12) 2px, rgba(239,68,68,0.12) 5px)",
              }}
            />
            -Recipe drop
          </span>
        </div>
      </div>

      {/* Model color legend */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {models.map((m) => (
          <div key={m.key} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: m.color }}
            />
            <span className={m.role === "flagship" ? "font-semibold text-foreground" : "text-foreground/85"}>
              {m.shortName}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              ({m.seeds} {m.seeds === 1 ? "seed" : "seeds"})
            </span>
          </div>
        ))}
      </div>

      <div className="relative mt-2 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[840px] select-none"
          role="img"
          aria-label="Per-benchmark grouped bar chart showing baseline and recipe performance across 12 benchmarks, SAHI diagnostic, and tier averages"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <pattern
              id="pb-gain-hatch"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(42)"
            >
              <rect width="5" height="5" fill="#22C55E" fillOpacity="0.22" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#16A34A" strokeWidth="1.9" strokeOpacity="0.74" />
            </pattern>
            <pattern
              id="pb-gain-hatch-muted"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(42)"
            >
              <rect width="5" height="5" fill="#22C55E" fillOpacity="0.11" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#16A34A" strokeWidth="1.6" strokeOpacity="0.42" />
            </pattern>
            <pattern
              id="pb-drop-hatch"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-45)"
            >
              <rect width="5" height="5" fill="#EF4444" fillOpacity="0.18" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#DC2626" strokeWidth="1.6" strokeOpacity="0.74" />
            </pattern>
            <pattern
              id="pb-drop-hatch-muted"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-45)"
            >
              <rect width="5" height="5" fill="#EF4444" fillOpacity="0.1" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#DC2626" strokeWidth="1.4" strokeOpacity="0.42" />
            </pattern>
          </defs>

          {/* Tier bracket labels across top */}
          {tierSpans.map((span) => {
            const xStart = slotLefts[span.start];
            const xEnd = slotLefts[span.end] + groupW;
            const mid = (xStart + xEnd) / 2;
            return (
              <g key={span.label}>
                <line
                  x1={xStart + 2}
                  y1={24}
                  x2={xEnd - 2}
                  y2={24}
                  stroke="#C9C3B6"
                  strokeWidth="1"
                />
                <text
                  x={mid}
                  y={17}
                  textAnchor="middle"
                  className="fill-muted-foreground font-mono text-[10px] font-medium uppercase"
                >
                  {span.label}
                </text>
              </g>
            );
          })}

          {/* Subtle archival tint behind per-tier averages & All-12 + dashed box behind RF-SAHI* */}
          {slots.map((slot, si) => {
            const left = slotLefts[si];
            return (
              <g key={`bg-${slot.id}`}>
                {slot.isAverage && (
                  <rect
                    x={left - 2.5}
                    y={pad.top - 4}
                    width={groupW + 5}
                    height={plotH + 4}
                    rx="3"
                    fill={slot.isGrandSummary ? "#E7E1D3" : "#EFECE3"}
                    fillOpacity={slot.isGrandSummary ? "0.7" : "0.62"}
                  />
                )}
                {slot.isSecondaryDiagnostic && (
                  <rect
                    x={left - 2}
                    y={pad.top - 4}
                    width={groupW + 4}
                    height={plotH + 4}
                    rx="3"
                    fill="#F4F2EC"
                    fillOpacity="0.55"
                    stroke="#C7C1B5"
                    strokeWidth="0.9"
                    strokeDasharray="3 2.5"
                  />
                )}
                {breakAfterIdx.has(si) && (
                  <line
                    x1={left + groupW + (baseGap + tierBreakExtra) / 2}
                    y1={pad.top - 8}
                    x2={left + groupW + (baseGap + tierBreakExtra) / 2}
                    y2={pad.top + plotH + 12}
                    stroke="#3D3A34"
                    strokeOpacity={si === 15 ? 0.34 : 0.22}
                    strokeWidth={si === 15 ? 1.3 : 1}
                    strokeDasharray="3 3"
                  />
                )}
              </g>
            );
          })}

          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#D9D4C8"
                  strokeWidth={tick === 0 ? 1.2 : 0.7}
                  strokeDasharray={tick === 0 ? undefined : "2 3"}
                />
                <text
                  x={pad.left - 7}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-muted-foreground font-mono text-[10px]"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Grouped bars */}
          {slots.map((slot, si) => {
            const gLeft = slotLefts[si];
            const startX = gLeft + (groupW - clusterW) / 2;
            const yZero = yScale(0);
            const muted = Boolean(slot.isSecondaryDiagnostic);

            return (
              <g
                key={slot.id}
                className={slot.taskId && onSelectTask ? "cursor-pointer" : undefined}
                onClick={() => {
                  if (slot.taskId && onSelectTask) onSelectTask(slot.taskId);
                }}
              >
                {models.map((model, mi) => {
                  const { base: baseVal, best: bestVal } = slot.getValues(model);
                  if (baseVal == null) return null;

                  const x = startX + mi * (barW + barGap);
                  const yBase = yScale(baseVal);
                  const hasBest = bestVal != null;
                  const yBest = hasBest ? yScale(bestVal) : yBase;
                  const delta = hasBest ? bestVal - baseVal : null;
                  const isGain = delta != null && delta >= 0.05;
                  const isDrop = delta != null && delta <= -0.05;
                  const topY = hasBest ? Math.min(yBase, yBest) : yBase;

                  return (
                    <g
                      key={model.key}
                      onMouseEnter={() =>
                        setHover({
                          model,
                          slotLabel: slot.fullLabel,
                          base: baseVal,
                          best: bestVal,
                          x: x + barW / 2,
                          y: topY,
                        })
                      }
                    >
                      {/* Solid portion (bleaker opacity for secondary SAHI* diagnostic) */}
                      <rect
                        x={x}
                        y={isDrop ? yBest : yBase}
                        width={barW}
                        height={Math.max(1, yZero - (isDrop ? yBest : yBase))}
                        fill={model.color}
                        fillOpacity={muted ? 0.44 : model.role === "flagship" ? 0.94 : 0.84}
                        rx="1"
                      />

                      {/* Dashed hatched gain cap (uniform bright green; bleaker for SAHI*) */}
                      {isGain && (
                        <rect
                          x={x + 0.5}
                          y={yBest}
                          width={Math.max(1, barW - 1)}
                          height={Math.max(1.5, yBase - yBest)}
                          fill={muted ? "url(#pb-gain-hatch-muted)" : "url(#pb-gain-hatch)"}
                          stroke="#16A34A"
                          strokeOpacity={muted ? 0.52 : 1}
                          strokeWidth="1.2"
                          strokeDasharray="2.5 1.8"
                          rx="1"
                        />
                      )}

                      {/* Honest crimson drop band */}
                      {isDrop && (
                        <rect
                          x={x + 0.5}
                          y={yBase}
                          width={Math.max(1, barW - 1)}
                          height={Math.max(1.5, yBest - yBase)}
                          fill={muted ? "url(#pb-drop-hatch-muted)" : "url(#pb-drop-hatch)"}
                          stroke="#DC2626"
                          strokeOpacity={muted ? 0.52 : 1}
                          strokeWidth="1.15"
                          strokeDasharray="2 1.6"
                          rx="1"
                        />
                      )}
                    </g>
                  );
                })}

                {/* X-tick label */}
                <text
                  x={gLeft + groupW / 2}
                  y={pad.top + plotH + 17}
                  textAnchor="middle"
                  className={`font-mono text-[9.2px] ${
                    slot.isAverage
                      ? "fill-foreground font-semibold"
                      : slot.isSecondaryDiagnostic
                        ? "fill-muted-foreground italic"
                        : "fill-muted-foreground font-normal"
                  }`}
                >
                  {slot.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hover && (
          <div
            className="pointer-events-none absolute z-20 w-64 rounded border border-border bg-card/98 p-2.5 text-xs shadow-sm"
            style={{
              left: `${Math.min(72, Math.max(2, (hover.x / width) * 100 - 11))}%`,
              top: `${Math.max(2, (hover.y / height) * 100 - 4)}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{hover.model.shortName}</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {hover.model.seeds} {hover.model.seeds === 1 ? "seed" : "seeds"}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">{hover.slotLabel}</div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 border-t border-border/70 pt-1.5 font-mono text-[11px]">
              <div>
                <div className="text-[10px] text-muted-foreground">Base</div>
                <div>{hover.base.toFixed(2)}%</div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Recipe</div>
                <div className="font-semibold">
                  {hover.best != null ? `${hover.best.toFixed(2)}%` : "—"}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Delta</div>
                <div
                  className="font-semibold"
                  style={{
                    color:
                      hover.best == null
                        ? undefined
                        : hover.best < hover.base - 0.04
                          ? "#B91C1C"
                          : hover.best > hover.base + 0.04
                            ? "#15803D"
                            : "#57534E",
                  }}
                >
                  {hover.best != null
                    ? `${hover.best - hover.base >= 0 ? "+" : ""}${(hover.best - hover.base).toFixed(2)}`
                    : "—"}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        <p>
          Hover any bar for exact Base → Recipe scores, or click any task column to jump directly to its item-level
          predictions in the Dataset Deep-Dive below.
        </p>
        <p>
          <span className="font-medium text-foreground">* Qwen3.5-9B (gray):</span> ran Stage-2 Round-1 SMPO only
          (no Stage-1 SFT).
        </p>
        <p>
          <span className="font-mono font-medium text-foreground">** RF-ODv2 SAHI:</span> (muted bars beside
          RF-ODv2) runs inference-time dynamic tiled resolution (<span className="font-mono">3×3@560</span> crops +
          global pass + WBF fusion, seed 42 on Nemotron-Bolt) and is a secondary diagnostic not scored in the Tier-2
          or All-12 averages.
        </p>
      </div>
    </div>
  );
}
