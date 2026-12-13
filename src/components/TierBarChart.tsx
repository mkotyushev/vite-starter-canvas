import { useMemo, useState } from "react";
import type { ModelOverviewEntry, OverviewBundle } from "../types/report";

interface TierBarChartProps {
  data: OverviewBundle;
  onJumpToPerBenchmark?: () => void;
}

type TierField = "tier1_perception" | "tier2_fresh_spatial" | "general_retention" | "all12_avg";

const TIERS: Array<{
  key: TierField;
  stdKey: "tier1_std" | "tier2_std" | "retention_std" | "all12_std";
  label: string;
  sublabel: string;
  isSummary?: boolean;
}> = [
  { key: "tier1_perception", stdKey: "tier1_std", label: "Tier-1 Perception", sublabel: "5 benchmarks" },
  { key: "tier2_fresh_spatial", stdKey: "tier2_std", label: "Tier-2 Fresh Spatial", sublabel: "3 OOD tasks" },
  { key: "general_retention", stdKey: "retention_std", label: "General Retention", sublabel: "4 text & VQA" },
  { key: "all12_avg", stdKey: "all12_std", label: "All-12 Average", sublabel: "macro mean", isSummary: true },
];

interface HoverInfo {
  model: ModelOverviewEntry;
  tierLabel: string;
  base: number;
  best: number | null;
  baseStd?: number | null;
  bestStd?: number | null;
  x: number;
  y: number;
}

export function TierBarChart({ data, onJumpToPerBenchmark }: TierBarChartProps) {
  const [viewMode, setViewMode] = useState<"universal" | "bolt_dual">("universal");
  const [hover, setHover] = useState<HoverInfo | null>(null);

  const visibleModels = useMemo(() => {
    if (viewMode === "universal") {
      return data.models.filter((m) => m.key !== "bolt_nothink");
    }
    return data.models.filter((m) => m.key === "bolt_think" || m.key === "bolt_nothink");
  }, [data.models, viewMode]);

  const width = 920;
  const height = 370;
  const pad = { top: 44, right: 24, bottom: 56, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const yMax = 95;
  const yTicks = [0, 20, 40, 60, 80];
  const yScale = (v: number) => pad.top + plotH - (Math.max(0, Math.min(yMax, v)) / yMax) * plotH;

  const groupGap = 24;
  const summaryExtraGap = 18;
  const totalGaps = groupGap * (TIERS.length - 1) + summaryExtraGap;
  const groupW = (plotW - totalGaps) / TIERS.length;

  const nBars = visibleModels.length;
  const barGap = nBars <= 2 ? 18 : 8;
  const maxBarW = nBars <= 2 ? 56 : 36;
  const barW = Math.min(maxBarW, (groupW - 18 - barGap * (nBars - 1)) / Math.max(1, nBars));
  const barsClusterW = nBars * barW + (nBars - 1) * barGap;

  const groupLeft = (gi: number) =>
    pad.left + gi * (groupW + groupGap) + (gi === TIERS.length - 1 ? summaryExtraGap : 0);

  return (
    <figure className="rounded-md border border-border bg-card p-5">
      <div className="flex flex-col gap-3 border-b border-border/80 pb-3.5 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            <span>{viewMode === "universal" ? "Figure 1" : "Figure 2"}</span>
            <span>·</span>
            <span>Eval v3 Native Resolution</span>
          </div>
          <h2 className="mt-0.5 font-serif text-lg font-medium leading-snug text-foreground sm:text-[1.18rem]">
            {viewMode === "universal"
              ? "Dense vision gains across 3 VLM families with preserved general skills"
              : "Nemotron-3.5-Bolt-E4B dual-mode unlock: Think=med & fast NoThink"}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Solid bars show base checkpoints; hatched green/red caps show the open-data SFT + 2-round VLM-SMPO change.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onJumpToPerBenchmark && (
            <button
              type="button"
              onClick={onJumpToPerBenchmark}
              className="rounded border border-bolt/35 bg-bolt/8 px-2.5 py-1.5 font-mono text-[11px] font-medium text-bolt transition hover:bg-bolt/15"
            >
              Per-benchmark plot →
            </button>
          )}
          <div className="inline-flex rounded border border-border bg-paper-warm p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("universal")}
              className={`rounded-sm px-2.5 py-1 font-medium transition ${
                viewMode === "universal"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              4 Models (Universal)
            </button>
            <button
              type="button"
              onClick={() => setViewMode("bolt_dual")}
              className={`rounded-sm px-2.5 py-1 font-medium transition ${
                viewMode === "bolt_dual"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Bolt Dual-Mode
            </button>
          </div>
        </div>
      </div>

      {/* Minimal editorial legend (2 fixed lines so 4-Model <-> Bolt Dual-Mode never shifts vertically) */}
      <div className="mt-3 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {visibleModels.map((m) => (
            <div key={m.key} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: m.color }}
              />
              <span className={m.role === "flagship" ? "font-semibold text-foreground" : "text-foreground/85"}>
                {m.shortName}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {m.role === "flagship"
                  ? `(${m.trackLabel}, ${m.seeds} ${m.seeds === 1 ? "seed" : "seeds"})`
                  : `(${m.architecture}, ${m.seeds} ${m.seeds === 1 ? "seed" : "seeds"})`}
              </span>
            </div>
          ))}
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

      {/* Main SVG Plot */}
      <div className="relative mt-2 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[660px] select-none"
          role="img"
          aria-label="Tier comparison bar chart showing baseline scores and recipe improvements across models"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <pattern
              id="gain-hatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(42)"
            >
              <rect width="6" height="6" fill="#22C55E" fillOpacity="0.22" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#16A34A" strokeWidth="2.1" strokeOpacity="0.72" />
            </pattern>
            <pattern
              id="drop-hatch"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-45)"
            >
              <rect width="5" height="5" fill="#EF4444" fillOpacity="0.18" />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#DC2626" strokeWidth="1.8" strokeOpacity="0.72" />
            </pattern>
          </defs>

          {/* Subtle archival highlight behind the final Average column */}
          {(() => {
            const avgLeft = groupLeft(TIERS.length - 1);
            return (
              <g>
                <line
                  x1={avgLeft - summaryExtraGap / 2 - groupGap / 2}
                  y1={pad.top - 8}
                  x2={avgLeft - summaryExtraGap / 2 - groupGap / 2}
                  y2={pad.top + plotH + 10}
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeDasharray="3 3"
                />
                <rect
                  x={avgLeft - 6}
                  y={pad.top - 8}
                  width={groupW + 12}
                  height={plotH + 8}
                  rx="4"
                  fill="#EDE9DF"
                  fillOpacity="0.52"
                />
              </g>
            );
          })()}

          {/* Horizontal gridlines & Y ticks */}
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
                  strokeWidth={tick === 0 ? 1.2 : 0.75}
                  strokeDasharray={tick === 0 ? undefined : "2 3"}
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-muted-foreground font-mono text-[10.5px]"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Grouped bars */}
          {TIERS.map((tier, gi) => {
            const gLeft = groupLeft(gi);
            const startX = gLeft + (groupW - barsClusterW) / 2;

            return (
              <g key={tier.key}>
                {visibleModels.map((model, mi) => {
                  const baseVal = model.base[tier.key];
                  const bestVal = model.best[tier.key];
                  if (baseVal == null) return null;

                  const x = startX + mi * (barW + barGap);
                  const yZero = yScale(0);
                  const yBase = yScale(baseVal);
                  const hasBest = bestVal != null;
                  const yBest = hasBest ? yScale(bestVal) : yBase;
                  const delta = hasBest ? bestVal - baseVal : null;
                  const isGain = delta != null && delta >= 0.05;
                  const isDrop = delta != null && delta <= -0.05;

                  const topY = hasBest ? Math.min(yBase, yBest) : yBase;
                  const isFlagship = model.role === "flagship" && viewMode === "universal";

                  return (
                    <g
                      key={model.key}
                      className="cursor-pointer transition-opacity hover:opacity-90"
                      onMouseEnter={() =>
                        setHover({
                          model,
                          tierLabel: tier.label,
                          base: baseVal,
                          best: bestVal,
                          baseStd: model.base[tier.stdKey],
                          bestStd: model.best[tier.stdKey],
                          x: x + barW / 2,
                          y: topY,
                        })
                      }
                    >
                      {/* Solid portion (Base when gain/neutral, or Best when slight drop) */}
                      <rect
                        x={x}
                        y={isDrop ? yBest : yBase}
                        width={barW}
                        height={Math.max(1, yZero - (isDrop ? yBest : yBase))}
                        fill={model.color}
                        fillOpacity={isFlagship ? 0.94 : 0.84}
                        rx="1.5"
                      />

                      {/* Dashed hatched improvement cap (uniform bright green across all models) */}
                      {isGain && (
                        <rect
                          x={x + 0.75}
                          y={yBest}
                          width={barW - 1.5}
                          height={Math.max(2, yBase - yBest)}
                          fill="url(#gain-hatch)"
                          stroke="#16A34A"
                          strokeWidth="1.5"
                          strokeDasharray="3.5 2.2"
                          rx="1.5"
                        />
                      )}

                      {/* Honest negative-delta hatch band when best < base (uniform crimson red) */}
                      {isDrop && (
                        <g>
                          <rect
                            x={x + 0.75}
                            y={yBase}
                            width={barW - 1.5}
                            height={Math.max(2, yBest - yBase)}
                            fill="url(#drop-hatch)"
                            stroke="#DC2626"
                            strokeWidth="1.4"
                            strokeDasharray="2.5 2"
                            rx="1"
                          />
                        </g>
                      )}

                      {/* Subtle flagship baseline underline marker */}
                      {isFlagship && (
                        <line
                          x1={x}
                          y1={yZero + 4}
                          x2={x + barW}
                          y2={yZero + 4}
                          stroke={model.color}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Direct minimalist numeric labels */}
                      {hasBest ? (
                        <>
                          <text
                            x={x + barW / 2}
                            y={topY - 15}
                            textAnchor="middle"
                            fill={isDrop ? "#B91C1C" : isGain ? "#15803D" : "#57534E"}
                            className="font-mono text-[9.5px] font-semibold"
                          >
                            {delta != null
                              ? (() => {
                                  const s1 = `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}`;
                                  if (s1 === "-0.0" || (s1 === "+0.0" && Math.abs(delta) >= 0.01)) {
                                    return `${delta >= 0 ? "+" : ""}${delta.toFixed(2)}`;
                                  }
                                  return s1;
                                })()
                              : ""}
                          </text>
                          <text
                            x={x + barW / 2}
                            y={topY - 4.5}
                            textAnchor="middle"
                            className={`font-mono text-[10px] ${
                              isFlagship ? "fill-foreground font-semibold" : "fill-foreground/85 font-medium"
                            }`}
                          >
                            {bestVal.toFixed(1)}
                          </text>
                        </>
                      ) : (
                        <>
                          <text
                            x={x + barW / 2}
                            y={yBase - 14}
                            textAnchor="middle"
                            className="fill-muted-foreground font-mono text-[8.5px]"
                          >
                            running
                          </text>
                          <text
                            x={x + barW / 2}
                            y={yBase - 4.5}
                            textAnchor="middle"
                            className="fill-muted-foreground font-mono text-[10px]"
                          >
                            {baseVal.toFixed(1)}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

                {/* X-axis tick label */}
                <text
                  x={gLeft + groupW / 2}
                  y={pad.top + plotH + 22}
                  textAnchor="middle"
                  className={`font-sans text-[12px] ${
                    tier.isSummary ? "fill-foreground font-semibold" : "fill-foreground/90 font-medium"
                  }`}
                >
                  {tier.label}
                </text>
                <text
                  x={gLeft + groupW / 2}
                  y={pad.top + plotH + 37}
                  textAnchor="middle"
                  className="fill-muted-foreground font-mono text-[10px]"
                >
                  {tier.sublabel}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Crisp interactive hover card */}
        {hover && (
          <div
            className="pointer-events-none absolute z-20 w-60 rounded border border-border bg-card/98 p-2.5 text-xs shadow-sm"
            style={{
              left: `${Math.min(72, Math.max(4, (hover.x / width) * 100 - 12))}%`,
              top: `${Math.max(4, (hover.y / height) * 100 - 2)}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{hover.model.name}</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {hover.model.seeds} {hover.model.seeds === 1 ? "seed" : "seeds"}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">{hover.tierLabel}</div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 border-t border-border/70 pt-1.5 font-mono text-[11px]">
              <div>
                <div className="text-[10px] text-muted-foreground">Base</div>
                <div>
                  {hover.base.toFixed(2)}%
                  {hover.baseStd != null ? ` ±${hover.baseStd.toFixed(2)}` : ""}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground">Recipe</div>
                <div className="font-semibold">
                  {hover.best != null ? `${hover.best.toFixed(2)}%` : "pending"}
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

      {/* Footnote: honest Qwen3.5-9B* SMPO-only framing + Per-benchmark link */}
      <div className="mt-3 flex flex-col gap-2 border-t border-border/80 pt-2.5 text-[11.5px] leading-relaxed text-muted-foreground sm:flex-row sm:items-start sm:justify-between">
        <p className="max-w-4xl">
          <span className="font-semibold text-foreground">* Qwen3.5-9B (gray):</span> ran{" "}
          <span className="font-medium text-foreground">Stage-2 Round-1 SMPO only</span> (no Stage-1 SFT, no
          Round-2 recall-deficit SMPO). RL-only did not lift aggregate All-12 (
          <span className="font-mono">69.53% → 69.48%, -0.05 pp</span>), showing that preference tuning alone
          does not automatically raise composite accuracy on an already-strong VLM. Its gains are second-order
          calibration effects: RF-ODv2 loop collapse drops{" "}
          <span className="font-mono">3.15% → 0.00%</span>, duplicate boxes fall{" "}
          <span className="font-mono">-98.7%</span>, COCO absent-class false positives drop{" "}
          <span className="font-mono">92.0% → 4.0%</span> (<span className="font-mono">+15.61 pp</span>{" "}
          COCO-Det F1@50), and General Retention rises <span className="font-mono">+0.68 pp</span>.
        </p>
        {onJumpToPerBenchmark && (
          <button
            type="button"
            onClick={onJumpToPerBenchmark}
            className="shrink-0 font-mono text-[11px] font-medium text-bolt underline underline-offset-4 hover:opacity-80"
          >
            Per-benchmark plot →
          </button>
        )}
      </div>
    </figure>
  );
}
