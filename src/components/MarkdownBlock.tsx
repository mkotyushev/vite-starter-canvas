import React, { memo, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, Link2 } from "lucide-react";

export interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
  line: number;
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

  const lines = markdown.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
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
    headings.push({ id, level, text, line: i + 1 });
  }
  return headings;
}

/**
 * Pure, immutable line->anchorId lookup computed once from the raw markdown string.
 * Because it never mutates state during React render, IDs are 100% deterministic
 * under React 19 StrictMode double-renders, SSR hydration, and re-renders.
 */
function buildLineAnchorMap(markdown: string): {
  headingByLine: Map<number, string>;
  sectionByLine: Map<number, string>;
} {
  const headings = extractTocHeadings(markdown);
  const headingByLine = new Map<number, string>();
  const sectionByLine = new Map<number, string>();
  const totalLines = markdown.split(/\r?\n/).length;

  for (const h of headings) {
    headingByLine.set(h.line, h.id);
  }

  let currentSection = "intro";
  for (let lineNo = 1; lineNo <= totalLines; lineNo++) {
    const hId = headingByLine.get(lineNo);
    if (hId) currentSection = hId;
    sectionByLine.set(lineNo, currentSection);
  }
  return { headingByLine, sectionByLine };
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
    try {
      window.history.replaceState({}, "", `${window.location.pathname}${query}#${id}`);
    } catch {
      // Ignore history restrictions in sandboxed preview frames
    }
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

export const MarkdownBlock = memo(function MarkdownBlock({
  content,
  className = "",
  enableAnchors = false,
  anchorBaseQuery,
}: MarkdownBlockProps) {
  const { headingByLine, sectionByLine } = useMemo(
    () => (enableAnchors ? buildLineAnchorMap(content) : { headingByLine: new Map<number, string>(), sectionByLine: new Map<number, string>() }),
    [content, enableAnchors],
  );

  const rendered = useMemo(() => {
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <CopyablePre>{children}</CopyablePre>,
          table: ({ children }) => (
            <div className="my-4 w-full max-w-full overflow-x-auto rounded border border-border bg-card">
              <table className="!my-0">{children}</table>
            </div>
          ),
          h2: ({ node, children }) => {
            if (!enableAnchors) return <h2>{children}</h2>;
            const text = extractNodeText(children).trim();
            const line = node?.position?.start?.line;
            const id = (line != null ? headingByLine.get(line) : undefined) ?? slugifyHeading(text);
            return (
              <h2 id={id} className="group editorial-anchor-target scroll-mt-6">
                <span>{children}</span>
                <AnchorLinkButton id={id} anchorBaseQuery={anchorBaseQuery} label={`section "${text}"`} />
              </h2>
            );
          },
          h3: ({ node, children }) => {
            if (!enableAnchors) return <h3>{children}</h3>;
            const text = extractNodeText(children).trim();
            const line = node?.position?.start?.line;
            const id = (line != null ? headingByLine.get(line) : undefined) ?? slugifyHeading(text);
            return (
              <h3 id={id} className="group editorial-anchor-target scroll-mt-6">
                <span>{children}</span>
                <AnchorLinkButton id={id} anchorBaseQuery={anchorBaseQuery} label={`subsection "${text}"`} />
              </h3>
            );
          },
          p: ({ node, children }) => {
            if (!enableAnchors) return <p>{children}</p>;
            const line = node?.position?.start?.line;
            const sec = (line != null ? sectionByLine.get(line) : undefined) ?? "p";
            const id = line != null ? `${sec}-L${line}` : `p-${slugifyHeading(extractNodeText(children).slice(0, 24))}`;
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
                        try {
                          window.history.replaceState(
                            {},
                            "",
                            `${window.location.pathname}${window.location.search}${href}`,
                          );
                        } catch {
                          // Ignore history restrictions inside preview iframes
                        }
                      }
                    }
                  }}
                >
                  {children}
                </a>
              );
            }
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    );
  }, [content, enableAnchors, anchorBaseQuery, headingByLine, sectionByLine]);

  return <div className={`editorial-prose min-w-0 max-w-full ${className}`}>{rendered}</div>;
});
