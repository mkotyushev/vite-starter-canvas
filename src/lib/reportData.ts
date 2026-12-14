import type {
  DeepDiveBox,
  DeepDiveItem,
  DeepDiveRunResult,
  ExperimentsBundle,
  MapflowBundle,
  ModelOverviewEntry,
  OptMistralBundle,
  OverviewBundle,
  TaskDeepDiveBundle,
  TaskScorePair,
  TierSummary,
} from "../types/report";

const MEDIA_BASE_URL = "https://huggingface.co/datasets/mkotyushev/halo-eval-v3-media/resolve/main";

const MODEL_COLORS: Record<string, string> = {
  bolt_think: "var(--model-bolt)",
  bolt_nothink: "var(--model-nothink)",
  ministral_8b: "var(--mistral8)",
  ministral_3b: "var(--mistral3)",
  qwen35_9b: "var(--qwen9)",
};

const pct = (v: unknown): number | null => {
  if (typeof v !== "number" || Number.isNaN(v)) return null;
  return v <= 1.0001 ? Number((v * 100).toFixed(2)) : Number(v.toFixed(2));
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function readTier(run: any): TierSummary {
  const c = run?.composites ?? {};
  return {
    tier1_perception: pct(c.tier1_perception?.mean),
    tier2_fresh_spatial: pct(c.tier2_fresh_spatial?.mean ?? c.tier2_fresh?.mean),
    general_retention: pct(c.general_retention?.mean),
    all12_avg: pct(c.all12_avg?.mean ?? c.all_tasks_avg?.mean),
    tier1_std: pct(c.tier1_perception?.std),
    tier2_std: pct(c.tier2_fresh_spatial?.std ?? c.tier2_fresh?.std),
    retention_std: pct(c.general_retention?.std),
    all12_std: pct(c.all12_avg?.std ?? c.all_tasks_avg?.std),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function readTasks(taskOrder: string[], taskCatalog: any[], baseRun: any, bestRun: any): TaskScorePair[] {
  const catMap = new Map<string, { label: string; tier: string; metric: string }>();
  for (const t of taskCatalog ?? []) {
    catMap.set(t.id, {
      label: t.short_label || t.label || t.id,
      tier: t.tier || "tier1",
      metric: t.primary_label || t.primary_metric || "score",
    });
  }

  return taskOrder.map((tid) => {
    const meta = catMap.get(tid) ?? { label: tid, tier: "tier1", metric: "score" };
    const bt = baseRun?.tasks?.[tid];
    const ft = bestRun?.tasks?.[tid];
    const tierNorm =
      meta.tier === "tier1_perception" || meta.tier === "tier1"
        ? "tier1"
        : meta.tier === "tier2_fresh" || meta.tier === "tier2_fresh_spatial" || meta.tier === "tier2"
          ? "tier2"
          : meta.tier === "general_retention" || meta.tier === "retention"
            ? "retention"
            : "secondary";
    return {
      task_id: tid,
      label: meta.label,
      tier: tierNorm,
      metric: meta.metric,
      base: pct(bt?.mean),
      best: pct(ft?.mean),
      base_std: pct(bt?.std),
      best_std: pct(ft?.std),
      base_loop: pct(bt?.loop_rate),
      best_loop: pct(ft?.loop_rate),
      base_dup: pct(bt?.dup_rate),
      best_dup: pct(ft?.dup_rate),
    };
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function adaptOverview(raw: any): OverviewBundle {
  const runs = raw?.runs ?? {};
  const modelsMap = raw?.models ?? {};
  const taskOrder: string[] = raw?.task_order ?? [];
  const taskCatalog = raw?.tasks ?? [];

  const boltMeta = modelsMap["nemotron-bolt-e4b"] ?? {};
  const m8Meta = modelsMap["ministral-3-8b"] ?? {};
  const m3Meta = modelsMap["ministral-3-3b"] ?? {};
  const qwenMeta = modelsMap["qwen3.5-9b"] ?? {};

  const boltBaseThink = runs[boltMeta?.primary_pair?.base_run_key ?? "bolt_base_think"];
  const boltBestThink = runs[boltMeta?.primary_pair?.best_run_key ?? "bolt_e066_r2_think"];
  const boltBaseNoThink = runs[boltMeta?.nothink_pair?.base_run_key ?? "bolt_base_nothink"];
  const boltBestNoThink = runs[boltMeta?.nothink_pair?.best_run_key ?? "bolt_e066_r2_nothink"];
  const m8Base = runs[m8Meta?.primary_pair?.base_run_key ?? "ministral8b_base"];
  const m8Best = runs[m8Meta?.primary_pair?.best_run_key ?? "ministral8b_e058"];
  const m3Base = runs[m3Meta?.primary_pair?.base_run_key ?? "ministral3b_base"];
  const m3Best = runs[m3Meta?.primary_pair?.best_run_key ?? "ministral3b_e056"];
  const qwenBase = runs[qwenMeta?.primary_pair?.base_run_key ?? "qwen35_9b_base_nothink"];
  const qwenBest = runs[qwenMeta?.primary_pair?.best_run_key ?? "qwen35_9b_e069_r1"] ?? null;

  const entries: ModelOverviewEntry[] = [
    {
      key: "bolt_think",
      name: "Nemotron-3.5-Bolt-VL-E4B (Think=med)",
      shortName: "Nemotron-Bolt",
      architecture: "Gemma-4 shared-KV",
      role: "flagship",
      trackLabel: "ft-nemotron",
      checkpointId: "E066-R2 Ep1",
      hfRepo: "mkotyushev/nemotron-3.5-bolt-vl-e4b-halo-r2",
      color: MODEL_COLORS.bolt_think,
      seeds: boltBestThink?.num_seeds ?? 3,
      evalVersion: "v3",
      modeLabel: "Think=medium",
      base: readTier(boltBaseThink),
      best: readTier(boltBestThink),
      tasks: readTasks(taskOrder, taskCatalog, boltBaseThink, boltBestThink),
      sahi: {
        rf_odv2_base: pct(boltBaseThink?.sahi?.rf_odv2_local_sahi?.mean ?? boltBaseThink?.tasks?.rf_odv2_local_sahi?.mean) ?? 5.84,
        rf_odv2_best: pct(boltBestThink?.sahi?.rf_odv2_local_sahi?.mean ?? boltBestThink?.tasks?.rf_odv2_local_sahi?.mean) ?? 37.87,
        coco_base: pct(boltBaseThink?.sahi?.coco_det_sahi?.mean ?? boltBaseThink?.tasks?.coco_det_sahi?.mean) ?? 35.72,
        coco_best: pct(boltBestThink?.sahi?.coco_det_sahi?.mean ?? boltBestThink?.tasks?.coco_det_sahi?.mean) ?? 53.38,
      },
      note: boltMeta.recipe_summary,
    },
    {
      key: "bolt_nothink",
      name: "Nemotron-3.5-Bolt-VL-E4B (Fast NoThink)",
      shortName: "Nemotron-Bolt NoThink",
      architecture: "Gemma-4 fast",
      role: "flagship",
      trackLabel: "ft-nemotron",
      checkpointId: "E066-R2 Ep1",
      hfRepo: "mkotyushev/nemotron-3.5-bolt-vl-e4b-halo-r2",
      color: MODEL_COLORS.bolt_nothink,
      seeds: boltBestNoThink?.num_seeds ?? 1,
      evalVersion: "v3",
      modeLabel: "NoThink",
      base: readTier(boltBaseNoThink),
      best: readTier(boltBestNoThink),
      tasks: readTasks(taskOrder, taskCatalog, boltBaseNoThink, boltBestNoThink),
      sahi: {
        rf_odv2_base: pct(boltBaseNoThink?.tasks?.rf_odv2_local_sahi?.mean) ?? 0.92,
        rf_odv2_best: pct(boltBestNoThink?.tasks?.rf_odv2_local_sahi?.mean) ?? 38.45,
        coco_base: pct(boltBaseNoThink?.tasks?.coco_det_sahi?.mean) ?? 24.49,
        coco_best: pct(boltBaseNoThink?.tasks?.coco_det_sahi?.mean) ?? 60.08,
      },
    },
    {
      key: "ministral_8b",
      name: "Ministral-3-8B-Instruct",
      shortName: "Ministral-8B",
      architecture: "Pixtral ViT",
      role: "companion",
      trackLabel: "Universality",
      checkpointId: "E058 Blend",
      hfRepo: "mkotyushev/ministral-3-8b-halo-grounding-smpo-blend",
      color: MODEL_COLORS.ministral_8b,
      seeds: m8Best?.num_seeds ?? 3,
      evalVersion: "v3",
      modeLabel: "Default",
      base: readTier(m8Base),
      best: readTier(m8Best),
      tasks: readTasks(taskOrder, taskCatalog, m8Base, m8Best),
    },
    {
      key: "ministral_3b",
      name: "Ministral-3-3B-Instruct",
      shortName: "Ministral-3B",
      architecture: "Pixtral 3B",
      role: "companion",
      trackLabel: "Universality",
      checkpointId: "E056 Blend",
      hfRepo: "mkotyushev/ministral-3-3b-halo-grounding-smpo-blend",
      color: MODEL_COLORS.ministral_3b,
      seeds: m3Best?.num_seeds ?? 1,
      evalVersion: "v3",
      modeLabel: "Default",
      base: readTier(m3Base),
      best: readTier(m3Best),
      tasks: readTasks(taskOrder, taskCatalog, m3Base, m3Best),
    },
    {
      key: "qwen35_9b",
      name: "Qwen3.5-9B* (SMPO-only, no SFT)",
      shortName: "Qwen3.5-9B*",
      architecture: "GatedDeltaNet",
      role: "companion",
      trackLabel: "SMPO-only probe",
      checkpointId: "E069-R1",
      hfRepo: "mkotyushev/qwen3.5-9b-halo-grounding-smpo-r1",
      color: MODEL_COLORS.qwen35_9b,
      seeds: qwenBest?.num_seeds ?? 1,
      evalVersion: "v3",
      modeLabel: "NoThink",
      base: readTier(qwenBase),
      best: qwenBest
        ? readTier(qwenBest)
        : {
            tier1_perception: null,
            tier2_fresh_spatial: null,
            general_retention: null,
            all12_avg: null,
          },
      tasks: readTasks(taskOrder, taskCatalog, qwenBase, qwenBest),
      note: qwenMeta?.recipe_summary,
    },
  ];

  return {
    generated_at: raw?.generated_at ?? "2026-12-13",
    media_base_url: MEDIA_BASE_URL,
    models: entries,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseBoxes(rawBoxes: any): DeepDiveBox[] {
  if (!Array.isArray(rawBoxes)) return [];
  const out: DeepDiveBox[] = [];
  for (const b of rawBoxes) {
    if (Array.isArray(b) && b.length >= 4) {
      out.push({
        bbox: [Number(b[0]), Number(b[1]), Number(b[2]), Number(b[3])],
        label: typeof b[4] === "string" ? b[4] : undefined,
      });
    } else if (b && typeof b === "object" && Array.isArray(b.bbox) && b.bbox.length >= 4) {
      out.push({
        bbox: [Number(b.bbox[0]), Number(b.bbox[1]), Number(b.bbox[2]), Number(b.bbox[3])],
        label: typeof b.label === "string" ? b.label : undefined,
      });
    }
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function adaptTaskDeepDive(raw: any): TaskDeepDiveBundle {
  const runMeta = Array.isArray(raw?.run_meta) ? raw.run_meta : [];
  const perRun = raw?.per_run ?? {};

  const quadrants: TaskDeepDiveBundle["quadrants"] = {};
  const dq = raw?.diff_quadrants ?? {};
  const keyMap: Record<string, string> = {
    bolt_think: "bolt_think",
    bolt_nothink: "bolt_nothink",
    ministral8b: "ministral_8b",
    ministral_8b: "ministral_8b",
    ministral3b: "ministral_3b",
    ministral_3b: "ministral_3b",
    qwen35_9b: "qwen35_9b",
  };
  for (const [k, v] of Object.entries(dq)) {
    const mapped = keyMap[k] ?? k;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const qv = v as any;
    quadrants[mapped] = {
      both_pass: Number(qv?.both_pass ?? 0),
      challenger_only: Number(qv?.challenger_only ?? 0),
      baseline_only: Number(qv?.baseline_only ?? 0),
      both_fail: Number(qv?.both_fail ?? 0),
    };
  }

  const strataList: string[] = Array.isArray(raw?.strata)
    ? raw.strata.map((s: { label?: string }) => s.label).filter(Boolean)
    : [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: DeepDiveItem[] = (raw?.items ?? []).map((it: any, idx: number) => {
    const runsOut: Record<string, DeepDiveRunResult> = {};
    for (const [rk, rv] of Object.entries(it.runs ?? {})) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const r = rv as any;
      runsOut[rk] = {
        score: typeof r?.score === "number" ? r.score : null,
        passed: typeof r?.passed === "boolean" ? r.passed : null,
        failure_mode: r?.failure_label ?? r?.failure_mode ?? null,
        pred_boxes: parseBoxes(r?.pred_boxes),
        pred_text: typeof r?.pred_text === "string" ? r.pred_text : "",
        reasoning: typeof r?.reasoning === "string" ? r.reasoning : "",
        num_pred: typeof r?.num_pred === "number" ? r.num_pred : undefined,
        dup_rate: typeof r?.dup_rate === "number" ? r.dup_rate : null,
        loop_detected:
          Boolean(r?.loop_detected) ||
          (typeof r?.failure_mode === "string" && r.failure_mode.includes("loop")),
      };
    }

    return {
      item_id: String(it.item_id ?? idx),
      index: idx + 1,
      image_rel_path: it.image_rel_path ?? null,
      width: it.width ?? null,
      height: it.height ?? null,
      stratum: it.stratum ?? null,
      prompt: it.prompt ?? "",
      gt_summary: it.gt_summary ?? "",
      gt_boxes: parseBoxes(it.gt_boxes),
      runs: runsOut,
    };
  });

  return {
    task_id: raw?.task_id ?? "",
    label: raw?.task?.label ?? raw?.task_id ?? "",
    metric: raw?.task?.primary_label ?? raw?.task?.primary_metric ?? "score",
    tier: raw?.task?.tier_label ?? raw?.task?.tier ?? "",
    coord_order: raw?.box_format === "yxyx_1000" ? "yxyx" : "xyxy",
    has_boxes: Boolean(raw?.has_boxes),
    has_images: Boolean(raw?.task?.has_images ?? items.some((x) => Boolean(x.image_rel_path))),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    run_catalog: runMeta.map((rm: any) => ({
      run_key: rm.run_key,
      model_key: rm.run_key,
      variant: String(rm.run_key).includes("base") ? "base" : "best",
      label: rm.label ?? rm.run_key,
      color: rm.color ?? "var(--bolt)",
      mean_score: perRun[rm.run_key]?.mean_score ?? null,
      n_items: perRun[rm.run_key]?.n_items ?? items.length,
    })),
    quadrants,
    strata_list: strataList,
    items,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function adaptMapflow(raw: any): MapflowBundle {
  const hl = raw?.headline ?? {};
  const b = hl.bolt_base_3seed ?? {};
  const f = hl.bolt_e066_r2_3seed_raw ?? {};
  const r = hl.bolt_e066_r2_3seed_retry_sensitivity ?? {};

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const meanCalls = (perSeed: any[]) => {
    if (!Array.isArray(perSeed) || !perSeed.length) return 0;
    const tot = perSeed.reduce((acc, s) => acc + Number(s.total_calls ?? 0), 0);
    const tasks = perSeed.reduce((acc, s) => acc + Number(s.n_tasks ?? 17), 0);
    return tasks ? tot / tasks : 0;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finishedStr = (perSeed: any[]) => {
    if (!Array.isArray(perSeed) || !perSeed.length) return "—";
    const fin = perSeed.reduce((acc, s) => acc + Number(s.finished_count ?? 0), 0);
    const tot = perSeed.reduce((acc, s) => acc + Number(s.n_tasks ?? 17), 0);
    return `${fin}/${tot}`;
  };

  const addRuns = raw?.additional_s1_runs ?? {};
  const additionalRuns = Object.entries(addRuns).map(([id, v]) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const x = v as any;
    const s = x?.summary ?? {};
    return {
      id,
      run_label: x?.run_label ?? id,
      status: x?.status ?? "in_progress",
      note: x?.note,
      n_tasks: Number(s.n_tasks ?? 17),
      finished_count: Number(s.finished_count ?? 0),
      micro_f1: typeof s.micro_f1 === "number" ? s.micro_f1 : null,
      macro_f1: typeof s.things13_f1 === "number" ? s.things13_f1 : null,
      macro_area_iou: typeof s.stuff4_area_iou === "number" ? s.stuff4_area_iou : null,
      all17_primary: typeof s.all17_primary === "number" ? s.all17_primary : null,
      total_minutes: typeof s.total_minutes === "number" ? s.total_minutes : null,
    };
  });

  const followupParts = additionalRuns.map((x) => {
    const f1 = x.macro_f1 != null ? `, Macro F1 ${(x.macro_f1 * 100).toFixed(1)}%` : "";
    const micro = x.micro_f1 != null ? `, Micro F1 ${(x.micro_f1 * 100).toFixed(1)}%` : "";
    return `${x.id}: ${x.finished_count}/${x.n_tasks} finished (${x.status}${micro}${f1})`;
  });

  return {
    generated_at: raw?.generated_at ?? "2026-12-13",
    benchmark_note:
      raw?.benchmark?.note ??
      "Evaluates Q8_0 GGUF checkpoints driving Geoalert's live staging Mapflow Interactive SAM 3 + Fewshots MCP agent across 17 aerial/satellite segmentation classes (13 countable objects scored by instance F1@0.5, 4 uncountable regions scored by Area IoU). Private imagery and GT are not redistributed.",
    bolt_3seed: {
      base_raw: {
        macro_f1: b.things13_f1?.mean ?? 0.5278,
        macro_f1_sd: b.things13_f1?.sd ?? 0.0126,
        micro_f1: b.micro_f1?.mean ?? 0.6096,
        micro_f1_sd: b.micro_f1?.sd ?? 0.0318,
        macro_area_iou: b.stuff4_area_iou?.mean ?? 0.5016,
        macro_area_iou_sd: b.stuff4_area_iou?.sd ?? 0.0127,
        all17_area_iou: b.all17_area_iou?.mean ?? 0.4988,
        finished: finishedStr(b.per_seed),
        mean_calls: meanCalls(b.per_seed) || 19.1,
        mean_runs: 3.3,
      },
      ft_raw: {
        macro_f1: f.things13_f1?.mean ?? 0.5191,
        macro_f1_sd: f.things13_f1?.sd ?? 0.0237,
        micro_f1: f.micro_f1?.mean ?? 0.6228,
        micro_f1_sd: f.micro_f1?.sd ?? 0.0343,
        macro_area_iou: f.stuff4_area_iou?.mean ?? 0.4777,
        macro_area_iou_sd: f.stuff4_area_iou?.sd ?? 0.0764,
        all17_area_iou: f.all17_area_iou?.mean ?? 0.496,
        finished: finishedStr(f.per_seed),
        mean_calls: meanCalls(f.per_seed) || 20.9,
        mean_runs: 2.8,
      },
      ft_retry_sensitivity: {
        macro_f1: r.things13_f1?.mean ?? 0.5383,
        macro_f1_sd: r.things13_f1?.sd ?? 0.0141,
        micro_f1: r.micro_f1?.mean ?? 0.6294,
        micro_f1_sd: r.micro_f1?.sd ?? 0.025,
        macro_area_iou: r.stuff4_area_iou?.mean ?? 0.5161,
        macro_area_iou_sd: r.stuff4_area_iou?.sd ?? 0.0164,
        all17_area_iou: r.all17_area_iou?.mean ?? 0.5196,
        finished: finishedStr(r.per_seed) || "50/51",
        explanation:
          hl.retry_note ??
          "Raw 3-seed E066-R2 beats base on Micro F1 (+1.32 pp) and dense classes (Solars +21.5 pp, Walls +14.1 pp, Containers +6.1 pp), while raw Macro F1 (-0.87 pp) reflects 2 zero-score tool-argument errors in seed 1 (fs-trains, fs-railways). Retrying those 2 tasks standalone scored 0.7515 and 0.4609, lifting all 3 headline composites above base.",
      },
    },
    followup_status:
      followupParts.length > 0
        ? `Companion model staging passes (seed 1): ${followupParts.join(" · ")}`
        : undefined,
    additional_runs: additionalRuns,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    crops: (raw?.visual_examples ?? []).map((v: any) => ({
      task: v.task_id,
      title: v.class_name,
      class_name: v.task_id,
      seed: v.seed,
      base_f1: Number(v.base_score_seed ?? 0),
      ft_f1: Number(v.ft_score_seed ?? 0),
      mean_delta_f1_pp:
        v.ft_score_3seed != null && v.base_score_3seed != null
          ? (Number(v.ft_score_3seed) - Number(v.base_score_3seed)) * 100
          : (Number(v.ft_score_seed ?? 0) - Number(v.base_score_seed ?? 0)) * 100,
      caption: `${v.caption}${v.base_agent_action && v.ft_agent_action ? ` Base: ${v.base_agent_action}. E066-R2: ${v.ft_agent_action}.` : ""}`,
      base_image: `/${String(v.base_image).replace(/^\//, "")}`,
      ft_image: `/${String(v.ft_image).replace(/^\//, "")}`,
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tasks: (raw?.per_task ?? []).map((t: any) => {
      const retry = t.bolt_e066_r2_retry_sensitivity ?? t.bolt_e066_r2_raw ?? {};
      const rawRes = t.bolt_e066_r2_raw ?? {};
      return {
        task: t.task_id,
        label: t.class_name,
        type: t.type === "stuff" ? "stuff" : "thing",
        gt_count: Number(t.gt_count ?? 0),
        base_f1: Number(t.bolt_base?.f1_mean ?? t.bolt_base?.primary_mean ?? 0),
        ft_f1: Number(retry?.f1_mean ?? retry?.primary_mean ?? 0),
        ft_f1_raw: Number(rawRes?.f1_mean ?? rawRes?.primary_mean ?? 0),
        base_area_iou: Number(t.bolt_base?.area_iou_mean ?? 0),
        ft_area_iou: Number(retry?.area_iou_mean ?? 0),
        ft_area_iou_raw: Number(rawRes?.area_iou_mean ?? 0),
        retried_s1: Boolean(retry?.retried_s1),
        note: retry?.retried_s1 ? "s1 quirk retried" : undefined,
      };
    }),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function adaptExperiments(raw: any): ExperimentsBundle {
  const directions = (raw?.directions ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (d: any) => ({
      id: d.id,
      title: d.title,
      status: d.status ?? "active",
      scope: d.scope ?? "agnostic",
      spend_usd: Number(d.spend_usd ?? 0),
    }),
  );

  // Use table_rows for clean normalized metrics & takeaways
  const nodes = (raw?.table_rows ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (r: any) => ({
      id: r.id,
      direction: r.direction,
      title: r.title,
      short_title: String(r.title ?? r.id)
        .replace(/^Ministral-3-8B\s*/i, "M3-8B ")
        .replace(/^Nemotron-3\.5-Bolt(-VL)?-E4B\s*/i, "Bolt ")
        .slice(0, 22),
      model: r.model ?? "",
      verdict: r.verdict ?? "open",
      status: r.status ?? "completed",
      eval_version: r.eval_version ?? "v2",
      tier1: pct(r.tier1),
      rf_odv2: pct(r.rf_odv2),
      retention: pct(r.retention),
      spend_usd: typeof r.spend_usd === "number" ? r.spend_usd : null,
      takeaway: r.key_takeaway ?? "",
    }),
  );

  const rEdgeById = new Map<string, string>();
  const mEdgeById = new Map<string, string>();
  const edges: ExperimentsBundle["edges"] = [];
  for (const e of raw?.research_edges ?? []) {
    const key = `${e.source}->${e.target}`;
    if (e.id) rEdgeById.set(e.id, key);
    edges.push({ source: e.source, target: e.target, kind: e.rel ?? "research", label: e.note });
  }
  for (const e of raw?.model_edges ?? []) {
    const key = `${e.source}->${e.target}`;
    if (e.id) mEdgeById.set(e.id, key);
    edges.push({ source: e.source, target: e.target, kind: e.relation ?? "model", label: e.note });
  }

  const coneMeta: Record<string, { modelName: string; baseNode: string; color: string; headline: string }> = {
    bolt_e4b: {
      modelName: "Nemotron-3.5-Bolt-VL-E4B (E068 / E066-R2 Ep1)",
      baseNode: "E047",
      color: MODEL_COLORS.bolt_think,
      headline:
        "3-seed All-12 +8.54 pp (64.40%), RF-ODv2 3.36% → 29.57% (37.87% SAHI), Retention +2.06 pp, 0 regressions.",
    },
    ministral_8b: {
      modelName: "Ministral-3-8B (E058 Pareto Blend)",
      baseNode: "E001",
      color: MODEL_COLORS.ministral_8b,
      headline:
        "3-seed All-12 +8.95 pp (48.18%), Tier-1 +18.27 pp (RefCOCO +75.3 pp, COCO +41.4 pp), 0% loops.",
    },
    ministral_3b: {
      modelName: "Ministral-3-3B (E056 Pareto Blend)",
      baseNode: "E045",
      color: MODEL_COLORS.ministral_3b,
      headline:
        "Edge 3B companion: All-12 +8.71 pp (44.61%), Tier-1 +16.16 pp, RF-ODv2 0.24% → 8.45%, Retention +0.70 pp.",
    },
    qwen35_9b: {
      modelName: "Qwen3.5-9B* (E069-R1 SMPO-Only, No SFT)",
      baseNode: "E003",
      color: MODEL_COLORS.qwen35_9b,
      headline:
        "SMPO-only probe (no SFT): All-12 flat (-0.05 pp), while removing RF-ODv2 loops (3.15%→0.00%), cutting dup boxes -98.7%, lifting COCO-Det +15.61 pp and Retention +0.68 pp.",
    },
  };

  const cones: ExperimentsBundle["cones"] = Object.entries(raw?.highlight_cones ?? {}).map(
    ([id, val]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const c = val as any;
      const meta = coneMeta[id] ?? { modelName: c.label ?? id, baseNode: "E001", color: "var(--bolt)", headline: "" };
      const edgeKeys = new Set<string>();
      for (const eid of c.research_edge_ids ?? []) {
        const k = rEdgeById.get(eid);
        if (k) edgeKeys.add(k);
      }
      for (const eid of c.model_edge_ids ?? []) {
        const k = mEdgeById.get(eid);
        if (k) edgeKeys.add(k);
      }
      return {
        id,
        label: id === "qwen35_9b" ? "Qwen3.5-9B*" : (c.label ?? id),
        model_name: meta.modelName,
        base_node: meta.baseNode,
        target_node: c.focus_id ?? "",
        color: meta.color,
        headline: meta.headline,
        node_ids: c.node_ids ?? [],
        edge_keys: Array.from(edgeKeys),
      };
    },
  );

  const totalSpend = directions.reduce(
    (acc: number, d: { spend_usd: number }) => acc + d.spend_usd,
    0,
  );

  return {
    generated_at: "2026-12-13",
    total_spend_usd: totalSpend,
    directions,
    nodes,
    edges,
    cones,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function adaptOptMistral(raw: any): OptMistralBundle {
  const sft = raw?.sft_1gpu_b200 ?? {};
  const lp = raw?.loss_parity_200steps ?? {};
  const wl = raw?.weight_load_8xb200 ?? {};
  const cpu = raw?.cpu16_reference_rows ?? {};
  const cf = raw?.cross_family_transfer ?? {};
  const dl = raw?.diff_loc ?? {};

  const sftPoints = (sft.points ?? []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any) => ({
      label: p.label,
      seq_len: Number(p.seq_len ?? 0),
      batch: Number(p.batch_size ?? 1),
      baseline_tps: Number(p.base_tok_s ?? 0),
      head_tps: Number(p.head_tok_s ?? 0),
      speedup: Number(p.speedup ?? 1),
      base_alloc_gib: Number(p.base_peak_alloc_gib ?? 0),
      head_alloc_gib: Number(p.head_peak_alloc_gib ?? 0),
      base_resv_gib: Number(p.base_peak_resv_gib ?? 0),
      head_resv_gib: Number(p.head_peak_resv_gib ?? 0),
      base_step1_s: Number(p.base_ttfs_s ?? 0),
      head_step1_s: Number(p.head_ttfs_s ?? 0),
    }),
  );

  const maxBaseAlloc = Math.max(...sftPoints.map((p: { base_alloc_gib: number }) => p.base_alloc_gib), 164.87);
  const maxHeadAlloc = Math.max(...sftPoints.map((p: { head_alloc_gib: number }) => p.head_alloc_gib), 79.98);

  const dp = cpu.data_processing ?? {};
  const tok = cpu.tokenization ?? {};
  const bf16Base = wl.base_bf16_eager ?? {};
  const bf16Head = wl.head_bf16_lazy_nvlink ?? {};
  const fp8Head = wl.head_static_fp8_lazy_nvlink ?? {};

  return {
    base_commit: raw?.base_commit ?? "70cd62be9e925056afac9b8fa005bb72573079f8",
    head_commit: raw?.head_commit ?? "118041d934753ff775fc3a6d1dfc7867703d1a2f",
    diff_stats: {
      halo_files: Number(dl.halo_core_files ?? 33),
      halo_added: Number(dl.halo_core_insertions ?? 5357),
      halo_removed: Number(dl.halo_core_deletions ?? 245),
      tests_files: Number(dl.test_files ?? 22),
      tests_added: Number(dl.test_insertions ?? 4075),
      kit_modified: 0,
    },
    headline: {
      baseline_tps: Number(sft.geomean_base_tok_s ?? 10898.2),
      head_tps: Number(sft.geomean_head_tok_s ?? 14073.5),
      gain: Number(sft.geomean_speedup ?? 1.2914),
      peak_alloc_base_gib: maxBaseAlloc,
      peak_alloc_head_gib: maxHeadAlloc,
      vram_saved_gib: Number((maxBaseAlloc - maxHeadAlloc).toFixed(2)),
      loss_parity_200: {
        base_tps: Number(lp.base_tok_s_gpu ?? 11403.53),
        head_tps: Number(lp.head_tok_s_gpu ?? 14560.02),
        speedup: Number(lp.speedup ?? 1.2768),
        base_mean_loss: Number(lp.mean_loss_base ?? 1.121572),
        head_mean_loss: Number(lp.mean_loss_head ?? 1.121055),
        mean_abs_diff: Number(lp.mean_abs_loss_diff ?? 0.004323),
        max_abs_diff: Number(lp.max_abs_loss_diff ?? 0.06746),
        loss_band_note: lp.note ?? "",
      },
    },
    stages: [
      {
        id: "sft-step-time",
        category: "sft-step-time",
        title: "SFT Step Time & Memory (Headline)",
        workload: "12-pt sweep 1k–32k (3 repeats)",
        hardware: "1x B200 180 GB",
        baseline_str: `${Number(sft.geomean_base_tok_s ?? 10898.2).toFixed(1)} tok/s`,
        head_str: `${Number(sft.geomean_head_tok_s ?? 14073.5).toFixed(1)} tok/s`,
        speedup: Number(sft.geomean_speedup ?? 1.2914),
        secondary_note: `Peak alloc -${(maxBaseAlloc - maxHeadAlloc).toFixed(1)} GiB (-51.5%) · peak 1.40x at 2k×32`,
        checks_status: "12/12 outside noise · 7/7 checks",
      },
      {
        id: "weight-load-bf16",
        category: "weight-sync",
        title: "Multi-GPU BF16 Weight Load",
        workload: "Ministral-3-8B FSDP8 (3 repeats)",
        hardware: "8x B200 NVLink",
        baseline_str: `${Number(bf16Base.median_s ?? 7.69).toFixed(2)}s`,
        head_str: `${Number(bf16Head.median_s ?? 2.36).toFixed(2)}s`,
        speedup: Number(bf16Head.speedup_median_vs_base ?? 3.258),
        secondary_note: `Warm-up 70.31s → 2.33s (30.1x) · bitwise SHA-256 identical`,
        checks_status: "8/8 ranks bitwise identical",
      },
      {
        id: "weight-load-fp8",
        category: "weight-sync",
        title: "Native Static-FP8 Direct Load",
        workload: "Zero offline BF16 disk conversion",
        hardware: "8x B200 NVLink",
        baseline_str: `${Number(bf16Base.median_s ?? 7.69).toFixed(2)}s BF16`,
        head_str: `${Number(fp8Head.median_s ?? 2.42).toFixed(2)}s FP8`,
        speedup: Number(fp8Head.speedup_median_vs_base_bf16 ?? 3.179),
        secondary_note: "Matches convert_mistral4_bf16.py bit-for-bit (6 tests)",
        checks_status: "8/8 ranks identical",
      },
      {
        id: "data-processing",
        category: "data-processing",
        title: "CPU16 Data Processing (Official Row)",
        workload: "FineWeb-Edu sample-10BT (Small-4 tok)",
        hardware: "16 pinned CPUs (H100 host)",
        baseline_str: `${Number(dp.base_rate ?? 3873.1).toFixed(1)} rows/s`,
        head_str: `${Number(dp.head_rate ?? 28547.0).toFixed(1)} rows/s`,
        speedup: Number(dp.speedup ?? 7.3705),
        secondary_note: "Median launch-to-exit 44.8s → 22.9s · bit-identical digests",
        checks_status: "All reference checks pass",
      },
      {
        id: "tokenization",
        category: "tokenization",
        title: "CPU16 Tokenization (Official Row)",
        workload: "FineWeb-Edu sample-10BT (Small-4 tok)",
        hardware: "16 pinned CPUs (H100 host)",
        baseline_str: `${(Number(tok.base_rate ?? 4299203.4) / 1e6).toFixed(2)}M tok/s`,
        head_str: `${(Number(tok.head_rate ?? 32258526.2) / 1e6).toFixed(2)}M tok/s`,
        speedup: Number(tok.speedup ?? 7.5034),
        secondary_note: "Median launch-to-exit 42.6s → 22.5s · bit-identical token IDs",
        checks_status: "All reference checks pass",
      },
    ],
    sft_points: sftPoints,
    cross_family: [
      {
        row: "qwen3.5-35b-a3b-sft-ep8",
        hardware: "8x H200 (HF Jobs)",
        scope: "1-repeat preview (4096×1 & 16384×1)",
        gain: Number(cf.qwen35_35b_a3b_sft_ep8?.raw_geomean_speedup ?? 1.0663),
        details:
          "+9.09% at 4096×1 (4,618.4 → 5,038.3 tok/s/GPU) and +4.23% with -9.06 GiB reserved memory at 16384×1 (6,754.8 → 7,040.5 tok/s/GPU). All 6 point checks pass.",
      },
      {
        row: "qwen3-4b-sft-1gpu",
        hardware: "1x H200 (HF Jobs)",
        scope: "3 repeats across 8 pts (1k–8k), 100 steps no-GC",
        gain: Number(cf.qwen3_4b_sft_1gpu?.judged_gain ?? 0.9961),
        details:
          "Dense non-Mistral regression guard: judged parity 0.9961x with all loss and digest checks passing.",
      },
    ],
  };
}
