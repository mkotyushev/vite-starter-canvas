import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import { adaptTaskDeepDive } from "../lib/reportData";
import type {
  DeepDiveBox,
  DeepDiveItem,
  OverviewBundle,
  TaskDeepDiveBundle,
} from "../types/report";

interface DatasetDeepDiveProps {
  overview: OverviewBundle;
}

type DiffMode = "all" | "wins" | "regressions" | "both_fail" | "both_pass";

const TASK_TABS: Array<{ id: string; label: string; tier: string }> = [
  { id: "rf_odv2_local", label: "RF-ODv2", tier: "Tier-2" },
  { id: "refcoco_m", label: "RefCOCO-m", tier: "Tier-1" },
  { id: "coco_det", label: "COCO-Det", tier: "Tier-1" },
  { id: "behavior_ground", label: "BEHAVIOR-G", tier: "Tier-2" },
  { id: "behavior_vqa", label: "BEHAVIOR-V", tier: "Tier-2" },
  { id: "countbench", label: "CountBench", tier: "Tier-1" },
  { id: "ocrbench", label: "OCRBench", tier: "Tier-1" },
  { id: "cvbench", label: "CV-Bench", tier: "Tier-1" },
  { id: "mmmu", label: "MMMU", tier: "Retention" },
  { id: "realworldqa", label: "RealWorldQA", tier: "Retention" },
  { id: "mmlu_pro", label: "MMLU-Pro", tier: "Retention" },
  { id: "ifeval", label: "IFEval", tier: "Retention" },
  { id: "rf_odv2_local_sahi", label: "RF-ODv2 SAHI", tier: "SAHI" },
];

const MODEL_PAIRS: Array<{
  id: string;
  label: string;
  baseKey: string;
  bestKey: string;
  color: string;
}> = [
  {
    id: "bolt_think",
    label: "Nemotron-Bolt (Think)",
    baseKey: "bolt_base_think",
    bestKey: "bolt_e066_r2_think",
    color: "#1B6B4A",
  },
  {
    id: "bolt_nothink",
    label: "Nemotron-Bolt (NoThink)",
    baseKey: "bolt_base_nothink",
    bestKey: "bolt_e066_r2_nothink",
    color: "#2E8561",
  },
  {
    id: "ministral_8b",
    label: "Ministral-3-8B",
    baseKey: "ministral8b_base",
    bestKey: "ministral8b_e058",
    color: "#C24D2C",
  },
  {
    id: "ministral_3b",
    label: "Ministral-3-3B",
    baseKey: "ministral3b_base",
    bestKey: "ministral3b_e056",
    color: "#B5811C",
  },
  {
    id: "qwen35_9b",
    label: "Qwen3.5-9B",
    baseKey: "qwen35_9b_base_nothink",
    bestKey: "qwen35_9b_e069_r1",
    color: "#2A5C87",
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

  return (
    <div className="flex w-full items-center justify-center rounded border border-border bg-paper-warm p-1">
      <div
        className="relative w-full overflow-hidden rounded-xs bg-neutral-900/5"
        style={
          hasDims
            ? { aspectRatio: `${width} / ${height}`, maxHeight: "300px" }
            : { aspectRatio: "4 / 3" }
        }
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

export function DatasetDeepDive({ overview }: DatasetDeepDiveProps) {
  const [selectedTask, setSelectedTask] = useState<string>("rf_odv2_local");
  const [selectedPairId, setSelectedPairId] = useState<string>("bolt_think");
  // Mode: All items is default per user spec
  const [diffMode, setDiffMode] = useState<DiffMode>("all");
  const [selectedStratum, setSelectedStratum] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(0);
  const [showGt, setShowGt] = useState<boolean>(true);
  const [showBase, setShowBase] = useState<boolean>(true);
  const [showBest, setShowBest] = useState<boolean>(true);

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

  return (
    <div className="space-y-8">
      {/* Section 1: Detailed Per-Dataset Breakdown Table across all 4 models */}
      <section className="rounded-md border border-border bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border/80 pb-3">
          <div>
            <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              Table 1 · Eval v3 Per-Benchmark Breakdown (Base → Recipe)
            </div>
            <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
              Every task across Nemotron-Bolt (flagship) and 3 cross-architecture companions
            </h2>
          </div>
          <div className="font-mono text-[11px] text-muted-foreground">
            Native unclamped resolution · Greedy decoding
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-foreground bg-paper-warm text-[11px]">
                <th className="px-2.5 py-2 font-sans font-semibold">Benchmark (Metric)</th>
                <th className="px-2.5 py-2 font-sans font-semibold">Tier</th>
                {primaryModels.map((m) => (
                  <th key={m.key} className="px-2.5 py-2 text-right font-sans font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 rounded-xs"
                        style={{ backgroundColor: m.color }}
                      />
                      {m.shortName}
                    </span>
                    <div className="font-mono text-[10px] font-normal text-muted-foreground">
                      {m.seeds}s · Base → Best (Δ)
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-[11.5px]">
              {allCoreTasks.map((t) => (
                <tr
                  key={t.task_id}
                  onClick={() => setSelectedTask(t.task_id)}
                  className={`cursor-pointer transition hover:bg-paper-warm/80 ${
                    selectedTask === t.task_id ? "bg-paper-warm" : ""
                  }`}
                >
                  <td className="px-2.5 py-1.5 font-sans font-medium text-foreground">
                    {t.label}{" "}
                    <span className="font-mono text-[10px] text-muted-foreground">({t.metric})</span>
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground uppercase">
                    {t.tier}
                  </td>
                  {primaryModels.map((m) => {
                    const mt = m.tasks.find((x) => x.task_id === t.task_id);
                    const b = mt?.base;
                    const v = mt?.best;
                    const d = b != null && v != null ? v - b : null;
                    return (
                      <td key={m.key} className="px-2.5 py-1.5 text-right whitespace-nowrap">
                        {b != null ? (
                          v != null ? (
                            <span>
                              <span className="text-muted-foreground">{b.toFixed(1)}</span>
                              <span className="mx-1 text-muted-foreground/60">→</span>
                              <span className="font-semibold text-foreground">{v.toFixed(1)}</span>{" "}
                              <span
                                className={`text-[10.5px] font-semibold ${
                                  d != null && d > 0.05
                                    ? "text-bolt"
                                    : d != null && d < -0.5
                                      ? "text-destructive"
                                      : "text-muted-foreground"
                                }`}
                              >
                                ({d != null ? `${d >= 0 ? "+" : ""}${d.toFixed(1)}` : "—"})
                              </span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">{b.toFixed(1)} → …</span>
                          )
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2.5 text-[11px] text-muted-foreground">
          Click any benchmark row above to load its item-level predictions in the Dataset Deep-Dive inspector below.
        </p>
      </section>

      {/* Section 2: Simplified Dataset Deep-Dive Browser (Base vs Best, Mode: All items default) */}
      <section className="rounded-md border border-border bg-card p-5">
        <div className="flex flex-col gap-3 border-b border-border/80 pb-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Interactive Inspector · Seed 42 (Base vs Best)
              </div>
              <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
                Dataset Deep-Dive Browser
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono">
                <input
                  type="checkbox"
                  checked={showGt}
                  onChange={(e) => setShowGt(e.target.checked)}
                  className="accent-bolt"
                />
                <span className="text-[#15803d]">GT (dashed)</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono">
                <input
                  type="checkbox"
                  checked={showBase}
                  onChange={(e) => setShowBase(e.target.checked)}
                  className="accent-mistral8"
                />
                <span className="text-[#c24d2c]">Base</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono">
                <input
                  type="checkbox"
                  checked={showBest}
                  onChange={(e) => setShowBest(e.target.checked)}
                  className="accent-bolt"
                />
                <span style={{ color: activePair.color }}>Recipe Best</span>
              </label>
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
                    style={{ backgroundColor: active ? "#faf9f6" : pair.color }}
                  />
                  {pair.label}
                </button>
              );
            })}
          </div>

          {/* Task switcher */}
          <div className="flex flex-wrap gap-1.5">
            {TASK_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTask(t.id)}
                className={`rounded-sm border px-2 py-1 font-mono text-[11px] transition ${
                  selectedTask === t.id
                    ? "border-bolt bg-bolt/10 font-semibold text-bolt"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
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

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item, class, prompt…"
                className="w-52 rounded border border-border bg-background py-1 pr-2.5 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-bolt"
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
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                <span>
                  Showing {pagedItems.length} of {filteredItems.length} items (total {taskData.items.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center rounded border border-border px-2 py-0.5 text-foreground disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span>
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

              <div className="grid gap-4 md:grid-cols-2">
                {pagedItems.map((item) => {
                  const rBase = item.runs[activePair.baseKey];
                  const rBest = item.runs[activePair.bestKey];
                  const bPct = rBase?.score != null ? (rBase.score * 100).toFixed(1) : "—";
                  const fPct = rBest?.score != null ? (rBest.score * 100).toFixed(1) : "—";
                  const imageUrl =
                    item.image_rel_path && overview.media_base_url
                      ? `${overview.media_base_url.replace(/\/$/, "")}/${item.image_rel_path}`
                      : "";

                  return (
                    <article
                      key={item.item_id}
                      className="flex flex-col rounded border border-border bg-background p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="truncate font-semibold text-foreground">
                          #{item.index} · {item.item_id}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="rounded bg-[#c24d2c]/12 px-1.5 py-0.5 text-[#c24d2c]">
                            Base {bPct}%
                          </span>
                          <span
                            className="rounded px-1.5 py-0.5 font-semibold"
                            style={{
                              backgroundColor: `${activePair.color}1c`,
                              color: activePair.color,
                            }}
                          >
                            Best {fPct}%
                          </span>
                        </div>
                      </div>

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
                          showBest={showBest}
                          bestColor={activePair.color}
                        />
                      )}

                      {item.prompt && (
                        <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">Prompt:</span> {item.prompt}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap gap-2 font-mono text-[10.5px] text-muted-foreground">
                        {item.stratum && <span>stratum: {item.stratum}</span>}
                        {taskData.has_boxes && (
                          <span>
                            GT: {item.gt_boxes?.length ?? 0} · Base: {rBase?.num_pred ?? 0} · Best:{" "}
                            {rBest?.num_pred ?? 0}
                          </span>
                        )}
                        {rBase?.loop_detected && <span className="text-destructive">Base loop</span>}
                        {rBest?.loop_detected && <span className="text-destructive">Best loop</span>}
                      </div>

                      <details className="mt-2 border-t border-border/70 pt-2 text-[11.5px]">
                        <summary className="cursor-pointer font-mono text-[11px] text-muted-foreground hover:text-foreground">
                          Inspect GT, outputs &amp; reasoning trace
                        </summary>
                        <div className="mt-2 space-y-2 text-xs">
                          {item.gt_summary && (
                            <div>
                              <div className="font-mono text-[10px] text-muted-foreground uppercase">
                                Ground truth
                              </div>
                              <div className="mt-0.5 max-h-24 overflow-y-auto rounded bg-paper-warm p-2 font-mono text-[11px]">
                                {item.gt_summary}
                              </div>
                            </div>
                          )}
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <div className="font-mono text-[10px] text-[#c24d2c] uppercase">
                                Base output
                              </div>
                              <div className="mt-0.5 max-h-32 overflow-y-auto rounded bg-paper-warm p-2 font-mono text-[10.5px] whitespace-pre-wrap">
                                {rBase?.pred_text || "—"}
                              </div>
                            </div>
                            <div>
                              <div
                                className="font-mono text-[10px] uppercase"
                                style={{ color: activePair.color }}
                              >
                                Recipe Best output
                              </div>
                              <div className="mt-0.5 max-h-32 overflow-y-auto rounded bg-paper-warm p-2 font-mono text-[10.5px] whitespace-pre-wrap">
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
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
