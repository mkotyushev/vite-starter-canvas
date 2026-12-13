**TL;DR**: Two-stage SFT + RL open-data post-training recipe in Halo improves Nemotron-Bolt's spatial grounding while preserving general text and multimodal performance, with notable gains on fresh spatial benchmarks. The recipe is model-agnostic and can be applied to other multimodal architectures and helps models with bad spatial grounding.

In this write-up you will find metrics, evals browser for closer inspection, detailed recipe methodology and the full experiments table and graph.

# Overview

Although released as a text-focused model, `nvidia/NVIDIA-Nemotron-3.5-Bolt-E4B-BF16` retains its complete `Gemma4ForConditionalGeneration` multimodal weights. All 1,411 vision and audio tensors remain intact, yet default visual inputs are clamped to 280 soft tokens and dense object localization starts low at `3.36%` mAP@50 on fresh 94-class RF-ODv2 and `15.78%` on BEHAVIOR-Ground.

## The recipe

We developed a two-stage open-data post-training recipe in Halo. It improves high-resolution `Think` and fast `NoThink` spatial grounding while preserving (or even improving) general text and multimodal scores.

- **Halo framework unlocks for Nemotron-Bolt:** Discrete pretrained soft-token buckets `{280, 560, 1120}` with per-batch vision padding and up to 25% multi-scale training augmentations in `halo/data/vlm_render.py`, paired with bit-exact fused VLM linear cross-entropy and length-grouped batching in `halo/model_loading/vlm_memory.py`.
- **Stage 1 LM-only LoRA on open data:** `r=64` language-model LoRA over frozen vision and audio towers trained on 106,672 leak-audited open-data visual grounding samples plus 2,500 unpaired self-thought anchors. Those anchors keep Bolt's `<|think|>` gate active during zero-trace localization SFT.
- **Stage 2 two-round verifiable spatial VLM-SMPO:** On-policy preference optimization (`scripts/before_training/build_vlm_rlvr_pairs.py`) scored by deterministic IoU, ZLIB/duplicate-box loop penalties, and recall-deficit weights. Two rounds remove 100% of dense JSON repetition loops.

## Evals Results

On 3-seed Eval v3 at unclamped discrete `[280, 1120]` resolution in `Think=medium` mode, **Nemotron-3.5-Bolt-E4B** (`E066-R2 Ep1`) improves on 11 of 12 benchmarks with 1 tie and zero regressions. All-12 macro average rises `+8.54 pp` from `55.86%` to `64.40%`. Tier-2 Fresh Spatial jumps `+16.66 pp` from `20.75%` to `37.41%`, with RF-ODv2 rising from `3.36%` to `29.57%` single-pass and reaching `37.87%` Think or `38.45%` NoThink under `3x3@560` SAHI tiling. General Retention improves `+2.06 pp` across all four general tasks, taking IFEval from `91.33%` to `92.83%`.

## Further Work

Applying the same two-stage SFT plus SMPO recipe to **Ministral-3-8B** and **Ministral-3-3B** lifts All-12 macro average by `+8.95 pp` and `+8.71 pp` on Pixtral ViT. As a boundary test on hybrid-attention **Qwen3.5-9B\*** (already `69.53%` base), we ran Stage-2 Round-1 VLM-SMPO alone without Stage-1 SFT. That RL-only pass left aggregate All-12 flat (`-0.05 pp`), showing that preference optimization alone does not automatically lift a strong model's composite score, yet it delivered strong second-order calibration gains: `0.00%` RF-ODv2 loop collapse (from `3.15%`), `-98.7%` duplicate boxes, COCO absent-class false positives down from `92.0%` to `4.0%` (`+15.61 pp` COCO-Det F1@50), and `+0.68 pp` General Retention.

The next experiments will focus on fixing the remaining gaps for Mistral, running full recipe for the Qwen and adding the evals and training data for tool-calling capabilities.
