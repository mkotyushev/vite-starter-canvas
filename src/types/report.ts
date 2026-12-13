export type ModelKey = "bolt_think" | "bolt_nothink" | "ministral_8b" | "ministral_3b" | "qwen35_9b";

export interface TierSummary {
  tier1_perception: number | null;
  tier2_fresh_spatial: number | null;
  general_retention: number | null;
  all12_avg: number | null;
  tier1_std?: number | null;
  tier2_std?: number | null;
  retention_std?: number | null;
  all12_std?: number | null;
}

export interface TaskScorePair {
  task_id: string;
  label: string;
  tier: "tier1" | "tier2" | "retention" | "secondary";
  metric: string;
  base: number | null;
  best: number | null;
  base_std?: number | null;
  best_std?: number | null;
  base_loop?: number | null;
  best_loop?: number | null;
  base_dup?: number | null;
  best_dup?: number | null;
}

export interface ModelOverviewEntry {
  key: ModelKey;
  name: string;
  shortName: string;
  architecture: string;
  role: "flagship" | "companion";
  trackLabel: string;
  checkpointId: string;
  hfRepo: string;
  color: string;
  seeds: number;
  evalVersion: string;
  modeLabel: string;
  base: TierSummary;
  best: TierSummary;
  tasks: TaskScorePair[];
  sahi?: {
    rf_odv2_base: number | null;
    rf_odv2_best: number | null;
    coco_base: number | null;
    coco_best: number | null;
  };
  note?: string;
}

export interface OverviewBundle {
  generated_at: string;
  media_base_url: string;
  models: ModelOverviewEntry[];
}

export interface DeepDiveBox {
  bbox: [number, number, number, number]; // [y1, x1, y2, x2] or [x1, y1, x2, y2] normalized 0-1000; coord_order specifies
  label?: string;
}

export interface DeepDiveRunResult {
  score: number | null;
  passed: boolean | null;
  failure_mode?: string | null;
  pred_boxes?: DeepDiveBox[];
  pred_text?: string;
  reasoning?: string;
  num_pred?: number;
  dup_rate?: number | null;
  loop_detected?: boolean;
}

export interface DeepDiveItem {
  item_id: string;
  index: number;
  image_rel_path?: string | null;
  width?: number | null;
  height?: number | null;
  stratum?: string | null;
  prompt?: string;
  gt_summary?: string;
  gt_boxes?: DeepDiveBox[];
  runs: Record<string, DeepDiveRunResult>;
}

export interface TaskDeepDiveBundle {
  task_id: string;
  label: string;
  metric: string;
  tier: string;
  coord_order: "yxyx" | "xyxy";
  has_boxes: boolean;
  has_images: boolean;
  run_catalog: Array<{
    run_key: string;
    model_key: string;
    variant: "base" | "best";
    label: string;
    color: string;
    mean_score: number | null;
    n_items: number;
  }>;
  quadrants?: Record<
    string,
    {
      both_pass: number;
      challenger_only: number;
      baseline_only: number;
      both_fail: number;
    }
  >;
  strata_list: string[];
  items: DeepDiveItem[];
}

export interface MapflowTaskRow {
  task: string;
  label: string;
  type: "thing" | "stuff";
  gt_count: number;
  base_f1: number;
  ft_f1: number;
  ft_f1_raw: number;
  base_area_iou: number;
  ft_area_iou: number;
  ft_area_iou_raw: number;
  retried_s1?: boolean;
  base_f1_seeds?: number[];
  ft_f1_seeds?: number[];
  note?: string;
}

export interface MapflowAdditionalRun {
  id: string;
  run_label: string;
  status: string;
  note?: string;
  n_tasks: number;
  finished_count: number;
  micro_f1: number | null;
  macro_f1: number | null;
  macro_area_iou: number | null;
  all17_primary: number | null;
  total_minutes: number | null;
}

export interface MapflowCropExample {
  task: string;
  title: string;
  class_name: string;
  seed: string;
  base_f1: number;
  ft_f1: number;
  mean_delta_f1_pp: number;
  caption: string;
  base_image: string;
  ft_image: string;
}

export interface MapflowBundle {
  generated_at: string;
  benchmark_note: string;
  bolt_3seed: {
    base_raw: {
      macro_f1: number;
      macro_f1_sd: number;
      micro_f1: number;
      micro_f1_sd: number;
      macro_area_iou: number;
      macro_area_iou_sd: number;
      all17_area_iou: number;
      finished: string;
      mean_calls: number;
      mean_runs: number;
    };
    ft_raw: {
      macro_f1: number;
      macro_f1_sd: number;
      micro_f1: number;
      micro_f1_sd: number;
      macro_area_iou: number;
      macro_area_iou_sd: number;
      all17_area_iou: number;
      finished: string;
      mean_calls: number;
      mean_runs: number;
    };
    ft_retry_sensitivity: {
      macro_f1: number;
      macro_f1_sd: number;
      micro_f1: number;
      micro_f1_sd: number;
      macro_area_iou: number;
      macro_area_iou_sd: number;
      all17_area_iou: number;
      finished: string;
      explanation: string;
    };
  };
  followup_status?: string;
  additional_runs: MapflowAdditionalRun[];
  crops: MapflowCropExample[];
  tasks: MapflowTaskRow[];
}

export interface ExperimentDirection {
  id: string;
  title: string;
  status: string;
  scope: string;
  spend_usd: number;
  summary?: string;
}

export interface ExperimentNode {
  id: string;
  direction: string;
  title: string;
  short_title?: string;
  model?: string;
  verdict: string;
  status?: string;
  eval_version?: string;
  tier1?: number | null;
  tier2?: number | null;
  rf_odv2?: number | null;
  retention?: number | null;
  all12?: number | null;
  spend_usd?: number | null;
  takeaway?: string;
  is_champion?: boolean;
}

export interface ExperimentEdge {
  source: string;
  target: string;
  kind: string;
  label?: string;
}

export interface CausalConePreset {
  id: string;
  label: string;
  model_name: string;
  base_node: string;
  target_node: string;
  color: string;
  headline: string;
  node_ids: string[];
  edge_keys: string[];
}

export interface ExperimentsBundle {
  generated_at: string;
  total_spend_usd: number;
  directions: ExperimentDirection[];
  nodes: ExperimentNode[];
  edges: ExperimentEdge[];
  cones: CausalConePreset[];
}

export interface OptMistralPoint {
  label: string;
  seq_len: number;
  batch: number;
  baseline_tps: number;
  head_tps: number;
  speedup: number;
  base_alloc_gib: number;
  head_alloc_gib: number;
  base_resv_gib: number;
  head_resv_gib: number;
  base_step1_s: number;
  head_step1_s: number;
}

export interface OptMistralStage {
  id: string;
  category: string;
  title: string;
  workload: string;
  hardware: string;
  baseline_str: string;
  head_str: string;
  speedup: number;
  secondary_note: string;
  checks_status: string;
}

export interface OptMistralBundle {
  base_commit: string;
  head_commit: string;
  diff_stats: {
    halo_files: number;
    halo_added: number;
    halo_removed: number;
    tests_files: number;
    tests_added: number;
    kit_modified: number;
  };
  headline: {
    baseline_tps: number;
    head_tps: number;
    gain: number;
    peak_alloc_base_gib: number;
    peak_alloc_head_gib: number;
    vram_saved_gib: number;
    loss_parity_200: {
      base_tps: number;
      head_tps: number;
      speedup: number;
      base_mean_loss: number;
      head_mean_loss: number;
      mean_abs_diff: number;
      max_abs_diff: number;
      loss_band_note: string;
    };
  };
  stages: OptMistralStage[];
  sft_points: OptMistralPoint[];
  cross_family: Array<{
    row: string;
    hardware: string;
    scope: string;
    gain: number;
    details: string;
  }>;
}
