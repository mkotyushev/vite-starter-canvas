Team lead: @mkotyushev ([X](https://x.com/mkotyushev) · [LinkedIn](https://www.linkedin.com/in/mkotyushev))

Entered `partner_tracks`: `ft-nemotron` enters `modal`, `nebius`, and `lovable`; `opt-mistral` enters `modal` and `lovable`. `openrouter` and `firecrawl` are disclosed below; Hugging Face and NVIDIA Brev sponsor the `hf` and `nemotron` model tracks rather than Best-use partner IDs. Total cloud compute across both tracks: Modal (`$232.29`), HF Jobs & Hub (`$152.03`), NVIDIA Brev (`$102.05`), Nebius AI Cloud (`$25.60` external Developer Program grant) & Token Factory (`$1.32`), OpenRouter (`$4.08`), Firecrawl/Tavily, Lovable, plus `100+` local RTX 3090 hours (`$0`).

<!-- details -->

## Platforms used

| Platform | Partner ID (`submission.yaml`) | What we used it for | Usage / Spend |
|---|---|---|---|
| Modal | `modal` | `opt-mistral`: 1x B200 12-point 3-repeat SFT sweep + 200-step loss parity, 8x B200 BF16/FP8 weight-loading benchmark, 1x H100 CPU16 data-processing and tokenization reference runs, 4x H200 parity bursts. `ft-nemotron`: Phase 2-6 ablations (`E021-E052`), Stage-1 100k LoRA runs on Ministral-3-8B and Ministral-3-3B, and Bolt 5k self-thought canary | `$232.29` total (`~$143` `opt-mistral`, `~$89` `ft-nemotron`) |
| Nebius AI Cloud | `nebius` | 1x RTX PRO 6000 Blackwell 96 GB (`uk-south2`) for `E065` Bolt 109.2k discrete `{280,560,1120}` Stage-1 SFT (`$8.75`) and `E066` Stage-2 R1 mining and VLM-SMPO (`$16.25`) | `$25.60` (`$25.00` external Developer Program grant, not competition credits; final balance `-$0.60`) |
| Nebius Token Factory | `nebius` | `Qwen/Qwen3.8-27B` teacher calibration on `rf-odv2-local` and `E028` SAM 3 trace verbalization smoke verification | `$1.32` API spend (competition promo) |
| Lovable | `lovable` | Built and published this interactive competition write-up, benchmark deep-dive browser, and causal experiments graph | Lovable GitHub two-way sync |
| OpenRouter | `openrouter` | External reference baselines (`Inkling-2-Mini`, `Qwen3.8-27B` DeepInfra vs Cerebras preprocessing check `E009`) | `$4.08` API spend |
| Firecrawl & Tavily | `firecrawl` | Early open dataset discovery and literature checks | `154` Firecrawl credits · `33` Tavily credits |
| Hugging Face Jobs & Hub | `—` | 15 Jobs on H200/Blackwell (`34.2` GPU-hours: `E049`/`E051`/`E053`/`E054` 100k SFT and 2-round SMPO, Phase 2 arms, `opt-mistral` cross-family `qwen3-4b` and `qwen3.5-35b-a3b` EP8 checks, `E069-R1` Qwen3.5-9B Eval v3), plus model, dataset, eval-media, and trajectory hosting | `$152.03` billed (`$146.12` metered Jobs: `$126.65` `ft-nemotron`, `$19.47` `opt-mistral`, plus storage/overhead) · `49.8 GB` artifact buckets |
| NVIDIA Brev | `—` | 2x H100 NVL 96 GB for `E068` Bolt Round-2 on-policy VLM-SMPO (`59 min`), all 16 native-resolution Eval v3 / 3-seed / SAHI runs across Bolt, Ministral-8B/3B, and Qwen3.5-9B, plus `E069` Qwen3.5-9B direct SMPO | `$102.05` (`$100.00` competition grant; final balance `-$2.05` · `~15.5` node-hours on `2x H100 NVL`) |
| Local RTX 3090 (24 GB) | `—` | Pure-CPU `grounding_100k_v2` dataset build and leak audit, Eval v2 diagnostics, `E064` discrete-bucket root-cause SFT, LoRA composition, GGUF exports, and Mapflow Interactive staging evaluations | `100+` local GPU-hours (`$0`) |

## Third-party models, datasets, and code

| Category | Materials & versions | License |
|---|---|---|
| Framework | [White Circle Halo 1.3.0](https://github.com/whitecircle/halo) (`4a6c0a60` for `ft-nemotron`, `70cd62be` for `opt-mistral`), PyTorch 2.11, Transformers 5.24, TRL 1.14, PEFT 0.22, Liger Kernel 0.8, Triton, PyArrow, gigatoken | Halo License / upstream open licenses |
| Base models | `nvidia/NVIDIA-Nemotron-3.5-Bolt-E4B-BF16`, `mistralai/Ministral-3-8B-Instruct-2512-BF16`, `mistralai/Ministral-3-3B-Instruct-2512-BF16`, `mistralai/Mistral-Small-4-119B-2603`, `Qwen/Qwen3.5-9B` | NVIDIA Nemotron Open Model License / Apache-2.0 / Mistral Research |
| Training datasets | `COCO-train2017`, `RefCOCO/+/g`, `OpenImages-v6`, `DocLayNet-v1.2`, `HuggingFaceM4/FineVision`, `HuggingFaceH4/ultrachat_200k`, `HuggingFaceFW/fineweb-edu` (`sample-10BT`) | CC-BY-4.0 / Apache-2.0 / CDLA-Permissive-1.0 / MIT / ODC-By-1.0 |
| Evaluation sets | `mkotyushev/rf-odv2-local`, `moondream/refcoco-m`, `vikhyatk/CountBenchQA`, `detection-datasets/coco`, `echo840/OCRBench`, `nyu-visionx/CV-Bench`, `behavior-spatial-benchmark/BEHAVIOR-Spatial`, `MMMU/MMMU`, `xai-org/RealworldQA`, `TIGER-Lab/MMLU-Pro`, `google/IFEval`, plus supplementary downstream runs on Geoalert Mapflow Interactive (`fewshot2`) | CC-BY-4.0 / public HF eval licenses / private staging benchmark (not redistributed) |
