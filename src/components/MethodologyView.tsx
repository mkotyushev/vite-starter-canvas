import { useCallback, useEffect, useMemo, useState } from "react";
import { ListTree, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { extractTocHeadings, MarkdownBlock } from "./MarkdownBlock";

interface MethodologyViewProps {
  markdown: string;
}

export function MethodologyView({ markdown }: MethodologyViewProps) {
  const [showToc, setShowToc] = useState(true);
  const headings = useMemo(() => extractTocHeadings(markdown), [markdown]);
  const [activeId, setActiveId] = useState<string>(headings[0]?.id ?? "");

  const scrollToElementId = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Scroll to deep-linked heading/paragraph hash on mount or hashchange
  useEffect(() => {
    if (typeof window === "undefined") return;
    const scrollToHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return;
      scrollToElementId(hash);
      if (headings.some((h) => h.id === hash)) setActiveId(hash);
    };
    const timer = window.setTimeout(scrollToHash, 80);
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, [headings, scrollToElementId]);

  // Track active visible section in sidebar
  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-10% 0px -70% 0px", threshold: 0.01 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [headings]);

  const jumpTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setActiveId(id);
    scrollToElementId(id);
    if (typeof window !== "undefined") {
      try {
        const url = `${window.location.pathname}?tab=ft-nemotron&sub=methodology#${id}`;
        window.history.replaceState({}, "", url);
      } catch {
        // Ignore history restriction inside sandboxed preview iframes
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowToc((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] font-medium text-foreground transition hover:bg-paper-warm"
        >
          {showToc ? (
            <>
              <PanelLeftClose className="h-3.5 w-3.5 text-muted-foreground" />
              Hide contents
            </>
          ) : (
            <>
              <PanelLeftOpen className="h-3.5 w-3.5 text-bolt" />
              Show contents ({headings.length})
            </>
          )}
        </button>
        <span className="font-mono text-[11px] text-muted-foreground">
          Hover any section heading or paragraph to copy its direct permalink
        </span>
      </div>

      <div
        className={`grid grid-cols-1 items-start gap-6 ${
          showToc ? "lg:grid-cols-[240px_minmax(0,1fr)]" : ""
        }`}
      >
        {showToc && (
          <aside
            aria-label="Methodology Table of Contents"
            className="min-w-0 max-w-full rounded-md border border-border bg-card p-4 lg:sticky lg:top-5"
          >
            <div className="mb-2.5 flex items-center gap-1.5 border-b border-border/80 pb-2 font-mono text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
              <ListTree className="h-3.5 w-3.5 text-bolt" />
              Contents
            </div>
            <nav className="space-y-1">
              {headings.map((h) => {
                const active = activeId === h.id;
                return (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    onClick={(e) => jumpTo(e, h.id)}
                    className={`block w-full rounded-xs border-l-2 py-1 text-left transition ${
                      h.level === 3 ? "pl-4 text-[11.5px]" : "pl-2.5 text-xs font-medium"
                    } ${
                      active
                        ? "border-bolt bg-bolt/8 text-bolt"
                        : "border-transparent text-muted-foreground hover:border-border hover:bg-paper-warm hover:text-foreground"
                    }`}
                  >
                    {h.text}
                  </a>
                );
              })}
            </nav>
          </aside>
        )}

        <section className="min-w-0 max-w-full overflow-hidden rounded-md border border-border bg-card p-4 sm:p-8">
          <MarkdownBlock
            content={markdown}
            enableAnchors
            anchorBaseQuery="?tab=ft-nemotron&sub=methodology"
          />
        </section>
      </div>
    </div>
  );
}
