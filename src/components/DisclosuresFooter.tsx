import { useMemo, useState } from "react";
import { MarkdownBlock } from "./MarkdownBlock";

interface DisclosuresFooterProps {
  content: string;
}

const SPLIT_MARKER = "<!-- details -->";

export function DisclosuresFooter({ content }: DisclosuresFooterProps) {
  const [expanded, setExpanded] = useState(false);

  const { summaryMd, detailsMd } = useMemo(() => {
    const idx = content.indexOf(SPLIT_MARKER);
    if (idx === -1) {
      return { summaryMd: content, detailsMd: "" };
    }
    return {
      summaryMd: content.slice(0, idx).trim(),
      detailsMd: content.slice(idx + SPLIT_MARKER.length).trim(),
    };
  }, [content]);

  return (
    <footer className="mt-10 rounded-md border border-border bg-card px-6 py-5 sm:px-7">
      <div className="mb-2 font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
        Competition Disclosures · Platforms Used &amp; Third-Party Attribution
      </div>

      {/* Compact always-visible Team Lead + Entered partner_tracks + Spend Summary */}
      <MarkdownBlock
        content={summaryMd}
        className="!text-[0.87rem] [&>p:first-child]:!mt-0 [&>p:last-child]:!mb-0"
      />

      {/* Native <details> keeps full Platforms Used & Third-Party tables in SSR HTML & DOM while collapsed */}
      {detailsMd && (
        <details
          open={expanded}
          onToggle={(e) => setExpanded((e.currentTarget as HTMLDetailsElement).open)}
          className="mt-3.5 border-t border-border/80 pt-3"
        >
          <summary className="cursor-pointer list-none font-mono text-xs font-medium text-bolt underline underline-offset-4 select-none [&::-webkit-details-marker]:hidden">
            {expanded ? "Hide" : "Show"} full &quot;Platforms used&quot; table &amp; third-party licenses (9 platforms, models, datasets)
          </summary>
          <div className="mt-3">
            <MarkdownBlock content={detailsMd} className="[&>h2:first-child]:!mt-2" />
          </div>
        </details>
      )}
    </footer>
  );
}
