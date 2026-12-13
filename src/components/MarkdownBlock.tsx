import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, Link2 } from "lucide-react";

export interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export function slugifyHeading(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";
}

export function extractTocHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const counts = new Map<string, number>();
  let inCodeFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (line.trim().startsWith("```")) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = match[2].replace(/[`*_]/g, "").trim();
    const base = slugifyHeading(text);
    const n = counts.get(base) ?? 0;
    counts.set(base, n + 1);
    const id = n === 0 ? base : `${base}-${n + 1}`;
    headings.push({ id, level, text });
  }
  return headings;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join("");
  if (React.isValidElement(node)) {
    return extractNodeText((node.props as { children?: React.ReactNode }).children);
  }
  return "";
}

function CopyablePre({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const raw = extractNodeText(children).trim();
    if (!raw || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(raw).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="group relative my-3">
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy code block"
        className="absolute top-2 right-2 inline-flex items-center gap-1 rounded border border-white/15 bg-white/10 px-2 py-1 font-mono text-[11px] text-white/80 opacity-80 transition hover:bg-white/20 hover:opacity-100"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3" /> Copied
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" /> Copy
          </>
        )}
      </button>
      <pre>{children}</pre>
    </div>
  );
}

function AnchorLinkButton({
  id,
  anchorBaseQuery,
  label,
}: {
  id: string;
  anchorBaseQuery?: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window === "undefined") return;
    const query = anchorBaseQuery ?? window.location.search;
    const url = `${window.location.origin}${window.location.pathname}${query}#${id}`;
    window.history.replaceState({}, "", `${window.location.pathname}${query}#${id}`);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopyLink}
      title={`Copy direct link to ${label}`}
      aria-label={`Copy direct link to ${label}`}
      className={`ml-1.5 inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 align-middle font-mono text-[10px] transition ${
        copied
          ? "bg-bolt/15 text-bolt opacity-100"
          : "text-muted-foreground/70 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-paper-warm hover:text-bolt"
      }`}
    >
      {copied ? (
        <>
          <Check className="h-3 w-3" />
          <span>Copied</span>
        </>
      ) : (
        <Link2 className="h-3 w-3" />
      )}
    </button>
  );
}

interface MarkdownBlockProps {
  content: string;
  className?: string;
  enableAnchors?: boolean;
  anchorBaseQuery?: string;
}

export function MarkdownBlock({
  content,
  className = "",
  enableAnchors = false,
  anchorBaseQuery,
}: MarkdownBlockProps) {
  // Pure per-render deterministic counter so heading & paragraph IDs match extractTocHeadings() identically.
  const slugCounts = new Map<string, number>();
  let currentSection = "intro";
  let paragraphIdx = 0;

  const nextHeadingId = (text: string) => {
    const base = slugifyHeading(text);
    const n = slugCounts.get(base) ?? 0;
    slugCounts.set(base, n + 1);
    const id = n === 0 ? base : `${base}-${n + 1}`;
    currentSection = id;
    paragraphIdx = 0;
    return id;
  };

  const nextParagraphId = () => {
    paragraphIdx += 1;
    return `${currentSection}-p${paragraphIdx}`;
  };

  return (
    <div className={`editorial-prose ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <CopyablePre>{children}</CopyablePre>,
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded border border-border bg-card">
              <table className="!my-0">{children}</table>
            </div>
          ),
          h2: ({ children }) => {
            if (!enableAnchors) return <h2>{children}</h2>;
            const text = extractNodeText(children).trim();
            const id = nextHeadingId(text);
            return (
              <h2 id={id} className="group editorial-anchor-target scroll-mt-6">
                <span>{children}</span>
                <AnchorLinkButton id={id} anchorBaseQuery={anchorBaseQuery} label={`section "${text}"`} />
              </h2>
            );
          },
          h3: ({ children }) => {
            if (!enableAnchors) return <h3>{children}</h3>;
            const text = extractNodeText(children).trim();
            const id = nextHeadingId(text);
            return (
              <h3 id={id} className="group editorial-anchor-target scroll-mt-6">
                <span>{children}</span>
                <AnchorLinkButton id={id} anchorBaseQuery={anchorBaseQuery} label={`subsection "${text}"`} />
              </h3>
            );
          },
          p: ({ children }) => {
            if (!enableAnchors) return <p>{children}</p>;
            const id = nextParagraphId();
            return (
              <p id={id} className="group editorial-anchor-target scroll-mt-8">
                {children}
                <AnchorLinkButton id={id} anchorBaseQuery={anchorBaseQuery} label={`paragraph #${id}`} />
              </p>
            );
          },
          a: ({ href, children }) => {
            const isInternalHash = typeof href === "string" && href.startsWith("#");
            if (isInternalHash) {
              return (
                <a
                  href={href}
                  onClick={(e) => {
                    const target = document.getElementById(href.slice(1));
                    if (target) {
                      e.preventDefault();
                      target.scrollIntoView({ behavior: "smooth", block: "start" });
                      if (typeof window !== "undefined") {
                        window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}${href}`);
                      }
                    }
                  }}
                >
                  {children}
                </a>
              );
            }
            return (
              <a href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
