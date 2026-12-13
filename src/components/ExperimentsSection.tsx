import { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";
import ftExperimentsIntroMd from "../content/ft-experiments-intro.md?raw";
import { MarkdownBlock } from "./MarkdownBlock";
import type { CausalConePreset, ExperimentNode, ExperimentsBundle } from "../types/report";

interface ExperimentsSectionProps {
  markdown: string;
  data: ExperimentsBundle;
}

const VERDICT_STYLE: Record<string, string> = {
  verified_win: "bg-bolt/12 text-bolt border-bolt/30",
  stepping_stone: "bg-cobalt/10 text-cobalt border-cobalt/25",
  open: "bg-mistral3/14 text-[#8c610d] dark:text-mistral3 border-mistral3/35",
  conditional_kill: "bg-destructive/10 text-destructive border-destructive/25",
  killed: "bg-destructive/10 text-destructive border-destructive/25",
  planned_ready: "bg-secondary text-muted-foreground border-border",
  conditional_ready: "bg-secondary text-muted-foreground border-border",
};

export function ExperimentsSection({ markdown, data }: ExperimentsSectionProps) {
  // Default to flagship Bolt causal cone in compact mode so Base + Final nodes are immediately visible
  const [activeConeId, setActiveConeId] = useState<string>(data.cones[0]?.id ?? "all");
  const [compactCone, setCompactCone] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    data.cones[0]?.target_node ?? null,
  );
  const [dirFilter, setDirFilter] = useState<string>("all");
  const [verdictFilter, setVerdictFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<"id" | "tier1" | "rf_odv2" | "spend">("id");
  const [sortDesc, setSortDesc] = useState<boolean>(false);

  const activeCone = useMemo(
    () => data.cones.find((c) => c.id === activeConeId) ?? null,
    [data.cones, activeConeId],
  );

  // Maps from nodeId -> cone when a node is a model's Base or Final checkpoint (used in Show All + cone views)
  const { baseByNodeId, targetByNodeId } = useMemo(() => {
    const baseMap = new Map<string, CausalConePreset>();
    const targetMap = new Map<string, CausalConePreset>();
    for (const c of data.cones) {
      if (c.base_node) baseMap.set(c.base_node, c);
      if (c.target_node) targetMap.set(c.target_node, c);
    }
    return { baseByNodeId: baseMap, targetByNodeId: targetMap };
  }, [data.cones]);

  const coneNodeSet = useMemo(
    () => (activeCone ? new Set(activeCone.node_ids) : null),
    [activeCone],
  );
  const coneEdgeSet = useMemo(
    () => (activeCone ? new Set(activeCone.edge_keys) : null),
    [activeCone],
  );

  // Deterministic horizontal swimlane layout by direction (D01..D07)
  const layout = useMemo(() => {
    const laneHeight = 90;
    const padLeft = 175;
    const nodeW = 118;
    const nodeH = 46;
    const colGap = 20;
    const topPad = 24;

    const filterToCone = compactCone && coneNodeSet != null;
    const visibleNodes = filterToCone
      ? data.nodes.filter((n) => coneNodeSet.has(n.id))
      : data.nodes;

    const byDir = new Map<string, ExperimentNode[]>();
    for (const d of data.directions) byDir.set(d.id, []);
    for (const n of visibleNodes) {
      if (!byDir.has(n.direction)) byDir.set(n.direction, []);
      byDir.get(n.direction)!.push(n);
    }

    const activeDirs = filterToCone
      ? data.directions.filter((d) => (byDir.get(d.id)?.length ?? 0) > 0)
      : data.directions;

    let maxCols = 1;
    const positions = new Map<string, { x: number; y: number; node: ExperimentNode }>();
    const laneMeta: Array<{ id: string; title: string; y: number; count: number; spend: number }> = [];

    activeDirs.forEach((dir, rowIdx) => {
      const list = (byDir.get(dir.id) ?? []).slice().sort((a, b) => a.id.localeCompare(b.id));
      maxCols = Math.max(maxCols, list.length);
      const y = topPad + rowIdx * laneHeight;
      laneMeta.push({
        id: dir.id,
        title: dir.title,
        y,
        count: list.length,
        spend: dir.spend_usd,
      });

      list.forEach((node, colIdx) => {
        const x = padLeft + colIdx * (nodeW + colGap);
        positions.set(node.id, { x, y: y + 24, node });
      });
    });

    const width = Math.max(960, padLeft + maxCols * (nodeW + colGap) + 32);
    const height = topPad + activeDirs.length * laneHeight + 20;
    return { positions, laneMeta, width, height, nodeW, nodeH, laneHeight };
  }, [data, compactCone, coneNodeSet]);

  const selectedNode = useMemo(
    () => data.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [data.nodes, selectedNodeId],
  );

  const filteredTable = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = data.nodes.filter((n) => {
      if (dirFilter !== "all" && n.direction !== dirFilter) return false;
      if (verdictFilter !== "all" && n.verdict !== verdictFilter) return false;
      if (q) {
        const hay = `${n.id} ${n.direction} ${n.title} ${n.model ?? ""} ${n.takeaway ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "id") cmp = a.id.localeCompare(b.id);
      else if (sortBy === "tier1") cmp = (a.tier1 ?? -1) - (b.tier1 ?? -1);
      else if (sortBy === "rf_odv2") cmp = (a.rf_odv2 ?? -1) - (b.rf_odv2 ?? -1);
      else if (sortBy === "spend") cmp = (a.spend_usd ?? 0) - (b.spend_usd ?? 0);
      return sortDesc ? -cmp : cmp;
    });

    return rows;
  }, [data.nodes, dirFilter, verdictFilter, search, sortBy, sortDesc]);

  const toggleSort = (col: "id" | "tier1" | "rf_odv2" | "spend") => {
    if (sortBy === col) setSortDesc((v) => !v);
    else {
      setSortBy(col);
      setSortDesc(col !== "id");
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Guide Block matching Evals & Deep-Dive style */}
      <aside className="rounded-md border border-border bg-paper-warm/75 px-5 py-3.5">
        <MarkdownBlock content={ftExperimentsIntroMd} className="!text-[0.87rem] [&>p]:!my-0" />
      </aside>

      {/* Editable narrative overview */}
      <section id="experiments-narrative" className="scroll-mt-6 rounded-md border border-border bg-card p-6 sm:p-8">
        <MarkdownBlock content={markdown} />
      </section>

      {/* Interactive Experiments Graph with 4 Causal Cone Presets */}
      <section id="experiments-graph" className="scroll-mt-6 rounded-md border border-border bg-card p-5">
        <div className="flex flex-col gap-3 border-b border-border/80 pb-3.5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Figure 3 · Causal Experiment Lineage ({data.nodes.length} Nodes · {data.directions.length}{" "}
                Directions)
              </div>
              <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
                Highlight causal cone for each model (Base &amp; Recipe highlighted)
              </h2>
            </div>
            <div className="font-mono text-[11px] text-muted-foreground">
              Click a model cone or any node to inspect ancestry
            </div>
          </div>

          {/* 4 Final Model Highlight Cone Buttons + Show All (single clean row; checkbox moved to details box) */}
          <div className="flex flex-wrap items-center gap-2">
            {data.cones.map((cone) => {
              const active = activeConeId === cone.id;
              return (
                <button
                  key={cone.id}
                  type="button"
                  onClick={() => {
                    setActiveConeId(cone.id);
                    setSelectedNodeId(cone.target_node);
                  }}
                  className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-paper-warm text-foreground hover:bg-accent"
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: active ? "var(--background)" : cone.color }}
                  />
                  <span>{cone.label}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? "text-background/80" : "text-muted-foreground"
                    }`}
                  >
                    ({cone.node_ids.length} nodes)
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveConeId("all")}
              className={`rounded border px-3 py-1.5 font-mono text-xs transition ${
                activeConeId === "all"
                  ? "border-foreground bg-foreground text-background font-medium"
                  : "border-border bg-paper-warm text-foreground hover:bg-accent"
              }`}
            >
              Show all
            </button>
          </div>

          {/* Fixed-height Model Details Box (zero vertical shift across all 4 models + Show all) */}
          <div className="flex min-h-[88px] flex-col justify-between gap-2 rounded border border-border/80 bg-paper-warm/80 px-3.5 py-2.5 text-xs">
            {activeCone ? (
              <>
                <div className="leading-snug">
                  <span className="font-semibold text-foreground">{activeCone.model_name}:</span>{" "}
                  <span className="text-muted-foreground">{activeCone.headline}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-1.5">
                  <span className="font-mono text-[11px] font-semibold" style={{ color: activeCone.color }}>
                    Base: {activeCone.base_node} → Recipe: {activeCone.target_node}
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={compactCone}
                      onChange={(e) => setCompactCone(e.target.checked)}
                      className="accent-bolt"
                    />
                    Compact cone only
                  </label>
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] leading-snug">
                  {data.cones.map((c) => (
                    <span key={c.id} className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-[2px]"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="font-medium text-foreground">{c.label}:</span>
                      <span style={{ color: c.color }}>
                        {c.base_node} → {c.target_node}
                      </span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-1.5 font-mono text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-3.5 text-[10.5px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-4 rounded-[2px] border border-dashed border-foreground" />
                      BASE
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-4 rounded-[2px] border-2 border-foreground bg-foreground/15" />
                      RECIPE
                    </span>
                  </div>
                  <span className="text-[11px]">Showing all {data.nodes.length} nodes</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Scrollable SVG Swimlane Graph */}
        <div className="mt-3 overflow-x-auto rounded border border-border/80 bg-paper-warm/45">
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="block select-none"
          >
            {/* Swimlane rows */}
            {layout.laneMeta.map((lane, idx) => (
              <g key={lane.id}>
                <rect
                  x={0}
                  y={lane.y}
                  width={layout.width}
                  height={layout.laneHeight}
                  fill={idx % 2 === 0 ? "var(--graph-lane-even)" : "var(--graph-lane-odd)"}
                  fillOpacity="0.82"
                />
                <line
                  x1={0}
                  y1={lane.y + layout.laneHeight}
                  x2={layout.width}
                  y2={lane.y + layout.laneHeight}
                  stroke="var(--border)"
                  strokeWidth="1"
                />
                <text
                  x={14}
                  y={lane.y + 34}
                  className="fill-foreground font-mono text-[11px] font-semibold"
                >
                  {lane.id}
                </text>
                <text
                  x={14}
                  y={lane.y + 50}
                  className="fill-muted-foreground font-sans text-[10.5px]"
                >
                  {lane.title.length > 24 ? `${lane.title.slice(0, 24)}…` : lane.title}
                </text>
                <text
                  x={14}
                  y={lane.y + 66}
                  className="fill-muted-foreground font-mono text-[9.5px]"
                >
                  {lane.count} exp · ${lane.spend.toFixed(0)}
                </text>
              </g>
            ))}

            {/* Edges */}
            {data.edges.map((edge, idx) => {
              const s = layout.positions.get(edge.source);
              const t = layout.positions.get(edge.target);
              if (!s || !t) return null;
              const edgeKey = `${edge.source}->${edge.target}`;
              const inCone = !coneEdgeSet || coneEdgeSet.has(edgeKey);
              const x1 = s.x + layout.nodeW;
              const y1 = s.y + layout.nodeH / 2;
              const x2 = t.x;
              const y2 = t.y + layout.nodeH / 2;
              const crossLane = s.node.direction !== t.node.direction;
              const midX = (x1 + x2) / 2;
              const path = crossLane
                ? `M ${x1} ${y1} C ${x1 + 36} ${y1}, ${x2 - 36} ${y2}, ${x2} ${y2}`
                : `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;

              return (
                <path
                  key={`${edgeKey}-${idx}`}
                  d={path}
                  fill="none"
                  stroke={inCone ? (activeCone?.color ?? "var(--muted-foreground)") : "var(--border)"}
                  strokeWidth={inCone ? (crossLane ? 1.8 : 1.5) : 0.9}
                  strokeDasharray={crossLane ? "4 3" : undefined}
                  strokeOpacity={inCone ? (activeCone ? 0.85 : 0.45) : 0.22}
                />
              );
            })}

            {/* Nodes */}
            {Array.from(layout.positions.values()).map(({ x, y, node }) => {
              const inCone = !coneNodeSet || coneNodeSet.has(node.id);
              const isSelected = selectedNodeId === node.id;

              // Determine whether this node is a highlighted BASE or FINAL endpoint
              const showAllMode = !activeCone;
              const targetCone = showAllMode
                ? targetByNodeId.get(node.id)
                : activeCone.target_node === node.id
                  ? activeCone
                  : undefined;
              const baseCone = showAllMode
                ? baseByNodeId.get(node.id)
                : activeCone.base_node === node.id
                  ? activeCone
                  : undefined;

              const isFinal = Boolean(targetCone);
              const isBase = Boolean(baseCone);
              const endpointColor = targetCone?.color ?? baseCone?.color;

              const strokeColor = endpointColor
                ? endpointColor
                : isSelected
                  ? "var(--foreground)"
                  : inCone
                    ? (activeCone?.color ?? "var(--muted-foreground)")
                    : "var(--border)";

              const strokeW = isFinal ? 2.4 : isBase ? 2.0 : isSelected ? 2 : 1.1;

              return (
                <g
                  key={node.id}
                  className="cursor-pointer"
                  opacity={inCone ? 1 : 0.24}
                  onClick={() => setSelectedNodeId(node.id)}
                >
                  <rect
                    x={x}
                    y={y}
                    width={layout.nodeW}
                    height={layout.nodeH}
                    rx={4}
                    fill="var(--card)"
                    stroke={strokeColor}
                    strokeWidth={strokeW}
                    strokeDasharray={isBase && !isFinal ? "4.5 2.5" : undefined}
                  />
                  {(isFinal || isBase) && endpointColor && (
                    <rect
                      x={x}
                      y={y}
                      width={layout.nodeW}
                      height={layout.nodeH}
                      rx={4}
                      fill={endpointColor}
                      fillOpacity={isFinal ? 0.16 : 0.09}
                      pointerEvents="none"
                    />
                  )}

                  {/* Crisp perched BASE / RECIPE pill badge */}
                  {(isFinal || isBase) && endpointColor && (
                    <g>
                      <rect
                        x={x + 6}
                        y={y - 8}
                        width={isFinal ? 44 : 34}
                        height={13}
                        rx={3}
                        fill={isFinal ? endpointColor : "var(--card)"}
                        stroke={endpointColor}
                        strokeWidth={1.1}
                      />
                      <text
                        x={x + 6 + (isFinal ? 22 : 17)}
                        y={y + 1.5}
                        textAnchor="middle"
                        fill={isFinal ? "var(--graph-pill-ink)" : endpointColor}
                        className="font-mono text-[8px] font-bold tracking-wide"
                      >
                        {isFinal ? "RECIPE" : "BASE"}
                      </text>
                    </g>
                  )}

                  <text
                    x={x + 8}
                    y={y + 18}
                    className="fill-foreground font-mono text-[10.5px] font-semibold"
                  >
                    {node.id}
                  </text>
                  {node.rf_odv2 != null && (
                    <text
                      x={x + layout.nodeW - 7}
                      y={y + 18}
                      textAnchor="end"
                      fill={endpointColor ?? "var(--muted-foreground)"}
                      className="font-mono text-[9.5px] font-semibold"
                    >
                      RF {node.rf_odv2.toFixed(1)}
                    </text>
                  )}
                  <text
                    x={x + 8}
                    y={y + 34}
                    className="fill-muted-foreground font-sans text-[9.5px]"
                  >
                    {(node.short_title || node.title).slice(0, 18)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected node inspector */}
        {selectedNode && (
          <div className="mt-3 rounded border border-border bg-paper-warm/70 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-foreground">
                  {selectedNode.id}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {selectedNode.direction}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                    VERDICT_STYLE[selectedNode.verdict] ?? "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {selectedNode.verdict}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 font-mono text-[11px] text-muted-foreground">
                {selectedNode.tier1 != null && <span>Tier-1: {selectedNode.tier1.toFixed(2)}%</span>}
                {selectedNode.rf_odv2 != null && (
                  <span>RF-ODv2: {selectedNode.rf_odv2.toFixed(2)}%</span>
                )}
                {selectedNode.retention != null && (
                  <span>Ret: {selectedNode.retention.toFixed(2)}%</span>
                )}
                {selectedNode.spend_usd != null && (
                  <span>Spend: ${selectedNode.spend_usd.toFixed(2)}</span>
                )}
              </div>
            </div>
            <div className="mt-1 font-medium text-foreground">{selectedNode.title}</div>
            {selectedNode.takeaway && (
              <p className="mt-1 text-muted-foreground">{selectedNode.takeaway}</p>
            )}
          </div>
        )}
      </section>

      {/* Flat Sortable & Filterable Experiments Table */}
      <section id="experiments-table" className="scroll-mt-6 rounded-md border border-border bg-card p-5">
        <div className="flex flex-col gap-3 border-b border-border/80 pb-3.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              Table 4 · Complete Experiment Ledger ({filteredTable.length} / {data.nodes.length} shown)
            </div>
            <h2 className="mt-0.5 font-serif text-xl font-medium text-foreground">
              Flat experiments table
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dirFilter}
              onChange={(e) => setDirFilter(e.target.value)}
              className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px]"
            >
              <option value="all">All directions</option>
              {data.directions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id}
                </option>
              ))}
            </select>

            <select
              value={verdictFilter}
              onChange={(e) => setVerdictFilter(e.target.value)}
              className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px]"
            >
              <option value="all">All verdicts</option>
              <option value="verified_win">verified_win</option>
              <option value="stepping_stone">stepping_stone</option>
              <option value="open">open</option>
              <option value="conditional_kill">conditional_kill</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter experiments…"
                className="w-44 rounded border border-border bg-background py-1 pr-2 pl-8 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 max-h-[520px] overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-paper-warm">
              <tr className="border-b-2 border-foreground text-[11px]">
                <th className="px-2.5 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort("id")}
                    className="inline-flex items-center gap-1 font-mono font-semibold"
                  >
                    ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-2 font-mono">Dir</th>
                <th className="px-2.5 py-2">Experiment</th>
                <th className="px-2.5 py-2 font-mono">Verdict</th>
                <th className="px-2.5 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("tier1")}
                    className="inline-flex items-center gap-1 font-mono font-semibold"
                  >
                    Tier-1 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("rf_odv2")}
                    className="inline-flex items-center gap-1 font-mono font-semibold"
                  >
                    RF-ODv2 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-2 text-right font-mono">Ret</th>
                <th className="px-2.5 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort("spend")}
                    className="inline-flex items-center gap-1 font-mono font-semibold"
                  >
                    Spend <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[11.5px]">
              {filteredTable.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedNodeId(row.id)}
                  className={`cursor-pointer hover:bg-paper-warm/75 ${
                    selectedNodeId === row.id ? "bg-paper-warm" : ""
                  }`}
                >
                  <td className="px-2.5 py-1.5 font-mono font-semibold text-foreground">{row.id}</td>
                  <td className="px-2.5 py-1.5 font-mono text-muted-foreground">{row.direction}</td>
                  <td className="max-w-md px-2.5 py-1.5">
                    <div className="font-medium text-foreground">{row.title}</div>
                    {row.takeaway && (
                      <div className="line-clamp-1 text-[11px] text-muted-foreground">
                        {row.takeaway}
                      </div>
                    )}
                  </td>
                  <td className="px-2.5 py-1.5">
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                        VERDICT_STYLE[row.verdict] ?? "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      {row.verdict}
                    </span>
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono">
                    {row.tier1 != null ? `${row.tier1.toFixed(1)}%` : "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono font-medium">
                    {row.rf_odv2 != null ? `${row.rf_odv2.toFixed(2)}%` : "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono text-muted-foreground">
                    {row.retention != null ? `${row.retention.toFixed(1)}%` : "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono text-muted-foreground">
                    {row.spend_usd != null ? `$${row.spend_usd.toFixed(2)}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
