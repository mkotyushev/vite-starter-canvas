import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ExternalLink, Layers, Cpu, FlaskConical, BarChart3, BookOpen, GitBranch } from "lucide-react";

import ftOverviewMd from "../content/ft-overview.md?raw";
import ftMethodologyMd from "../content/ft-methodology.md?raw";
import ftExperimentsMd from "../content/ft-experiments.md?raw";
import optMistralMd from "../content/opt-mistral.md?raw";
import complianceMd from "../content/compliance.md?raw";

import { MarkdownBlock } from "../components/MarkdownBlock";
import { MethodologyView } from "../components/MethodologyView";
import { TierBarChart } from "../components/TierBarChart";
import { DatasetDeepDive } from "../components/DatasetDeepDive";
import { MapflowSection } from "../components/MapflowSection";
import { ExperimentsSection } from "../components/ExperimentsSection";
import { OptMistralView } from "../components/OptMistralView";
import {
  adaptExperiments,
  adaptMapflow,
  adaptOptMistral,
  adaptOverview,
} from "../lib/reportData";

import type {
  ExperimentsBundle,
  MapflowBundle,
  OptMistralBundle,
  OverviewBundle,
} from "../types/report";

type TopTab = "ft-nemotron" | "opt-mistral";
type FtSubTab = "overview" | "methodology" | "evals" | "experiments";

const FT_BASE_SHA = "4a6c0a60420262c1da8de11b32277a0d1bc1581b";
const FT_HEAD_SHA = "943504f9157f376791dcb129546466a79a31e52b";
const OPT_BASE_SHA = "70cd62be9e925056afac9b8fa005bb72573079f8";
const OPT_HEAD_SHA = "d66903209d0b75fa008aaadb3c0f1b29b0c3b99d";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Halo Competition — ft-nemotron & opt-mistral Research Report" },
      {
        name: "description",
        content:
          "Universal open-data dense vision grounding recipe on Nemotron-3.5-Bolt-E4B (verified across 3 architectures) and full-stack Mistral systems optimizations in Halo.",
      },
      { property: "og:title", content: "Halo Competition — ft-nemotron & opt-mistral" },
      {
        property: "og:description",
        content:
          "Nemotron-3.5-Bolt-E4B latent vision unlock (+8.54 pp All-12, 0 regressions, +2.06 pp retention) and Mistral Halo 1.29x SFT / 3.26x load / 7.37x data prep.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResearchMonographPage,
});

function ResearchMonographPage() {
  const [topTab, setTopTab] = useState<TopTab>("ft-nemotron");
  const [ftSubTab, setFtSubTab] = useState<FtSubTab>("overview");

  const [overview, setOverview] = useState<OverviewBundle | null>(null);
  const [mapflow, setMapflow] = useState<MapflowBundle | null>(null);
  const [experiments, setExperiments] = useState<ExperimentsBundle | null>(null);
  const [optMistral, setOptMistral] = useState<OptMistralBundle | null>(null);

  // Sync URL query params (?tab=opt-mistral or ?tab=ft-nemotron&sub=evals) so each track's
  // submission.yaml deep-links judges straight onto their own track.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    const s = params.get("sub");
    if (t === "opt-mistral" || t === "ft-nemotron") setTopTab(t);
    if (s === "overview" || s === "methodology" || s === "evals" || s === "experiments") {
      setFtSubTab(s);
    }
  }, []);

  const selectTopTab = (next: TopTab) => {
    setTopTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      if (next === "opt-mistral") url.searchParams.delete("sub");
      window.history.replaceState({}, "", url.toString());
    }
  };

  const selectFtSubTab = (next: FtSubTab, hash?: string) => {
    setFtSubTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "ft-nemotron");
      url.searchParams.set("sub", next);
      url.hash = hash ?? "";
      window.history.replaceState({}, "", url.toString());
      if (hash) {
        const targetId = hash.replace(/^#/, "");
        window.setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }
  };

  // Smooth-scroll to initial URL hash (e.g., ?tab=ft-nemotron&sub=evals#per-benchmark-plot) once bundles mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [ftSubTab, overview, mapflow, experiments]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    Promise.all([
      fetch("/data/overview.json").then((r) => (r.ok ? r.json() : null)),
      fetch("/data/mapflow_results.json").then((r) => (r.ok ? r.json() : null)),
      fetch("/data/experiments.json").then((r) => (r.ok ? r.json() : null)),
      fetch("/data/opt_mistral.json").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([ov, mf, ex, om]) => {
        if (ov) setOverview(adaptOverview(ov));
        if (mf) setMapflow(adaptMapflow(mf));
        if (ex) setExperiments(adaptExperiments(ex));
        if (om) setOptMistral(adaptOptMistral(om));
      })
      .catch((err) => console.error("Failed loading report bundles:", err));
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Editorial Double-Rule Top Masthead */}
      <header className="border-b border-border bg-card/90 backdrop-blur-xs">
        <div className="h-[3px] w-full bg-foreground" />
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                <span>White Circle Halo Competition</span>
                <span>·</span>
                <span>December 2026</span>
                <span>·</span>
                <span>
                  Team lead: @mkotyushev (
                  <a
                    href="https://x.com/mkotyushev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-border underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
                  >
                    X
                  </a>
                  {" · "}
                  <a
                    href="https://www.linkedin.com/in/mkotyushev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-border underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
                  >
                    LinkedIn
                  </a>
                  )
                </span>
              </div>
              <h1 className="mt-1 font-serif text-xl font-medium leading-snug tracking-tight text-foreground sm:text-[1.45rem] lg:text-[1.58rem]">
                {topTab === "ft-nemotron"
                  ? "Open-Data Dense Vision Grounding on Nemotron-3.5-Bolt-E4B"
                  : "Full-Stack Mistral Training Acceleration in Halo"}
              </h1>
            </div>

            {/* Level-1 Track Switcher (2 Independent Competition Tracks) */}
            <nav
              aria-label="Competition Tracks"
              className="inline-flex shrink-0 rounded-md border border-border bg-paper-warm p-1"
            >
              <button
                type="button"
                onClick={() => selectTopTab("ft-nemotron")}
                className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-semibold transition ${
                  topTab === "ft-nemotron"
                    ? "bg-bolt text-white shadow-2xs"
                    : "text-foreground/80 hover:text-foreground"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>ft-nemotron</span>
                <span
                  className={`hidden font-mono text-[10px] sm:inline ${
                    topTab === "ft-nemotron" ? "text-white/80" : "text-muted-foreground"
                  }`}
                >
                  Post-Training
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectTopTab("opt-mistral")}
                className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-semibold transition ${
                  topTab === "opt-mistral"
                    ? "bg-cobalt text-white shadow-2xs"
                    : "text-foreground/80 hover:text-foreground"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>opt-mistral</span>
                <span
                  className={`hidden font-mono text-[10px] sm:inline ${
                    topTab === "opt-mistral" ? "text-white/80" : "text-muted-foreground"
                  }`}
                >
                  Optimization
                </span>
              </button>
            </nav>
          </div>

          {/* Quick Open-Source Artifact Links (compact single row on desktop for zero track-switch shift) */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/70 pt-2.5 font-mono text-[11px] text-muted-foreground">
            <a
              href={
                topTab === "ft-nemotron"
                  ? `https://github.com/mkotyushev/halo/tree/${FT_HEAD_SHA}`
                  : `https://github.com/mkotyushev/halo/tree/${optMistral?.head_commit ?? OPT_HEAD_SHA}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-bolt"
            >
              <GitBranch className="h-3 w-3" /> Fork (
              {topTab === "ft-nemotron"
                ? `ft-nemotron @ ${FT_HEAD_SHA.slice(0, 8)}`
                : `opt-mistral @ ${(optMistral?.head_commit ?? OPT_HEAD_SHA).slice(0, 8)}`}
              )
              <ExternalLink className="h-2.5 w-2.5 opacity-60" />
            </a>
            {topTab === "ft-nemotron" ? (
              <>
                <span className="inline-flex items-center gap-1">
                  base{" "}
                  <a
                    href={`https://github.com/whitecircle/halo/tree/${FT_BASE_SHA}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-border underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
                  >
                    {FT_BASE_SHA.slice(0, 8)}
                  </a>
                </span>
                <a
                  href="https://huggingface.co/mkotyushev/nemotron-3.5-bolt-vl-e4b-halo-r2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-bolt"
                >
                  Model: Bolt-VL-E4B-R2 <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </a>
                <a
                  href="https://huggingface.co/datasets/mkotyushev/halo-bolt-grounding-100k-v2-dual"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-bolt"
                >
                  Dataset: 109.2k Open Spatial <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </a>
                <a
                  href="https://huggingface.co/datasets/mkotyushev/rf-odv2-local"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-bolt"
                >
                  Eval: rf-odv2-local <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </a>
              </>
            ) : (
              <span className="inline-flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <span>base</span>
                <a
                  href={`https://github.com/whitecircle/halo/tree/${optMistral?.base_commit ?? OPT_BASE_SHA}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cobalt underline decoration-cobalt/40 underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
                >
                  {(optMistral?.base_commit ?? OPT_BASE_SHA).slice(0, 8)}
                </a>
                <span>→</span>
                <a
                  href={`https://github.com/mkotyushev/halo/tree/${optMistral?.head_commit ?? OPT_HEAD_SHA}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cobalt underline decoration-cobalt/40 underline-offset-2 transition hover:text-bolt hover:decoration-bolt"
                >
                  {(optMistral?.head_commit ?? OPT_HEAD_SHA).slice(0, 8)}
                </a>
                <span>· Halo 1.3.0 · 0 reference kit files modified</span>
              </span>
            )}
            <a
              href="https://huggingface.co/datasets/mkotyushev/halo-competition-trajectories"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-bolt"
            >
              Agent Trajectories <ExternalLink className="h-2.5 w-2.5 opacity-60" />
            </a>
          </div>
        </div>

        {/* Level-2 Sub-Navigation for ft-nemotron */}
        {topTab === "ft-nemotron" && (
          <div className="border-t border-border bg-paper-warm/80">
            <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 sm:px-6">
              {(
                [
                  ["overview", "Overview", BarChart3],
                  ["methodology", "Methodology", BookOpen],
                  ["evals", "Evals & Deep-Dive", Layers],
                  ["experiments", "Experiments", FlaskConical],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = ftSubTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectFtSubTab(id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-medium transition ${
                      active
                        ? "border-bolt text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {topTab === "ft-nemotron" ? (
          <>
            {/* Level-2 Tab 1: Overview (Compact 1-Screen Hero + Tier Bar Plot) */}
            {ftSubTab === "overview" && (
              <div className="space-y-6">
                {/* Headline KPI Strip tailored for ft-nemotron judges */}
                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-md border border-bolt/35 bg-card p-3.5">
                    <div className="font-mono text-[10px] tracking-wider text-bolt uppercase">
                      ft-nemotron · 3-Seed All-12
                    </div>
                    <div className="mt-1 flex items-baseline gap-2 font-mono">
                      <span className="text-2xl font-semibold text-foreground">64.40%</span>
                      <span className="text-xs font-semibold text-bolt">+8.54 pp</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                      Base 55.86% · 11/12 wins, 1 tie, 0 drops
                    </div>
                  </div>

                  <div className="rounded-md border border-border bg-card p-3.5">
                    <div className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                      Tier-2 Fresh Dense OD (RF-ODv2)
                    </div>
                    <div className="mt-1 flex items-baseline gap-2 font-mono">
                      <span className="text-2xl font-semibold text-foreground">29.57%</span>
                      <span className="text-xs font-semibold text-bolt">8.8x base</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                      37.87% Think / 38.45% NoThink SAHI · 0% loops
                    </div>
                  </div>

                  <div className="rounded-md border border-border bg-card p-3.5">
                    <div className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                      General Retention (4 Tasks)
                    </div>
                    <div className="mt-1 flex items-baseline gap-2 font-mono">
                      <span className="text-2xl font-semibold text-foreground">67.83%</span>
                      <span className="text-xs font-semibold text-bolt">+2.06 pp</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                      Positive transfer on 4/4 · IFEval 92.83%
                    </div>
                  </div>

                  <div className="rounded-md border border-border bg-card p-3.5">
                    <div className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                      Cross-Architecture Proof
                    </div>
                    <div className="mt-1 flex items-baseline gap-2 font-mono">
                      <span className="text-2xl font-semibold text-foreground">4 Models</span>
                      <span className="text-xs text-muted-foreground">3 families</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-muted-foreground">
                      Gemma-4 · Pixtral (8B &amp; 3B) · GatedDeltaNet
                    </div>
                  </div>
                </section>

                {/* Signature Figure 1: Solid Base + Dashed Recipe Gain Bar Plot */}
                {overview ? (
                  <TierBarChart
                    data={overview}
                    onJumpToPerBenchmark={() => selectFtSubTab("evals", "#per-benchmark-plot")}
                  />
                ) : (
                  <div className="rounded-md border border-border bg-card p-10 text-center font-mono text-xs text-muted-foreground">
                    Loading benchmark summary…
                  </div>
                )}

                {/* Concise Editable Recipe Description */}
                <section className="rounded-md border border-border bg-card p-6 sm:p-7">
                  <MarkdownBlock content={ftOverviewMd} />
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-border/80 pt-4 text-xs">
                    <button
                      type="button"
                      onClick={() => selectFtSubTab("methodology")}
                      className="rounded border border-border bg-paper-warm px-3 py-1.5 font-medium text-foreground hover:bg-accent"
                    >
                      Read data &amp; eval methodology →
                    </button>
                    <button
                      type="button"
                      onClick={() => selectFtSubTab("evals", "#per-benchmark-plot")}
                      className="rounded border border-bolt/40 bg-bolt/8 px-3 py-1.5 font-medium text-bolt hover:bg-bolt/15"
                    >
                      Per-benchmark plot &amp; Table 1 →
                    </button>
                    <button
                      type="button"
                      onClick={() => selectFtSubTab("evals", "#dataset-deep-dive")}
                      className="rounded border border-border bg-paper-warm px-3 py-1.5 font-medium text-foreground hover:bg-accent"
                    >
                      Dataset Deep-Dive &amp; Mapflow →
                    </button>
                    <button
                      type="button"
                      onClick={() => selectFtSubTab("experiments")}
                      className="rounded border border-border bg-paper-warm px-3 py-1.5 font-medium text-foreground hover:bg-accent"
                    >
                      Trace 68 experiments &amp; causal cones →
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* Level-2 Tab 2: Detailed Methodology (Hidable ToC Sidebar + Paragraph Permalinks) */}
            {ftSubTab === "methodology" && <MethodologyView markdown={ftMethodologyMd} />}

            {/* Level-2 Tab 3: Evals & Dataset Deep-Dive + Mapflow */}
            {ftSubTab === "evals" && (
              <div className="space-y-8">
                {overview && <DatasetDeepDive overview={overview} />}
                {mapflow && <MapflowSection data={mapflow} />}
              </div>
            )}

            {/* Level-2 Tab 4: Experiments Journey, Table & 4-Cone Graph */}
            {ftSubTab === "experiments" &&
              (experiments ? (
                <ExperimentsSection markdown={ftExperimentsMd} data={experiments} />
              ) : (
                <div className="rounded-md border border-border bg-card p-10 text-center font-mono text-xs text-muted-foreground">
                  Loading experiments graph…
                </div>
              ))}
          </>
        ) : optMistral ? (
          <OptMistralView markdown={optMistralMd} data={optMistral} />
        ) : (
          <div className="rounded-md border border-border bg-card p-10 text-center font-mono text-xs text-muted-foreground">
            Loading opt-mistral benchmark artifacts…
          </div>
        )}

        {/* Persistent Required Competition Disclosures (Team Lead + Platforms Used + 3rd-Party Materials) */}
        <footer className="mt-12 rounded-md border border-border bg-card p-6 sm:p-8">
          <div className="mb-3 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            Competition Disclosures · Platforms Used &amp; Third-Party Attribution
          </div>
          <MarkdownBlock content={complianceMd} />
        </footer>
      </main>
    </div>
  );
}
