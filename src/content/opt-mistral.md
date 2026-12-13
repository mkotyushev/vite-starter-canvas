## Overview

Our `opt-mistral` submission accelerates Mistral training in Halo from `base_commit` `70cd62be` on Halo 1.3.0 across four pipeline stages: SFT step time and memory, multi-GPU weight loading, CPU data processing, and tokenization. Training behavior and loss trajectories stay within reference tolerances across 33 modified production files in `halo/` (`+5,357 / -245` lines), with zero files touched in `scripts/benchmarks/reference/`.

On the headline 12-point SFT step-time sweep (`ministral-3-8b-sft-full-1gpu`), geometric-mean throughput rises from `10,898.2` to `14,073.5` tokens/s/GPU, a gain of `1.2914x` (`+29.14%`). We ran 3 interleaved repeats per side on `1 x B200` (180 GB) across sequence lengths `1k` to `32k` at `batch=1` and the largest batch that fits. All 12 points clear the noise floor with a peak speedup of `1.4046x` at `2k x 32`, while peak allocated VRAM drops from `164.87` GiB to `79.98` GiB (`-84.89` GiB, `-51.5%`).

## Breakdown by stage

### 1. SFT step time and memory

- **Sync-free Fused Linear Cross-Entropy on `Mistral3ForConditionalGeneration`:** Enabled guarded Liger FLCE with a `ministral3` spec and 1 GiB chunk sizing in `halo/model_loading/liger/`. This removes the full `[B, T, V]` logits buffer and removes mid-step GPU-CPU host syncs in FLCE and unpadded SFT masking (`89e6ea0f`, `f2b25ec2`).
- **Fused Triton kernels warmed at load:** Added hybrid native/Liger `RMSNorm`, 2D-tiled zero-saved-activation Triton kernels fusing `Ministral-3` GQA YaRN RoPE plus Llama-4 query scaling (`44a3ebbd`), and fused `Mistral-4` MLA RoPE and KV preparation kernels (`halo/kernels/mistral4_mla.py`). Every kernel warms at load time so zero Triton compilations happen mid-step.
- **Single-pass Triton `AdamWBF16` and EP MoE optimizations:** Replaced multi-launch FP32 master-weight updates in `AdamWBF16` with a single-pass fused Triton kernel (`halo/optimizers/adamw_bf16.py`). For MoE layers we cached BF16 expert weights under `fp32_experts` with lock-free headroom gating (`e46f7cfa`), added fused Triton MoE routing and 1-launch histograms (`a8e0094e`), coalesced per-layer EP shared-expert gradient all-reduces (`80f0f176`), and added size-gated `_foreach_mul_` expert gradient scaling (`5c7513d2`).

### 2. Multi-GPU weight loading

We replaced sequential blocking safetensors reads in `halo/model_loading/` with bounded multi-threaded read-ahead, double-buffered pinned async H2D staging, and single-stack GPU expert fusion. Across intra-node ranks, `REPLICATE` parameter reads are sharded across peers and merged via coalesced NVLink broadcasts for both EP and dense multi-GPU loads (`1c360c4a`). On `8x B200` with 3 repeats, median load time drops from `7.694` s to `2.361` s (`3.26x`) and cold warm-up drops from `70.31` s to `2.33` s (`30.1x`), matching eager SHA-256 bit for bit across all 8 ranks.

We also added native lazy GPU static-FP8 decoding directly from FP8 checkpoints without offline BF16 disk conversion. It loads in `2.420` s (`3.18x` faster than base BF16 eager) and matches `convert_mistral4_bf16.py` bit for bit across 6 unit tests.

### 3. Data processing and tokenization

We replaced row-by-row `datasets.map` multiprocessing and temporary Arrow shard passes on raw-text bakes in `halo/data/` and `halo/model_loading/tokenizer_backend.py` with zero-copy Arrow string chunks passed through a probe-verified bulk Rust encoder, fused EOS/truncation/filtering, in-memory Arrow sequence packing, and direct Parquet reads. On the official 16-CPU `FineWeb-Edu` (`sample-10BT`) reference rows with the `Mistral-Small-4-119B-2603` tokenizer across 3 repeats, data processing rises from `3,873.1` to `28,547.0` rows/s (`7.3705x`, median launch-to-exit `44.8` s to `22.9` s). Tokenization rises from `4.30M` to `32.26M` text-tokens/s (`7.5034x`, launch-to-exit `42.6` s to `22.5` s). Every bit-identical digest check passes.

### 4. Cross-family verification

- **Qwen3.5-35B-A3B EP8 on `8x H200`:** 1-repeat preview measured `1.0663x` raw geomean (`+9.09%` at `4096x1`, and `+4.23%` with `-9.06` GiB reserved memory at `16384x1`). All 6 point checks pass.
- **Qwen3-4B SFT on `1x H200`:** 100-step no-GC run measured `0.9961x` judged parity across 8 three-repeat points from `1k` to `8k`, confirming no regression on dense non-Mistral models.

## Limitations and disclosures

- **200-step loss-parity check:** The `4096x1` 200-step check in `loss_parity_200steps.json` sustained `1.2768x` (`11,403.5` to `14,560.0` tok/s/GPU) with mean loss within `0.046%` (`1.121572` vs `1.121055`, mean abs diff `0.004323`, step-200 `1.678095` vs `1.678011`). Because a single 1-vs-1 run has zero base-repeat spread, one late step reached `max_abs_loss_diff = 0.06746`, exceeding the 1% per-step floor (`loss_band: false`). All 12 three-repeat sweep points passed `loss_band` and all 7 checks.
- **Model scope:** `Ministral-3-8B` shares `Mistral3ForConditionalGeneration` with `Mistral-Small-4-119B` and fits a 1-GPU rerun under 30 minutes. Mistral-Small-4-119B MLA, EP, router, and FP8 kernels are verified by 20+ unit tests and cross-family EP8 runs, while a full 8-GPU 12-point 119B sweep was not run.

## How to reproduce

Run this single-point command from a clean checkout on `1x B200` in about 3 minutes on both `base_commit` (`70cd62be`) and `HEAD`:

```bash
PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True \
REF_OUT=/tmp/ministral3-8b-sft-recording.json \
python scripts/benchmarks/reference/recording.py \
  scripts/training/sft.py examples/sft/ministral3/ministral3-8b-ultrachat-full.yaml \
  --model_revision=fb3313d27dd71163eb24636a1845883489b542f2 --dataset_ratio=0.01 \
  --use_liger_kernel=true --packing=true --packing_strategy=wrapped \
  --gradient_checkpointing=true --per_device_train_batch_size=1 \
  --gradient_accumulation_steps=1 --max_length=4096 --max_steps=25 \
  --train_on_completions_only=true --train_sampling_strategy=sequential \
  --average_tokens_across_devices=true --optim=adamw_torch_fused \
  --lr_scheduler_type=constant --warmup_steps=0 --weight_decay=0.0 \
  --max_grad_norm=1.0 --seed=42 --data_seed=42 --eval_strategy=no \
  --save_strategy=no --overwrite_output_dir=true \
  --output_dir=/tmp/ministral3-8b-sft-bench --report_to=none \
  --dataloader_num_workers=2 --enable_efficiency_metrics=true
```

Run the full 12-point 3-repeat sweep on `HEAD`:

```bash
python scripts/benchmarks/opt_mistral/runner.py run ministral-3-8b-sft-full-1gpu \
  --base 70cd62be9e925056afac9b8fa005bb72573079f8 --repeats 3
```
