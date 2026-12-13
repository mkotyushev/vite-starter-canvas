## Open training dataset construction

Every training example in `mkotyushev/halo-bolt-grounding-100k-v2-dual` comes from public open-license Hugging Face datasets with zero proprietary teacher distillation. The base `grounding_100k_v2` corpus (`scripts/before_training/build_grounding_100k.py`) holds 108,850 rows across 78,195 unique images, split into 106,672 train rows and 2,178 image-grouped held-out validation rows. Building the full dataset takes 53 minutes on CPU.

| Source corpus | Rows | Role in mixture |
|---|---:|---|
| COCO train2017 + RefCOCO/+/g train | 43,350 | Referring grounding, multi-class and single-class detection, dense crops, 2x2 collages, abstention, boxed and bare counting |
| OpenImages-v6 (600-class train) | 33,000 | Open-vocabulary multi-class detection, rotated scenes (`±15-35°`, `90°`, `270°`), dense 40-140 box collages, negative abstention |
| HuggingFaceM4/FineVision | 15,500 | GUI grounding (`GroundUI`), TallyQA counting, SpatialSense yes/no, ScienceQA and A-OKVQA MCQ, CoSyn tables/diagrams/charts, olmOCR |
| DocLayNet-v1.2 train | 12,000 | Document layout localization (multi-class, single-class, negative abstention) |
| UltraChat-200k `train_sft` | 5,000 | Open text instruction retention (zero images) |
| Bolt-E4B self-thought anchor (Bolt dual split) | 2,500 | 800 VQA and 1,700 UltraChat text traces generated locally by base Bolt-E4B to keep `<\|think\|>` active during zero-trace spatial SFT |

### Zero-leak audit

Before splitting, the builder indexes every evaluation image across all 12 benchmarks, including our curated `rf-odv2-local` test and rotated splits. It checks both exact SHA-256 and 64-bit dHash/pHash at distance 6, and explicitly blocklists all 6,549 `RefCOCO/+/g` val and test image IDs. Post-build checks confirm `0` collisions in `build_audit.json`.

### Mixture refinements from v1 to v2

Moving from v1 to v2 added 4,000 dense 40-140 box 2x2 collages and crops to target crowded-scene recall. It also added uncapped 0-25 counting with 4,012 boxed counting rows, plus 2,744 strict single-letter MCQ and balanced yes/no items so short-answer VQA formatting stays intact under structured JSON training.

## Training recipe and Halo extensions

### Frozen vision tower with LM-only LoRA

Controlled 5k ablations in `E042` showed that unfreezing the vision encoder or using all-linear LoRA degraded spatial representations and `IFEval`. Switching to `r=64` LM-only LoRA over the frozen vision encoder beat both all-linear LoRA and 20k full fine-tuning with auxiliary spatial distillation heads while cutting step time by 23%.

### Native discrete resolution buckets for Nemotron-Bolt

Base Bolt-E4B defaults to 280 visual soft tokens. In `halo/data/vlm_render.py`, we unlocked Gemma-4's pretrained discrete soft-token buckets `{280, 560, 1120}` with tight per-batch vision padding and 25% training scale jitter (`E064`, `E065`). Snapping strictly to pretrained discrete buckets avoided a 20+ point out-of-distribution grid distortion observed with continuous intermediate numbers of tokens.

### Memory-exact single-GPU training

In `halo/model_loading/vlm_memory.py`, we added bit-exact chunked fused VLM linear cross-entropy, frozen auxiliary tower CPU offload, and VLM `group_by_length` batching. Together they fit the 109.2k multimodal run onto one 96 GB GPU.

### Two-round verifiable spatial VLM-SMPO

Stage-1 SFT raises recall sharply yet introduces dense JSON repetition loops: `7.1%` loops and `38.3%` duplicate boxes on RF-ODv2 for Bolt SFT, and `7.9%` loops on Ministral-3B. In Stage 2 (`scripts/before_training/build_vlm_rlvr_pairs.py`), we mine on-policy rollouts on stratified training scenes and score each rollout with a deterministic geometric verifier. The reward combines Hungarian IoU@50/75, presence precision, recall-deficit weighting, and ZLIB plus duplicate-box loop penalties. Two rounds of stock Halo VLM-SMPO (`r=32`, composed analytically into an `r=128` adapter) drive repetition loops and duplicate boxes to `0.00%` on RF-ODv2 across Bolt-E4B, Ministral-3-8B, and Ministral-3-3B while improving mAP@50 and General Retention.

## Evaluation suite

We evaluate every checkpoint across 12 core tasks, totaling `2,747` items per seed, grouped into three tiers:

| Tier | Tasks | Primary metrics |
|---|---|---|
| Tier-1 Perception (5) | `RefCOCO-m`, `CountBench`, `COCO-Det`, `OCRBench`, `CV-Bench` | `acc@50`, exact match, `F1@50` (absent FP folded in), accuracy |
| Tier-2 Fresh Spatial (3) | `BEHAVIOR-Ground`, `BEHAVIOR-VQA`, `rf-odv2-local` | `acc@50`, accuracy, `mAP@50` (127 fresh 2026 images, 8,508 boxes, 94 classes, 8 domains) |
| General Retention (4) | `MMMU`, `RealWorldQA`, `MMLU-Pro`, `IFEval` | Accuracy and prompt-strict instruction following |

### Why three versions exist

The harness evolved across three versions to fix measurement blind spots discovered during iteration.

- **Eval v1:** 11 tasks on seed 42 with a 1024px image clamp. It scored absent-class false positives outside COCO-Det F1 and lacked a fresh out-of-distribution dense detection set.
- **Eval v2:** Folded `absent_fp_boxes` into `COCO-Det` F1/AP, added IoU@75 and convention-swap diagnostics (`E008`), and introduced our curated `rf-odv2-local` benchmark plus a 35-degree rotated control split (`E011`).
- **Eval v3:** Removed the 1024px and 1540px downscaling clamps so each VLM uses native preprocessing, added 3-seed stratified evaluation across seeds `42, 43, 44`, and added equalized `3x3@560` SAHI tiling (`rf_odv2_local_sahi`, `coco_det_sahi`) as secondary dense tasks.

### Visual encoding pipelines and cross-family comparability

The three evaluated VLM families convert raw images into visual tokens through distinct vision encoders, patch strides, and spatial layout schemes:

| Model family | Vision tower | Patch × merge (stride) | Native resolution & token budget in Eval v3 | Spatial layout to LM |
|---|---|---|---|---|
| **Nemotron-3.5-Bolt-E4B** | `gemma4_vision` (16L, d=768) | `16×16` + `3×3` pool (`48 px/tok`) | Discrete aspect-preserving soft-token buckets `{280, 560, 1120}` (`280` stock; `[280, 1120]` unlocked) | Flat 1D `<\|image\|>` stream without row breaks |
| **Ministral-3-8B / 3B** | `pixtral` (24L, d=1024) | `14×14` + `2×2` merge (`28 px/tok`) | Aspect-preserving resize capped at `1,540 px` longest edge (up to `3,025` tokens square) | 2D patch grid with `[IMG_BREAK]` row tokens and 2D RoPE |
| **Qwen3.5-9B** | `qwen3_5` ViT (27L, d=1152) | `16×16` + `2×2` merge (`32 px/tok`) | Dynamic native resolution capped at `2.56M px²` (`~2,500` tokens) for single-GPU VRAM safety | 2D patch grid addressed via `image_grid_thw` M-RoPE |

Despite these encoder differences, Eval v3 keeps cross-family comparisons direct. The harness turns off external downscaling (`max_image_side=0`) and feeds identical raw RGB images, stratified item splits, system prompts, and normalized `[0, 1000]` `[x1, y1, x2, y2]` box targets to every model. Normalized coordinates decouple localization accuracy from each encoder's internal patch stride and resized pixel dimensions.

Letting every model run inside its native preprocessor also avoids breaking pretrained positional calibration, such as clamping Pixtral below `1540 px` or pushing Gemma-4 off its discrete buckets. Every headline number is a paired `Base → Recipe` delta measured under the same processor geometry on both sides, so encoder capacity cancels out when judging recipe transfer. On the secondary `RF-ODv2 SAHI**` diagnostic, `scripts/eval/sahi_tiling.py` equalizes all three families to `~560` visual tokens per overlapping crop (`560` soft tokens for Bolt, `560 × 28²` pixels for Pixtral, `560 × 32²` pixels for Qwen) for a token-matched dense detection view.

## What static benchmarks still miss

Single-turn static benchmarks measure whether a model emits calibrated boxes in one pass. Real visual agents work in multi-turn loops: inspecting tiled previews, calling external segmentation tools, auditing false positives, and deciding when to stop. Static runs also evaluate BF16 single-pass decoding instead of quantized `Q8_0` GGUF serving over 30k-60k token multi-turn tool histories.

To test downstream agentic transfer, we evaluate our quantized checkpoints inside Mapflow Interactive, a live geospatial segmentation agent controlling SAM 3 and pixel-level few-shot classifiers over high-resolution aerial imagery across 17 classes and 5,716 polygons. Those results appear alongside the open benchmarks in the Evals tab.
