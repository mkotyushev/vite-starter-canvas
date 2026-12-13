import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import ftEvalsIntroMd from "../content/ft-evals-intro.md?raw";
import ftEvalsDiscussionMd from "../content/ft-evals-discussion.md?raw";
import { adaptTaskDeepDive } from "../lib/reportData";
import { BoltThinkingTable } from "./BoltThinkingTable";
import { MarkdownBlock } from "./MarkdownBlock";
import { PerBenchmarkBarChart } from "./PerBenchmarkBarChart";
import type {
  DeepDiveBox,
  DeepDiveItem,
  ModelOverviewEntry,
  OverviewBundle,
  TaskDeepDiveBundle,
} from "../types/report";

interface DatasetDeepDiveProps {
  overview: OverviewBundle;
}

type DiffMode = "all" | "wins" | "regressions" | "both_fail" | "both_pass";

// Exact Table 1 order (RefCOCO-m default) + dynamic-resolution SAHI diagnostic at the end
const TASK_TABS: Array<{ id: string; label: string; tier: string; secondary?: boolean }> = [
  { id: "refcoco_m", label: "RefCOCO-m", tier: "Tier-1" },
  { id: "countbench", label: "CountBench", tier: "Tier-1" },
  { id: "coco_det", label: "COCO-Det", tier: "Tier-1" },
  { id: "ocrbench", label: "OCRBench", tier: "Tier-1" },
  { id: "cvbench", label: "CV-Bench", tier: "Tier-1" },
  { id: "behavior_ground", label: "BEHAVIOR-G", tier: "Tier-2" },
  { id: "behavior_vqa", label: "BEHAVIOR-V", tier: "Tier-2" },
  { id: "rf_odv2_local", label: "RF-ODv2", tier: "Tier-2" },
  { id: "mmmu", label: "MMMU", tier: "Retention" },
  { id: "realworldqa", label: "RealWorldQA", tier: "Retention" },
  { id: "mmlu_pro", label: "MMLU-Pro", tier: "Retention" },
  { id: "ifeval", label: "IFEval", tier: "Retention" },
  { id: "rf_odv2_local_sahi", label: "RF-ODv2 SAHI**", tier: "SAHI", secondary: true },
];

const MODEL_PAIRS: Array<{
  id: string;
  label: string;
  baseKey: string;
  bestKey: string;
  color: string;
  textColor?: string;
}> = [
  {
    id: "bolt_think",
    label: "Nemotron-Bolt (Think)",
    baseKey: "bolt_base_think",
    bestKey: "bolt_e066_r2_think",
    color: "var(--model-bolt)",
  },
  {
    id: "bolt_nothink",
    label: "Nemotron-Bolt (NoThink)",
    baseKey: "bolt_base_nothink",
    bestKey: "bolt_e066_r2_nothink",
    color: "var(--model-nothink)",
  },
  {
    id: "ministral_8b",
    label: "Ministral-3-8B",
    baseKey: "ministral8b_base",
    bestKey: "ministral8b_e058",
    color: "var(--mistral8)",
  },
  {
    id: "ministral_3b",
    label: "Ministral-3-3B",
    baseKey: "ministral3b_base",
    bestKey: "ministral3b_e056",
    color: "var(--mistral3)",
  },
  {
    id: "qwen35_9b",
    label: "Qwen3.5-9B*",
    baseKey: "qwen35_9b_base_nothink",
    bestKey: "qwen35_9b_e069_r1",
    color: "var(--qwen9)",
  },
];

function normRect(box: DeepDiveBox, coordOrder: "yxyx" | "xyxy") {
  const [a, b, c, d] = box.bbox;
  const [x1, y1, x2, y2] = coordOrder === "yxyx" ? [b, a, d, c] : [a, b, c, d];
  return {
    x: Math.max(0, Math.min(1000, x1)),
    y: Math.max(0, Math.min(1000, y1)),
    w: Math.max(2, Math.min(1000, x2) - Math.max(0, x1)),
    h: Math.max(2, Math.min(1000, y2) - Math.max(0, y1)),
  };
}

function ImageBoxOverlay({
  imageUrl,
  width,
  height,
  gtBoxes,
  baseBoxes,
  bestBoxes,
  coordOrder,
  showGt,
  showBase,
  showBest,
  bestColor,
}: {
  imageUrl: string;
  width?: number | null;
  height?: number | null;
  gtBoxes: DeepDiveBox[];
  baseBoxes: DeepDiveBox[];
  bestBoxes: DeepDiveBox[];
  coordOrder: "yxyx" | "xyxy";
  showGt: boolean;
  showBase: boolean;
  showBest: boolean;
  bestColor: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const totalBoxes =
    (showGt ? gtBoxes.length : 0) +
    (showBase ? baseBoxes.length : 0) +
    (showBest ? bestBoxes.length : 0);
  const dense = totalBoxes > 40;
  const strokeW = dense ? 2.2 : 4.2;
  const hasDims = Boolean(width && height && width > 0 && height > 0);
  const cappedMaxW = hasDims ? Math.round(300 * (width! / height!)) : 400;

  return (
    <div className="flex w-full min-w-0 max-w-full items-center justify-center overflow-hidden rounded border border-border bg-paper-warm p-1">
      <div
        className="relative w-full max-w-full overflow-hidden rounded-xs bg-foreground/5"
        style={{
          aspectRatio: hasDims ? `${width} / ${height}` : "4 / 3",
          maxWidth: `${cappedMaxW}px`,
        }}
      >
        {!imgFailed ? (
          <img
            src={imageUrl}
            alt="Evaluation sample"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-fill"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-xs text-muted-foreground">
            <Eye className="mb-1.5 h-4 w-4 opacity-50" />
            <span>Thumbnail loads from HF eval media dataset once published.</span>
            <span className="mt-1 font-mono text-[10px] opacity-75">
              Boxes rendered in normalized 0–1000 space
            </span>
          </div>
        )}

        {totalBoxes > 0 && (
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {showGt &&
              gtBoxes.map((b, i) => {
                const r = normRect(b, coordOrder);
                return (
                  <g key={`gt-${i}`}>
                    <rect
                      x={r.x}
                      y={r.y}
                      width={r.w}
                      height={r.h}
                      fill="none"
                      stroke="#15803d"
                      strokeWidth={strokeW}
                      strokeDasharray={dense ? "7 5" : "10 6"}
                      strokeOpacity={dense ? 0.72 : 0.9}
                    />
                    {!dense && b.label && (
                      <text
                        x={r.x + 4}
                        y={Math.max(22, r.y - 4)}
                        fill="#14532d"
                        fontSize="24"
                        fontFamily="monospace"
                        fontWeight="600"
                      >
                        {b.label.slice(0, 18)}
                      </text>
                    )}
                  </g>
                );
              })}

            {showBase &&
              baseBoxes.map((b, i) => {
                const r = normRect(b, coordOrder);
                return (
                  <rect
                    key={`base-${i}`}
                    x={r.x}
                    y={r.y}
                    width={r.w}
                    height={r.h}
                    fill="none"
                    stroke="#c24d2c"
                    strokeWidth={strokeW}
                    strokeOpacity={dense ? 0.58 : 0.85}
                  />
                );
              })}

            {showBest &&
              bestBoxes.map((b, i) => {
                const r = normRect(b, coordOrder);
                return (
                  <rect
                    key={`best-${i}`}
                    x={r.x}
                    y={r.y}
                    width={r.w}
                    height={r.h}
                    fill="none"
                    stroke={bestColor}
                    strokeWidth={strokeW + 0.5}
                    strokeOpacity={dense ? 0.78 : 0.95}
                  />
                );
              })}
          </svg>
        )}
      </div>
    </div>
  );
}

function DeepDiveExampleCard({
  item,
  taskData,
  activePair,
  mediaBaseUrl,
}: {
  item: DeepDiveItem;
  taskData: TaskDeepDiveBundle;
  activePair: (typeof MODEL_PAIRS)[number];
  mediaBaseUrl: string;
}) {
  // Per-example independent overlay toggles so readers can isolate GT, Base, or Recipe on any card
  const [showGt, setShowGt] = useState(true);
  const [showBase, setShowBase] = useState(true);
  const [showRecipe, setShowRecipe] = useState(true);

  const rBase = item.runs[activePair.baseKey];
  const rBest = item.runs[activePair.bestKey];
  const bPct = rBase?.score != null ? (rBase.score * 100).toFixed(1) : "—";
  const fPct = rBest?.score != null ? (rBest.score * 100).toFixed(1) : "—";
  const imageUrl =
    item.image_rel_path && mediaBaseUrl
      ? `${mediaBaseUrl.replace(/\/$/, "")}/${item.image_rel_path}`
      : "";

  return (
    <article className="flex min-w-0 max-w-full flex-col overflow-hidden rounded border border-border bg-background p-3 sm:p-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px]">
        <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
          #{item.index} · {item.item_id}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded bg-mistral8/14 px-1.5 py-0.5 text-mistral8">Base {bPct}%</span>
          <span
            className="rounded px-1.5 py-0.5 font-semibold"
            style={{
              backgroundColor: `color-mix(in srgb, ${activePair.color} 15%, transparent)`,
              color: activePair.textColor ?? activePair.color,
            }}
          >
            Recipe {fPct}%
          </span>
        </div>
      </div>

      {/* Per-example bounding-box layer toggles */}
      {taskData.has_boxes && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded bg-paper-warm/80 px-2.5 py-1.5 font-mono text-[10.5px]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={showGt}
                onChange={(e) => setShowGt(e.target.checked)}
                className="accent-gt-green"
              />
              <span className="text-gt-green">GT ({item.gt_boxes?.length ?? 0})</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={showBase}
                onChange={(e) => setShowBase(e.target.checked)}
                className="accent-mistral8"
              />
              <span className="text-mistral8">Base ({rBase?.num_pred ?? 0})</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1">
              <input
                type="checkbox"
                checked={showRecipe}
                onChange={(e) => setShowRecipe(e.target.checked)}
                className="accent-bolt"
              />
              <span style={{ color: activePair.textColor ?? activePair.color }}>Recipe ({rBest?.num_pred ?? 0})</span>
            </label>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <button
              type="button"
              onClick={() => {
                setShowGt(true);
                setShowBase(false);
                setShowRecipe(true);
              }}
              className="rounded px-1 py-0.5 hover:bg-card hover:text-foreground"
              title="Show GT + Recipe only"
            >
              GT+Recipe
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => {
                setShowGt(true);
                setShowBase(true);
                setShowRecipe(true);
              }}
              className="rounded px-1 py-0.5 hover:bg-card hover:text-foreground"
              title="Show all overlays"
            >
              All
            </button>
          </div>
        </div>
      )}

      {taskData.has_images && imageUrl && (
        <ImageBoxOverlay
          imageUrl={imageUrl}
          width={item.width}
          height={item.height}
          gtBoxes={item.gt_boxes ?? []}
          baseBoxes={rBase?.pred_boxes ?? []}
          bestBoxes={rBest?.pred_boxes ?? []}
          coordOrder={taskData.coord_order}
          showGt={showGt}
          showBase={showBase}
          showBest={showRecipe}
          bestColor={activePair.color}
        />
      )}

      {item.prompt && (
        <p className="mt-2 line-clamp-2 break-words text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Prompt:</span> {item.prompt}
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10.5px] text-muted-foreground">
        {item.stratum && <span>stratum: {item.stratum}</span>}
        {rBase?.loop_detected && <span className="text-destructive">Base loop</span>}
        {rBest?.loop_detected && <span className="text-destructive">Recipe loop</span>}
      </div>

      <details className="mt-2 border-t border-border/70 pt-2 text-[11.5px]">
        <summary className="cursor-pointer font-mono text-[11px] text-muted-foreground hover:text-foreground">
          Inspect GT, outputs &amp; reasoning trace
        </summary>
        <div className="mt-2 space-y-2 text-xs">
          {item.gt_summary && (
            <div>
              <div className="font-mono text-[10px] text-muted-foreground uppercase">Ground truth</div>
              <div className="mt-0.5 max-h-24 overflow-y-auto rounded bg-paper-warm p-2 font-mono text-[11px]">
                {item.gt_summary}
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="min-w-0">
              <div className="font-mono text-[10px] text-mistral8 uppercase">Base output</div>
              <div className="mt-0.5 max-h-32 overflow-y-auto break-words rounded bg-paper-warm p-2 font-mono text-[10.5px] whitespace-pre-wrap">
                {rBase?.pred_text || "—"}
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase" style={{ color: activePair.color }}>
                Recipe output
              </div>
              <div className="mt-0.5 max-h-32 overflow-y-auto break-words rounded bg-paper-warm p-2 font-mono text-[10.5px] whitespace-pre-wrap">
                {rBest?.pred_text || "—"}
              </div>
            </div>
          </div>
          {rBest?.reasoning && (
            <div>
              <div className="font-mono text-[10px] text-muted-foreground uppercase">
                Recipe reasoning trace
              </div>
              <div className="mt-0.5 max-h-32 overflow-y-auto rounded bg-paper-warm p-2 font-mono text-[10.5px] whitespace-pre-wrap text-muted-foreground">
                {rBest.reasoning}
              </div>
            </div>
          )}
        </div>
      </details>
    </article>
  );
}

function AlignedScoreCells({
  base,
  recipe,
  boldRow = false,
  muted = false,
}: {
  base: number | null | undefined;
  recipe: number | null | undefined;
  boldRow?: boolean;
  muted?: boolean;
}) {
  const delta = base != null && recipe != null ? recipe - base : null;
  const deltaClass = muted
    ? delta != null && delta > 0.05
      ? "text-bolt/70"
      : delta != null && delta < -0.5
        ? "text-destructive/70"
        : "text-muted-foreground"
    : delta != null && delta > 0.05
      ? "text-bolt"
      : delta != null && delta < -0.5
        ? "text-destructive"
        : "text-muted-foreground";

  if (base == null && recipe == null) {
    return (
      <td
        colSpan={4}
        className="border-l border-border/60 py-1.5 text-center text-muted-foreground/60"
      >
        —
      </td>
    );
  }

  return (
    <>
      <td
        className={`border-l border-border/60 py-1.5 pr-0.5 pl-2 text-right tabular-nums whitespace-nowrap ${
          boldRow
            ? "font-medium text-foreground/80"
            : muted
              ? "text-muted-foreground/80"
              : "text-muted-foreground"
        }`}
      >
        {base != null ? base.toFixed(2) : "—"}
      </td>
      <td className="px-0.5 py-1.5 text-center text-muted-foreground/55 select-none">→</td>
      <td
        className={`px-0.5 py-1.5 text-right tabular-nums whitespace-nowrap ${
          boldRow
            ? "font-bold text-foreground"
            : muted
              ? "font-normal text-foreground/75"
              : "font-normal text-foreground"
        }`}
      >
        {recipe != null ? recipe.toFixed(2) : "…"}
      </td>
      <td
        className={`py-1.5 pr-2.5 pl-1 text-right text-[10.5px] font-semibold tabular-nums whitespace-nowrap ${deltaClass}`}
      >
        {delta != null ? `(${delta >= 0 ? "+" : ""}${delta.toFixed(2)})` : ""}
      </td>
    </>
  );
}

export function DatasetDeepDive({ overview }: DatasetDeepDiveProps) {
  // Default to RefCOCO-m (first dataset in Table 1)
  const [selectedTask, setSelectedTask] = useState<string>("refcoco_m");
  const [selectedPairId, setSelectedPairId] = useState<string>("bolt_think");
  // Mode: All items is default per user spec
  const [diffMode, setDiffMode] = useState<DiffMode>("all");
  const [selectedStratum, setSelectedStratum] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(0);

  const [taskCache, setTaskCache] = useState<Record<string, TaskDeepDiveBundle>>({});
  const [loadingTask, setLoadingTask] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const pageSize = 8;
  const activePair = MODEL_PAIRS.find((p) => p.id === selectedPairId) ?? MODEL_PAIRS[0];
  const taskData = taskCache[selectedTask] ?? null;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (taskCache[selectedTask]) {
      setLoadError(null);
      return;
    }
    let cancelled = false;
    setLoadingTask(true);
    setLoadError(null);
    fetch(`/data/tasks/${selectedTask}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<TaskDeepDiveBundle>;
      })
      .then((json) => {
        if (!cancelled) {
          setTaskCache((prev) => ({ ...prev, [selectedTask]: adaptTaskDeepDive(json) }));
          setLoadingTask(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(String(err));
          setLoadingTask(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTask, taskCache]);

  useEffect(() => {
    setPage(0);
    setSelectedStratum("all");
  }, [selectedTask, selectedPairId, diffMode, search]);

  const filteredItems = useMemo(() => {
    if (!taskData) return [];
    const q = search.trim().toLowerCase();
    return taskData.items.filter((item: DeepDiveItem) => {
      if (selectedStratum !== "all" && item.stratum !== selectedStratum) return false;
      const rBase = item.runs[activePair.baseKey];
      const rBest = item.runs[activePair.bestKey];

      if (diffMode !== "all") {
        const bScore = rBase?.score ?? null;
        const fScore = rBest?.score ?? null;
        const bPass = rBase?.passed ?? (bScore != null ? bScore >= 0.5 : false);
        const fPass = rBest?.passed ?? (fScore != null ? fScore >= 0.5 : false);
        if (diffMode === "wins") {
          if (bScore != null && fScore != null) {
            if (!(fScore > bScore + 1e-4)) return false;
          } else if (!(fPass && !bPass)) {
            return false;
          }
        } else if (diffMode === "regressions") {
          if (bScore != null && fScore != null) {
            if (!(bScore > fScore + 1e-4)) return false;
          } else if (!(bPass && !fPass)) {
            return false;
          }
        } else if (diffMode === "both_pass" && !(bPass && fPass)) {
          return false;
        } else if (diffMode === "both_fail" && (bPass || fPass)) {
          return false;
        }
      }

      if (q) {
        const haystack = `${item.item_id} ${item.stratum ?? ""} ${item.prompt ?? ""} ${item.gt_summary ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [taskData, activePair, diffMode, selectedStratum, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const pagedItems = filteredItems.slice(page * pageSize, (page + 1) * pageSize);

  const primaryModels = overview.models.filter((m) => m.key !== "bolt_nothink");
  const boltThink = overview.models.find((m) => m.key === "bolt_think");
  const allCoreTasks = boltThink?.tasks ?? [];

  const tierGroups: Array<{
    key: "tier1" | "tier2" | "retention";
    badge: string;
    avgLabel: string;
    getAvg: (m: ModelOverviewEntry) => { base: number | null; best: number | null };
  }> = [
    {
      key: "tier1",
      badge: "Tier-1",
      avgLabel: "Tier-1 Perception Average",
      getAvg: (m) => ({ base: m.base.tier1_perception, best: m.best.tier1_perception }),
    },
    {
      key: "tier2",
      badge: "Tier-2",
      avgLabel: "Tier-2 Fresh Spatial Average",
      getAvg: (m) => ({ base: m.base.tier2_fresh_spatial, best: m.best.tier2_fresh_spatial }),
    },
    {
      key: "retention",
      badge: "Retention",
      avgLabel: "General Retention Average",
      getAvg: (m) => ({ base: m.base.general_retention, best: m.best.general_retention }),
    },
  ];

  const jumpToTaskInDeepDive = (taskId: string) => {
    setSelectedTask(taskId);
    const el = document.getElementById("dataset-deep-dive");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-6">
      {/* Compact Guide Block at the top of the Evals tab so readers spot Table 1, Deep-Dive & Mapflow */}
      <aside className="rounded-md border border-border bg-paper-warm/75 px-5 py-3.5">
        <MarkdownBlock content={ftEvalsIntroMd} className="!text-[0.87rem] [&>p]:!my-0" />
      </aside>

      {/* Section 1: Per-Benchmark Plot (Figure 1B) + Detailed Table 1 + 4-Point Summary in ONE card */}
      <section className="rounded-md border border-border bg-card p-5">
        {/* Figure 1B first (visual overview on top) */}
        <PerBenchmarkBarChart overview={overview} onSelectTask={jumpToTaskInDeepDive} />

        {/* Table 1 directly below Figure 1B */}
        <div id="table-1-breakdown" className="mt-6 scroll-mt-6 border-t border-border pt-5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border/80 pb-3">
            <div>
              <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Table 1 · Eval v3 Per-Benchmark Breakdown (Base → Recipe)
              </div>
              <h3 className="mt-0.5 font-serif text-lg font-medium text-foreground">
                Every task across Nemotron-Bolt (flagship) and 3 cross-architecture companions
              </h3>
            </div>
            <div className="font-mono text-[11px] text-muted-foreground">
              Native unclamped resolution · Greedy decoding
            </div>
          </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-paper-warm text-[11px]">
                <th rowSpan={2} className="border-b-2 border-foreground px-2.5 py-2 align-bottom font-sans font-semibold">
                  Benchmark (Metric)
                </th>
                <th rowSpan={2} className="border-b-2 border-foreground px-2 py-2 align-bottom font-sans font-semibold">
                  Tier
                </th>
                {primaryModels.map((m) => (
                  <th
                    key={m.key}
                    colSpan={4}
                    className="border-l border-border/60 px-2.5 pt-2 pb-1 text-center font-sans font-semibold"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 rounded-xs"
                        style={{ backgroundColor: m.color }}
                      />
                      {m.shortName}
                    </span>
                    <span className="ml-1.5 font-mono text-[10px] font-normal text-muted-foreground">
                      ({m.seeds} {m.seeds === 1 ? "seed" : "seeds"})
                    </span>
                  </th>
                ))}
              </tr>
              <tr className="border-b-2 border-foreground bg-paper-warm font-mono text-[10px] font-normal text-muted-foreground">
                {primaryModels.map((m) => (
                  <Fragment key={`sub-${m.key}`}>
                    <th className="border-l border-border/60 py-1 pr-0.5 pl-2 text-right font-normal">Base</th>
                    <th className="px-0.5 py-1 text-center font-normal">→</th>
                    <th className="px-0.5 py-1 text-right font-normal">Recipe</th>
                    <th className="py-1 pr-2.5 pl-1 text-right font-normal">(Δ)</th>
                  </Fragment>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-[11px]">
              {tierGroups.map((tg, tgIdx) => {
                const tierTasks = allCoreTasks.filter((t) => t.tier === tg.key);
                return (
                  <Fragment key={tg.key}>
                    {tierTasks.map((t, rowIdx) => (
                      <tr
                        key={t.task_id}
                        onClick={() => setSelectedTask(t.task_id)}
                        className={`cursor-pointer border-b border-border/70 transition hover:bg-paper-warm/80 ${
                          tgIdx > 0 && rowIdx === 0 ? "border-t-2 border-t-foreground/75" : ""
                        } ${selectedTask === t.task_id ? "bg-paper-warm" : ""}`}
                      >
                        <td className="px-2.5 py-1.5 font-sans font-medium text-foreground">
                          {t.label}{" "}
                          <span className="font-mono text-[10px] text-muted-foreground">({t.metric})</span>
                        </td>
                        <td className="px-2 py-1.5 font-mono text-[10px] text-muted-foreground uppercase">
                          {tg.badge}
                        </td>
                        {primaryModels.map((m) => {
                          const mt = m.tasks.find((x) => x.task_id === t.task_id);
                          return (
                            <AlignedScoreCells
                              key={`${t.task_id}-${m.key}`}
                              base={mt?.base}
                              recipe={mt?.best}
                            />
                          );
                        })}
                      </tr>
                    ))}

                    {/* Diagnostic dynamic-resolution SAHI* row beside RF-ODv2 (excluded from Tier-2 & All-12 averages) */}
                    {tg.key === "tier2" && (
                      <tr
                        onClick={() => setSelectedTask("rf_odv2_local_sahi")}
                        className={`cursor-pointer border-b border-dashed border-border/80 bg-paper-warm/35 transition hover:bg-paper-warm/75 ${
                          selectedTask === "rf_odv2_local_sahi" ? "bg-paper-warm/80" : ""
                        }`}
                      >
                        <td className="px-2.5 py-1.5 font-sans italic text-foreground/80">
                          RF-ODv2 SAHI**{" "}
                          <span className="font-mono text-[10px] not-italic text-muted-foreground">
                            (mAP@50, 3×3@560)
                          </span>
                        </td>
                        <td className="px-2 py-1.5 font-mono text-[10px] italic text-muted-foreground uppercase">
                          SAHI**
                        </td>
                        {primaryModels.map((m) => (
                          <AlignedScoreCells
                            key={`rf-sahi-${m.key}`}
                            base={m.sahi?.rf_odv2_base ?? null}
                            recipe={m.sahi?.rf_odv2_best ?? null}
                            muted
                          />
                        ))}
                      </tr>
                    )}

                    {/* Per-tier average row matching Overview numbers */}
                    <tr className="border-t border-border bg-paper-warm/65">
                      <td className="px-2.5 py-1.5 font-sans text-[11.5px] font-semibold text-foreground">
                        {tg.avgLabel}
                      </td>
                      <td className="px-2 py-1.5 font-mono text-[10px] font-semibold text-muted-foreground uppercase">
                        Avg
                      </td>
                      {primaryModels.map((m) => {
                        const avg = tg.getAvg(m);
                        return (
                          <AlignedScoreCells
                            key={`${tg.key}-avg-${m.key}`}
                            base={avg.base}
                            recipe={avg.best}
                            boldRow
                          />
                        );
                      })}
                    </tr>
                  </Fragment>
                );
              })}

              {/* Final All-12 Average Row */}
              <tr className="border-t-2 border-foreground bg-paper-warm">
                <td className="px-2.5 py-2 font-sans text-xs font-semibold text-foreground">
                  All-12 Macro Average
                </td>
                <td className="px-2 py-2 font-mono text-[10px] font-semibold text-foreground uppercase">
                  All-12
                </td>
                {primaryModels.map((m) => (
                  <AlignedScoreCells
                    key={`all12-avg-${m.key}`}
                    base={m.base.all12_avg}
                    recipe={m.best.all12_avg}
                    boldRow
                  />
                ))}
              </tr>
            </tbody>
          </table>
        </div>
          <div className="mt-2.5 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
            <p>
              Click any benchmark row above to load its item-level predictions in the Dataset Deep-Dive inspector below.
            </p>
            <p>
              <span className="font-medium text-foreground">* Qwen3.5-9B:</span> ran Stage-2 Round-1 SMPO only (no
              Stage-1 SFT).
            </p>
            <p>
              <span className="font-mono font-medium text-foreground">** RF-ODv2 SAHI:</span> uses inference-time dynamic
              tiled resolution (<span className="font-mono">3×3@560</span> crops + global pass + WBF fusion, seed 42 on
              Nemotron-Bolt; <span className="font-mono">38.45%</span> in NoThink) and is a secondary diagnostic not
              scored in the Tier-2 or All-12 averages.
            </p>
          </div>
        </div>

        {/* Concise 4-point results discussion directly below Table 1 */}
        <div className="mt-5 border-t border-border/80 pt-4">
          <MarkdownBlock
            content={ftEvalsDiscussionMd}
            className="!text-[0.88rem] [&_h3]:!mt-0 [&_h3]:!mb-2 [&_ul]:!mb-0"
          />
        </div>
      </section>

      {/* Section 1B: Table 2 — Nemotron-Bolt Reasoning Trace Lengths (Base vs Recipe) */}
      <BoltThinkingTable />

      {/* Section 2: Simplified Dataset Deep-Dive Browser (Base vs Recipe, Mode: All items default) */}
      <section id="dataset-deep-dive" className="scroll-mt-6 overflow-hidden rounded-md border border-border bg-card p-3.5 sm:p-5">
        <div className="flex flex-col gap-3 border-b border-border/80 pb-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Interactive Inspector · Seed 42 (Base vs Recipe)
              </div>
              <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
                Dataset Deep-Dive Browser
              </h2>
            </div>
            <div className="font-mono text-[11px] text-muted-foreground">
              Toggle GT / Base / Recipe overlays independently on each example card below
            </div>
          </div>

          {/* Model pair pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {MODEL_PAIRS.map((pair) => {
              const active = pair.id === selectedPairId;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => setSelectedPairId(pair.id)}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-paper-warm text-foreground hover:bg-accent"
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? "var(--background)" : pair.color }}
                  />
                  {pair.label}
                </button>
              );
            })}
          </div>

          {/* Task switcher in exact Table 1 order (RefCOCO-m default) + SAHI* footnote */}
          <div>
            <div className="flex flex-wrap gap-1.5">
              {TASK_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTask(t.id)}
                  className={`rounded-sm border px-2 py-1 font-mono text-[11px] transition ${
                    selectedTask === t.id
                      ? "border-bolt bg-bolt/10 font-semibold text-bolt"
                      : t.secondary
                        ? "border-dashed border-border bg-paper-warm/70 text-muted-foreground hover:text-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="mt-1.5 space-y-0.5 text-[11px] text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">* Qwen3.5-9B:</span> ran Stage-2 Round-1 SMPO only (no
                Stage-1 SFT).
              </p>
              <p>
                <span className="font-mono font-medium text-foreground">** RF-ODv2 SAHI:</span> runs inference-time
                dynamic tiled resolution (<span className="font-mono">3×3@560</span> crops + global pass + WBF
                fusion) and is a secondary diagnostic not scored in the 12-task Eval v3 composite.
              </p>
            </div>
          </div>

          {/* Filter controls: Mode: All items default */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "All items"],
                  ["wins", "Recipe wins"],
                  ["regressions", "Regressions"],
                  ["both_pass", "Both pass"],
                  ["both_fail", "Both fail"],
                ] as Array<[DiffMode, string]>
              ).map(([mId, mLabel]) => (
                <button
                  key={mId}
                  type="button"
                  onClick={() => setDiffMode(mId)}
                  className={`rounded-sm px-2.5 py-1 text-xs transition ${
                    diffMode === mId
                      ? "bg-secondary font-semibold text-foreground ring-1 ring-foreground/25"
                      : "text-muted-foreground hover:bg-paper-warm hover:text-foreground"
                  }`}
                >
                  {mLabel}
                </button>
              ))}

              {taskData && taskData.strata_list.length > 1 && (
                <select
                  value={selectedStratum}
                  onChange={(e) => setSelectedStratum(e.target.value)}
                  className="ml-1 rounded border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground"
                >
                  <option value="all">All strata</option>
                  {taskData.strata_list.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="relative w-full sm:w-auto">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item, class, prompt…"
                className="w-full rounded border border-border bg-background py-1 pr-2.5 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-bolt sm:w-52"
              />
            </div>
          </div>
        </div>

        {/* Quadrant summary strip for selected pair */}
        {taskData?.quadrants?.[activePair.id] && (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(() => {
              const q = taskData.quadrants[activePair.id];
              return (
                <>
                  <div className="rounded border border-border/80 bg-paper-warm/70 px-3 py-2">
                    <div className="font-mono text-[10px] text-muted-foreground uppercase">Recipe Wins</div>
                    <div className="font-mono text-base font-semibold text-bolt">{q.challenger_only}</div>
                  </div>
                  <div className="rounded border border-border/80 bg-paper-warm/70 px-3 py-2">
                    <div className="font-mono text-[10px] text-muted-foreground uppercase">Regressions</div>
                    <div className="font-mono text-base font-semibold text-destructive">
                      {q.baseline_only}
                    </div>
                  </div>
                  <div className="rounded border border-border/80 bg-paper-warm/70 px-3 py-2">
                    <div className="font-mono text-[10px] text-muted-foreground uppercase">Both Pass</div>
                    <div className="font-mono text-base font-semibold text-foreground">{q.both_pass}</div>
                  </div>
                  <div className="rounded border border-border/80 bg-paper-warm/70 px-3 py-2">
                    <div className="font-mono text-[10px] text-muted-foreground uppercase">Both Fail</div>
                    <div className="font-mono text-base font-semibold text-muted-foreground">
                      {q.both_fail}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Item grid */}
        <div className="mt-4">
          {loadingTask && (
            <div className="py-12 text-center font-mono text-xs text-muted-foreground">
              Loading {selectedTask} items…
            </div>
          )}
          {loadError && !loadingTask && (
            <div className="rounded border border-border bg-paper-warm p-6 text-center text-xs text-muted-foreground">
              Task payload <code>/data/tasks/{selectedTask}.json</code> is not loaded yet ({loadError}).
            </div>
          )}
          {!loadingTask && !loadError && taskData && (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
                <span>
                  Showing {pagedItems.length} of {filteredItems.length} items (total {taskData.items.length})
                </span>
                <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center rounded border border-border px-2 py-0.5 text-foreground disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="whitespace-nowrap">
                    Page {page + 1} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="inline-flex items-center rounded border border-border px-2 py-0.5 text-foreground disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {pagedItems.map((item) => (
                  <DeepDiveExampleCard
                    key={`${selectedTask}-${activePair.id}-${item.item_id}`}
                    item={item}
                    taskData={taskData}
                    activePair={activePair}
                    mediaBaseUrl={overview.media_base_url}
                  />
                ))}
              </div>

              {/* Bottom pagination bar mirroring top selector */}
              {filteredItems.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground">
                  <span>
                    Showing {pagedItems.length} of {filteredItems.length} items (total {taskData.items.length})
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => {
                        setPage((p) => Math.max(0, p - 1));
                        document.getElementById("dataset-deep-dive")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="inline-flex items-center rounded border border-border px-2 py-0.5 text-foreground disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="whitespace-nowrap">
                      Page {page + 1} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page + 1 >= totalPages}
                      onClick={() => {
                        setPage((p) => Math.min(totalPages - 1, p + 1));
                        document.getElementById("dataset-deep-dive")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="inline-flex items-center rounded border border-border px-2 py-0.5 text-foreground disabled:opacity-40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
